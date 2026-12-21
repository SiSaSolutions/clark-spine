/**
 * Controlled lab performance comparison of two production servers.
 *
 * Controls: same machine, same Chromium, same Node, production builds with
 * the same env; a fresh browser context (cold HTTP cache) per navigation;
 * servers warmed first; sides alternate every run (A,B then B,A) so drift
 * and warm-up favor neither; third-party requests are answered locally.
 * Profiles: mobile (390×844, 4× CPU slowdown, Lighthouse "Slow 4G") and
 * desktop (1440×900, unthrottled).
 *
 * Per navigation: TTFB, FCP, LCP, CLS, TBT (long tasks after FCP), JS/CSS
 * bytes (transfer and decoded), request count, failed requests, status.
 * Separately: sequential server TTFB (raw HTTP, 30 requests per route).
 * Reports median, IQR and range per side, and the median delta.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

import { chromium } from "playwright";

import { newParityContext } from "./browser.mjs";

const ROUTES = [
  "/en",
  "/en/services",
  "/en/auto-accidents",
  "/en/contact",
  "/en/schedule",
  "/en/about",
  "/es",
];
const PROFILES = {
  mobile: {
    viewport: { width: 390, height: 844 },
    cpu: 4,
    network: { latency: 150, downloadThroughput: 204_800, uploadThroughput: 96_000 },
  },
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, network: null },
};
const METRICS = [
  "ttfb",
  "fcp",
  "lcp",
  "cls",
  "tbt",
  "jsTransfer",
  "jsDecoded",
  "cssTransfer",
  "cssDecoded",
  "requests",
];

const OBSERVER = () => {
  window.__perf = { lcp: 0, cls: 0, longTasks: [] };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__perf.lcp = e.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      if (!e.hadRecentInput) window.__perf.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      window.__perf.longTasks.push([e.startTime, e.duration]);
  }).observe({ type: "longtask", buffered: true });
};

async function measure(browser, baseUrl, route, profile, { plant }) {
  const { context } = await newParityContext(browser, baseUrl, {
    viewport: profile.viewport,
    reducedMotion: "no-preference",
  });
  await context.addInitScript(OBSERVER);
  const page = await context.newPage();
  const failed = [];
  // Third-party requests are answered locally with an empty response by
  // design (the Contact map iframe then reports ERR_ABORTED); only
  // first-party failures count as errors.
  const origin = new URL(baseUrl).origin;
  page.on("requestfailed", (r) => {
    if (new URL(r.url()).origin === origin) failed.push(r.url());
  });
  if (plant) {
    await page.route(
      (url) => url.pathname === route,
      async (r) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await r.continue();
      },
    );
  }
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
  if (profile.network) {
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      ...profile.network,
    });
  }
  try {
    const response = await page.goto(`${baseUrl}${route}`, {
      waitUntil: "load",
      timeout: 90_000,
    });
    await page.waitForTimeout(2500);
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const fcp =
        performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null;
      const res = performance.getEntriesByType("resource");
      const sum = (filter, key) =>
        res.filter(filter).reduce((n, r) => n + (r[key] || 0), 0);
      const isJs = (r) => r.initiatorType === "script" || /\.js(\?|$)/.test(r.name);
      const isCss = (r) => /\.css(\?|$)/.test(r.name);
      const tbt =
        fcp === null
          ? null
          : window.__perf.longTasks
              .filter(([start]) => start >= fcp)
              .reduce((n, [, d]) => n + Math.max(0, d - 50), 0);
      return {
        ttfb: nav.responseStart,
        fcp,
        lcp: window.__perf.lcp || null,
        cls: Math.round(window.__perf.cls * 10000) / 10000,
        tbt,
        jsTransfer: sum(isJs, "transferSize"),
        jsDecoded: sum(isJs, "decodedBodySize"),
        cssTransfer: sum(isCss, "transferSize"),
        cssDecoded: sum(isCss, "decodedBodySize"),
        requests: res.length + 1,
      };
    });
    return { ...m, status: response?.status() ?? 0, failed: failed.length };
  } finally {
    await context.close();
  }
}

function ttfbOnce(baseUrl, route) {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const t0 = process.hrtime.bigint();
    const req = http.get({ host: url.hostname, port: url.port, path: route }, (res) => {
      const t = Number(process.hrtime.bigint() - t0) / 1e6;
      res.resume();
      res.on("end", () => resolve({ ms: t, status: res.statusCode }));
    });
    req.on("error", reject);
  });
}

export function stats(values) {
  const v = values.filter((x) => typeof x === "number").sort((a, b) => a - b);
  if (!v.length) return null;
  const q = (p) => {
    const i = (v.length - 1) * p;
    const lo = Math.floor(i);
    return v[lo] + (v[Math.ceil(i)] - v[lo]) * (i - lo);
  };
  const r = (x) => Math.round(x * 100) / 100;
  return {
    n: v.length,
    median: r(q(0.5)),
    p25: r(q(0.25)),
    p75: r(q(0.75)),
    min: r(v[0]),
    max: r(v.at(-1)),
  };
}

export async function run({
  routes: routeFilter,
  profiles: profileFilter,
  "baseline-url": baselineUrl,
  "candidate-url": candidateUrl,
  outDir,
  plant,
  runs = "10",
  noise,
}) {
  const n = Number(runs);
  // Optional narrowing (e.g. to settle one flagged cell with more runs).
  const ROUTES_RUN = routeFilter ? routeFilter.split(",") : ROUTES;
  const PROFILES_RUN = Object.fromEntries(
    Object.entries(PROFILES).filter(
      ([name]) => !profileFilter || profileFilter.split(",").includes(name),
    ),
  );
  const sides = { baseline: baselineUrl, candidate: candidateUrl };
  const raw = { baseline: {}, candidate: {} };
  const server = { baseline: {}, candidate: {} };

  // Warm both servers.
  for (const url of Object.values(sides))
    for (const route of ROUTES_RUN)
      for (let i = 0; i < 3; i++) await ttfbOnce(url, route);

  // Server-only TTFB, alternating.
  for (const route of ROUTES_RUN) {
    for (const side of Object.keys(sides)) server[side][route] = [];
    for (let i = 0; i < 30; i++) {
      const order = i % 2 ? ["candidate", "baseline"] : ["baseline", "candidate"];
      for (const side of order)
        server[side][route].push((await ttfbOnce(sides[side], route)).ms);
    }
  }

  const browser = await chromium.launch({ headless: true });
  let errors = 0;
  let completed = 0;
  try {
    for (let i = 0; i < n; i++) {
      for (const [profileName, profile] of Object.entries(PROFILES_RUN)) {
        for (const route of ROUTES_RUN) {
          const order =
            (i + ROUTES_RUN.indexOf(route)) % 2
              ? ["candidate", "baseline"]
              : ["baseline", "candidate"];
          for (const side of order) {
            const key = `${profileName} ${route}`;
            raw[side][key] ??= [];
            const m = await measure(browser, sides[side], route, profile, {
              plant: plant && side === "candidate",
            });
            if (m.status !== 200 || m.failed || m.lcp === null || m.fcp === null)
              errors++;
            raw[side][key].push(m);
            completed++;
          }
        }
      }
      process.stdout.write(`run ${i + 1}/${n}\n`);
    }
  } finally {
    await browser.close();
  }

  const summary = {};
  for (const key of Object.keys(raw.baseline)) {
    summary[key] = {};
    for (const metric of METRICS) {
      const a = stats(raw.baseline[key].map((m) => m[metric]));
      const b = stats(raw.candidate[key].map((m) => m[metric]));
      const delta =
        a && b && a.median !== 0
          ? Math.round(((b.median - a.median) / a.median) * 1000) / 10
          : null;
      summary[key][metric] = { baseline: a, candidate: b, deltaPct: delta };
    }
  }
  const serverSummary = {};
  for (const route of ROUTES_RUN) {
    const a = stats(server.baseline[route]);
    const b = stats(server.candidate[route]);
    serverSummary[route] = {
      baseline: a,
      candidate: b,
      deltaPct: Math.round(((b.median - a.median) / a.median) * 1000) / 10,
    };
  }

  // Flags per the thresholds declared in the migration plan. The noise floor
  // comes from an A/A run of this probe (--noise=<its perf.json>).
  const flags = [];
  const floor = noise ? JSON.parse(readFileSync(noise, "utf8")).noiseFloor : null;
  const noiseFloor = {};
  for (const [key, metrics] of Object.entries(summary)) {
    for (const [metric, s] of Object.entries(metrics)) {
      if (s.deltaPct === null) continue;
      noiseFloor[`${key} ${metric}`] = Math.abs(s.deltaPct);
      const timing = ["ttfb", "fcp", "lcp", "tbt"].includes(metric);
      const bytes = ["jsTransfer", "jsDecoded", "cssTransfer", "cssDecoded"].includes(
        metric,
      );
      const allowed = (floor?.[`${key} ${metric}`] ?? 0) + 10;
      if (timing && s.deltaPct > allowed && s.candidate.median - s.baseline.median > 5)
        flags.push(
          `${key} ${metric}: ${s.baseline.median} → ${s.candidate.median} (+${s.deltaPct}%, allowed ${allowed.toFixed(1)}%)`,
        );
      if (bytes && s.deltaPct > 5)
        flags.push(
          `${key} ${metric}: ${s.baseline.median} → ${s.candidate.median} bytes (+${s.deltaPct}%)`,
        );
      if (metric === "cls" && s.candidate.median - s.baseline.median > 0.01)
        flags.push(`${key} cls: ${s.baseline.median} → ${s.candidate.median}`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  const result = {
    probe: "perf",
    runsPerCell: n,
    expected: n * ROUTES_RUN.length * Object.keys(PROFILES_RUN).length * 2,
    completed,
    errors,
    flags,
    noiseFloor,
    summary,
    serverSummary,
    raw,
    server,
  };
  writeFileSync(path.join(outDir, "perf.json"), `${JSON.stringify(result, null, 2)}\n`);
  console.log(
    `perf: ${completed}/${result.expected} navigations, ${errors} with errors, ${flags.length} flag(s) → ${path.join(outDir, "perf.json")}`,
  );
  for (const [key, m] of Object.entries(summary)) {
    console.log(
      `  ${key.padEnd(26)} lcp ${m.lcp.baseline?.median}→${m.lcp.candidate?.median} (${m.lcp.deltaPct}%)  fcp ${m.fcp.baseline?.median}→${m.fcp.candidate?.median}  tbt ${m.tbt.baseline?.median}→${m.tbt.candidate?.median}  js ${m.jsTransfer.baseline?.median}→${m.jsTransfer.candidate?.median}  cls ${m.cls.baseline?.median}→${m.cls.candidate?.median}`,
    );
  }
  for (const [route, s] of Object.entries(serverSummary))
    console.log(
      `  server ${route.padEnd(20)} ${s.baseline.median}→${s.candidate.median} ms (${s.deltaPct}%)`,
    );
  for (const f of flags) console.log(`  FLAG ${f}`);
  if (completed !== result.expected || errors) return 2;
  return flags.length ? 1 : 0;
}
