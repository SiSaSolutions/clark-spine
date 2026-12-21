/**
 * Behavior and accessibility parity probe. For each side it records:
 *
 *  - per page × locale × viewport: ARIA snapshot of <body>, the first 25 Tab
 *    stops, axe-core violations (WCAG 2.2 AA), console/page/CSP errors
 *  - keyboard flows: mobile menu, lightbox, FAQ, skip link, language switch,
 *    contact validation
 *  - journeys: home → schedule (document navigation), menu → contact
 *  - scroll behavior: client-side navigation from a scrolled page (must land
 *    at the top on the first frame) and the in-page #contact-form link
 *  - no-JavaScript visibility of reveal-on-scroll content
 *  - motion traces (motion allowed): menu panel, lightbox, AnimateIn reveal
 *
 * Everything except motion traces must match exactly; traces are compared
 * per 50 ms bucket with a tolerance (timing jitter), reported separately.
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { chromium } from "playwright";

import { cspViolations, newParityContext, watchPage } from "./browser.mjs";
import { diffJson } from "./diff.mjs";

const require = createRequire(import.meta.url);
// axe-core is installed (pinned by the lockfile) as a dependency of
// eslint-plugin-jsx-a11y; it is read here, not added as a new dependency.
const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const PAGES = [
  "",
  "/services",
  "/auto-accidents",
  "/patient-center",
  "/contact",
  "/schedule",
  "/patient-forms",
  "/about",
  "/privacy",
  "/no-such-page",
];
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};
const MOTION_TOLERANCE = 0.15;

function describeActive() {
  const el = document.activeElement;
  if (!el || el === document.body) return "body";
  const name = (el.getAttribute("aria-label") || el.textContent || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
  const href = el.getAttribute("href") || "";
  return [
    el.tagName.toLowerCase(),
    el.getAttribute("role") || "",
    el.id || "",
    href,
    name,
  ].join("|");
}

async function active(page) {
  return page.evaluate(describeActive);
}

async function tabStops(page, count) {
  const stops = [];
  for (let i = 0; i < count; i++) {
    await page.keyboard.press("Tab");
    stops.push(await active(page));
  }
  return stops;
}

async function plantOn(page) {
  await page.evaluate(() => {
    document.querySelector('a[href="#main-content"]')?.remove();
    const b = document.createElement("button");
    b.innerHTML = "<svg width='10' height='10'></svg>";
    document.querySelector("main")?.prepend(b);
  });
}

async function runAxe(page) {
  await page.evaluate(`${AXE_SOURCE};0`);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
      resultTypes: ["violations"],
    });
    return r.violations
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        targets: v.nodes.map((n) => n.target.join(" ")).sort(),
      }))
      .sort((a, b) => a.id.localeCompare(b.id));
  });
}

async function withPage(browser, baseUrl, options, fn) {
  const { context } = await newParityContext(browser, baseUrl, options);
  const page = await context.newPage();
  const errors = watchPage(page);
  try {
    const value = await fn(page);
    const csp = await cspViolations(page);
    return { value, errors: [...errors, ...csp.map((c) => `csp: ${c}`)] };
  } finally {
    await context.close();
  }
}

async function pageChecks(browser, baseUrl, snap, plant) {
  for (const locale of ["en", "es"]) {
    for (const p of PAGES) {
      for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
        const id = `page ${locale}${p} ${vpName}`;
        const r = await withPage(browser, baseUrl, { viewport }, async (page) => {
          await page.goto(`${baseUrl}/${locale}${p}`, { waitUntil: "networkidle" });
          if (plant && id === "page en desktop") await plantOn(page);
          const aria = await page.locator("body").ariaSnapshot();
          const tabs = await tabStops(page, 25);
          await page.goto(`${baseUrl}/${locale}${p}`, { waitUntil: "networkidle" });
          if (plant && id === "page en desktop") await plantOn(page);
          const axe = await runAxe(page);
          return { aria, tabs, axe };
        });
        snap[id] = { ...r.value, errors: r.errors };
        process.stdout.write(".");
      }
    }
  }
  process.stdout.write("\n");
}

async function flows(browser, baseUrl, snap) {
  for (const locale of ["en", "es"]) {
    for (const vp of ["mobile", "tablet"]) {
      snap[`flow mobile-menu ${locale} ${vp}`] = await withPage(
        browser,
        baseUrl,
        { viewport: VIEWPORTS[vp] },
        async (page) => {
          await page.goto(`${baseUrl}/${locale}`, { waitUntil: "networkidle" });
          const trigger = page.locator("header button[aria-expanded]").first();
          await trigger.focus();
          await page.keyboard.press("Enter");
          await page.waitForTimeout(300);
          const open = {
            expanded: await trigger.getAttribute("aria-expanded"),
            focus: await active(page),
            scrollLock: await page.evaluate(() =>
              [
                getComputedStyle(document.body).overflow,
                getComputedStyle(document.documentElement).overflow,
              ].join("/"),
            ),
            htmlAttrs: await page.evaluate(() =>
              [...document.documentElement.attributes].map((a) => a.name).sort(),
            ),
          };
          const trap = await tabStops(page, 14);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          return {
            open,
            trap,
            closedExpanded: await trigger.getAttribute("aria-expanded"),
            focusAfterClose: await active(page),
          };
        },
      );
    }
    for (const vp of ["desktop", "mobile"]) {
      snap[`flow lightbox ${locale} ${vp}`] = await withPage(
        browser,
        baseUrl,
        { viewport: VIEWPORTS[vp] },
        async (page) => {
          await page.goto(`${baseUrl}/${locale}/contact`, { waitUntil: "networkidle" });
          const trigger = page.locator("main button:has(img)").first();
          await trigger.focus();
          const triggerName = await active(page);
          await page.keyboard.press("Enter");
          const dialog = page.locator("[role='dialog'][aria-modal='true']");
          await dialog.waitFor();
          const opened = {
            focus: await active(page),
            text: (await dialog.innerText()).replace(/\s+/g, " "),
          };
          await page.keyboard.press("ArrowRight");
          await page.waitForTimeout(200);
          const next = (await dialog.innerText()).replace(/\s+/g, " ");
          const trap = await tabStops(page, 6);
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "detached" }).catch(() => {});
          return {
            triggerName,
            opened,
            next,
            trap,
            dialogCount: await dialog.count(),
            focusAfterClose: await active(page),
          };
        },
      );
    }
    snap[`flow faq ${locale}`] = await withPage(browser, baseUrl, {}, async (page) => {
      await page.goto(`${baseUrl}/${locale}/patient-center`, {
        waitUntil: "networkidle",
      });
      const button = page.locator("main button[aria-controls]").first();
      await button.focus();
      await page.keyboard.press("Enter");
      const opened = await button.getAttribute("aria-expanded");
      const panel = await button.getAttribute("aria-controls");
      const panelVisible = await page.locator(`[id="${panel}"]`).isVisible();
      await page.keyboard.press("Enter");
      return { opened, panelVisible, closed: await button.getAttribute("aria-expanded") };
    });
    snap[`flow skip-link ${locale}`] = await withPage(
      browser,
      baseUrl,
      {},
      async (page) => {
        await page.goto(`${baseUrl}/${locale}`, { waitUntil: "networkidle" });
        await page.keyboard.press("Tab");
        const first = await active(page);
        const visible = await page.locator('a[href="#main-content"]').isVisible();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        return {
          first,
          visible,
          hash: await page.evaluate(() => location.hash),
          nextAfterSkip: await active(page),
        };
      },
    );
    snap[`flow language-switch ${locale}`] = await withPage(
      browser,
      baseUrl,
      {},
      async (page) => {
        const other = locale === "en" ? "es" : "en";
        await page.goto(`${baseUrl}/${locale}/services`, { waitUntil: "networkidle" });
        await page.locator(`header a[href="/${other}/services"]`).first().click();
        await page.waitForURL(`**/${other}/services`);
        const cookies = (await page.context().cookies()).map(
          (c) => `${c.name}=${c.value}`,
        );
        return {
          path: new URL(page.url()).pathname,
          lang: await page.evaluate(() => document.documentElement.lang),
          cookies,
        };
      },
    );
    snap[`flow contact-validation ${locale}`] = await withPage(
      browser,
      baseUrl,
      {},
      async (page) => {
        await page.goto(`${baseUrl}/${locale}/contact`, { waitUntil: "networkidle" });
        await page.locator("main form button[type='submit']").click();
        await page.locator("main form [aria-invalid='true']").first().waitFor();
        // Focus moves to the first invalid field a frame or two later; let it
        // settle (a wrong or missing move still shows after the wait).
        await page
          .waitForFunction(
            () => document.activeElement?.matches("[aria-invalid='true']"),
            null,
            { timeout: 2000 },
          )
          .catch(() => {});
        return {
          invalid: await page
            .locator("main form [aria-invalid='true']")
            .evaluateAll((els) => els.map((e) => e.getAttribute("name") || e.id)),
          focus: await active(page),
          messages: await page
            .locator("main form [id$='-error'], main form [role='alert']")
            .allInnerTexts(),
        };
      },
    );
    snap[`journey schedule ${locale}`] = await withPage(
      browser,
      baseUrl,
      { viewport: VIEWPORTS.mobile },
      async (page) => {
        await page.goto(`${baseUrl}/${locale}`, { waitUntil: "networkidle" });
        await page.evaluate(() => (window.__sameDocument = true));
        await page.locator(`main a[href="/${locale}/schedule"]`).first().click();
        await page.waitForURL(`**/${locale}/schedule`);
        await page.waitForLoadState("networkidle");
        return {
          documentNavigation: !(await page.evaluate(
            () => window.__sameDocument === true,
          )),
          embedHosts: await page.locator('main [data-embed="scheduler"]').count(),
          phoneVisible: await page.locator('main a[href^="tel:"]').first().isVisible(),
          fallbackShown: await page.getByTestId("embed-disabled").isVisible(),
        };
      },
    );
    snap[`journey menu-contact ${locale}`] = await withPage(
      browser,
      baseUrl,
      { viewport: VIEWPORTS.mobile },
      async (page) => {
        await page.goto(`${baseUrl}/${locale}`, { waitUntil: "networkidle" });
        await page.locator("header button[aria-expanded]").first().click();
        await page
          .locator(`[role='dialog'] a[href="/${locale}/contact"]`)
          .first()
          .click();
        await page.waitForURL(`**/${locale}/contact`);
        await page.waitForLoadState("networkidle");
        return {
          forms: await page.locator("main form").count(),
          menuOpen: await page.locator("[role='dialog'][aria-modal='true']").count(),
        };
      },
    );
  }
}

async function scrollChecks(browser, baseUrl, snap) {
  for (const locale of ["en", "es"]) {
    snap[`scroll client-navigation ${locale}`] = await withPage(
      browser,
      baseUrl,
      { reducedMotion: "no-preference" },
      async (page) => {
        await page.goto(`${baseUrl}/${locale}/about`, { waitUntil: "networkidle" });
        await page.evaluate(() =>
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: "instant",
          }),
        );
        await page.waitForTimeout(200);
        const startY = await page.evaluate(() => window.scrollY);
        await page.evaluate(() => (window.__sameDocument = true));
        await page.evaluate(() => {
          window.__samples = [];
          const t0 = performance.now();
          const tick = () => {
            window.__samples.push([
              Math.round(performance.now() - t0),
              Math.round(window.scrollY),
              location.pathname,
            ]);
            if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await page.locator(`header a[href="/${locale}/services"]`).first().click();
        await page.waitForTimeout(1700);
        const samples = await page.evaluate(() => window.__samples);
        const after = samples.filter((s) => s[2].endsWith("/services"));
        return {
          startedScrolled: startY > 500,
          clientNavigation: await page.evaluate(() => window.__sameDocument === true),
          // First frame on the new route: 0 means the jump to top was instant.
          firstFrameY: after[0]?.[1] ?? null,
          intermediateFrames:
            after.filter((s) => s[1] !== 0).length > 0 ? "smooth" : "instant",
          finalY: after.at(-1)?.[1] ?? null,
        };
      },
    );
  }
  snap["scroll in-page anchor en"] = await withPage(
    browser,
    baseUrl,
    { reducedMotion: "no-preference" },
    async (page) => {
      await page.goto(`${baseUrl}/en/contact`, { waitUntil: "networkidle" });
      await page.evaluate(() => {
        window.__ys = [];
        const t0 = performance.now();
        const tick = () => {
          window.__ys.push(Math.round(window.scrollY));
          if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await page.locator('main a[href="#contact-form"]').first().click();
      await page.waitForTimeout(1700);
      const ys = await page.evaluate(() => window.__ys);
      const distinct = new Set(ys).size;
      return { smooth: distinct > 3, reachedTarget: ys.at(-1) > 0 };
    },
  );
}

async function noJsChecks(browser, baseUrl, snap) {
  for (const locale of ["en", "es"]) {
    for (const p of PAGES.slice(0, 9)) {
      snap[`nojs ${locale}${p}`] = await withPage(
        browser,
        baseUrl,
        { javaScriptEnabled: false },
        async (page) => {
          await page.goto(`${baseUrl}/${locale}${p}`);
          return page.evaluate(() => {
            const opacity = (el) => {
              let value = 1;
              for (let e = el; e; e = e.parentElement)
                value *= Number(getComputedStyle(e).opacity);
              return value;
            };
            const h1 = document.querySelector("h1");
            return {
              h1: h1 ? opacity(h1) : null,
              hiddenReveal: [...document.querySelectorAll("[data-animate-in]")].filter(
                (el) => opacity(el) < 1,
              ).length,
            };
          });
        },
      );
    }
  }
}

/** Sample a numeric style of the element matched by `selector` each frame. */
async function trace(page, selector, prop, ms = 900) {
  return page.evaluate(
    ([sel, property, duration]) =>
      new Promise((resolve) => {
        const out = [];
        const t0 = performance.now();
        const tick = () => {
          const el = document.querySelector(sel);
          let v = null;
          if (el) {
            const cs = getComputedStyle(el);
            if (property === "x")
              v =
                new DOMMatrixReadOnly(cs.transform === "none" ? undefined : cs.transform)
                  .m41 / window.innerWidth;
            else if (property === "y")
              v =
                new DOMMatrixReadOnly(cs.transform === "none" ? undefined : cs.transform)
                  .m42 / 16;
            else v = Number(cs[property]);
          }
          out.push([performance.now() - t0, v]);
          if (performance.now() - t0 < duration) requestAnimationFrame(tick);
          else resolve(out);
        };
        requestAnimationFrame(tick);
      }),
    [selector, prop, ms],
  );
}

function bucket(samples, step = 50, end = 900) {
  const out = [];
  for (let t = 0; t <= end; t += step) {
    const s = samples.filter(([at]) => at <= t).at(-1);
    out.push(s && s[1] !== null ? Math.round(s[1] * 1000) / 1000 : null);
  }
  return out;
}

async function motion(browser, baseUrl) {
  const traces = {};
  const opts = { viewport: VIEWPORTS.mobile, reducedMotion: "no-preference" };
  traces["menu panel x (open)"] = (
    await withPage(browser, baseUrl, opts, async (page) => {
      await page.goto(`${baseUrl}/en`, { waitUntil: "networkidle" });
      const sampling = trace(page, "[role='dialog'][aria-modal='true']", "x");
      await page.locator("header button[aria-expanded]").first().click();
      return bucket(await sampling);
    })
  ).value;
  traces["lightbox opacity (open)"] = (
    await withPage(browser, baseUrl, { reducedMotion: "no-preference" }, async (page) => {
      await page.goto(`${baseUrl}/en/contact`, { waitUntil: "networkidle" });
      await page.locator("main button:has(img)").first().scrollIntoViewIfNeeded();
      const sampling = trace(page, "[role='dialog'][aria-modal='true']", "opacity");
      await page.locator("main button:has(img)").first().click();
      return bucket(await sampling);
    })
  ).value;
  traces["reveal opacity (scroll into view)"] = (
    await withPage(browser, baseUrl, { reducedMotion: "no-preference" }, async (page) => {
      await page.goto(`${baseUrl}/en/services`, { waitUntil: "networkidle" });
      const index = await page.evaluate(() => {
        const els = [...document.querySelectorAll("[data-animate-in]")];
        const i = els.findIndex(
          (el) => el.getBoundingClientRect().top > window.innerHeight * 1.5,
        );
        els[i]?.setAttribute("data-parity-reveal", "");
        return i;
      });
      if (index < 0) return null;
      const sampling = trace(page, "[data-parity-reveal]", "opacity");
      await page.evaluate(() =>
        document
          .querySelector("[data-parity-reveal]")
          .scrollIntoView({ block: "center", behavior: "instant" }),
      );
      return bucket(await sampling);
    })
  ).value;
  return traces;
}

export function compareTraces(a, b, tolerance = MOTION_TOLERANCE) {
  const out = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key];
    const y = b[key];
    if (!x || !y) {
      out.push({ trace: key, problem: "missing", baseline: x, candidate: y });
      continue;
    }
    // Sampling starts at an arbitrary point within a frame, so a trace may
    // be offset by up to one 50 ms bucket: compare each candidate point with
    // the nearest of the baseline's neighbouring buckets. A different
    // duration or easing still moves the curve far outside the tolerance.
    let worst = 0;
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const near = [x[i - 1], x[i], x[i + 1]].filter((v) => typeof v === "number");
      if (y[i] === null || y[i] === undefined) {
        if (x[i] !== null && x[i] !== undefined && !near.length) worst = Infinity;
        continue;
      }
      if (!near.length) {
        worst = Infinity;
        continue;
      }
      worst = Math.max(worst, Math.min(...near.map((v) => Math.abs(v - y[i]))));
    }
    // Both traces must also settle on the same final value.
    if (worst > tolerance || x.at(-1) !== y.at(-1))
      out.push({ trace: key, worst, baseline: x, candidate: y });
  }
  return out;
}

async function snapshotSide(baseUrl, { plant, alohaLive }) {
  const browser = await chromium.launch({ headless: true });
  const snap = {};
  try {
    if (alohaLive) {
      await alohaLiveChecks(browser, baseUrl, snap);
      return { snap, traces: {} };
    }
    await pageChecks(browser, baseUrl, snap, plant);
    await flows(browser, baseUrl, snap);
    await scrollChecks(browser, baseUrl, snap);
    await noJsChecks(browser, baseUrl, snap);
    const traces = await motion(browser, baseUrl);
    return { snap, traces };
  } finally {
    await browser.close();
  }
}

/**
 * Render-only check of the live Aloha widgets (server started with
 * --aloha-live). Loads each page and waits; never clicks inside a widget.
 */
const ALOHA_ORIGINS = [
  "https://cdn.reviewwave.com",
  "https://app.reviewwave.com",
  "https://rw-embed-data.s3.amazonaws.com",
  "https://rw-forms.s3.amazonaws.com",
];
async function alohaLiveChecks(browser, baseUrl, snap) {
  for (const locale of ["en", "es"]) {
    for (const [p, widget] of [
      ["/schedule", "scheduler"],
      ["/patient-forms", "intake"],
    ]) {
      snap[`aloha ${locale}${p}`] = await withPage(
        browser,
        baseUrl,
        { allowOrigins: ALOHA_ORIGINS },
        async (page) => {
          await page.goto(`${baseUrl}/${locale}${p}`, { waitUntil: "networkidle" });
          // Wait for the embed to settle (aria-busy false): ready, or the
          // failure fallback. Never interact with the widget.
          await page
            .waitForFunction(
              (w) =>
                document
                  .querySelector(`main [data-embed="${w}"]`)
                  ?.closest("section")
                  ?.getAttribute("aria-busy") === "false",
              widget,
              { timeout: 45_000 },
            )
            .catch(() => {});
          const busy = await page
            .locator(`main section[aria-busy]:has([data-embed="${widget}"])`)
            .getAttribute("aria-busy");
          const status =
            busy === "true"
              ? "loading"
              : (await page.getByTestId("embed-fallback").count())
                ? "failed"
                : "ready";
          // The chat loads after the first scroll; wait for its launcher.
          await page.mouse.wheel(0, 300);
          const chat = await page
            .locator("#rws-icon-load-chat-btn")
            .first()
            .waitFor({ timeout: 20_000 })
            .then(
              () => true,
              () => false,
            );
          return {
            status,
            chatLaunchers: chat
              ? await page.locator("#rws-icon-load-chat-btn").count()
              : 0,
            vendorScripts: await page.locator('script[src*="reviewwave"]').count(),
          };
        },
      );
    }
  }
}

/**
 * React's useId values (`_R_…_`, `«r1»`, `:r1:`) are opaque and their format
 * changes between React builds; they carry no behavior, so they are masked.
 */
export function normalizeIds(value) {
  return JSON.parse(
    JSON.stringify(value).replace(/_R_[0-9a-z]+_|«[0-9a-z]+»|:[rR][0-9a-z]+:/g, "<rid>"),
  );
}

export async function run({
  "baseline-url": baselineUrl,
  "candidate-url": candidateUrl,
  outDir,
  plant,
  "aloha-live": alohaLiveFlag,
}) {
  const alohaLive = alohaLiveFlag === "true";
  const baseline = await snapshotSide(baselineUrl, { alohaLive });
  const candidate = await snapshotSide(candidateUrl, { plant, alohaLive });
  const expected = Object.keys(baseline.snap).length;
  const differences = diffJson(normalizeIds(baseline.snap), normalizeIds(candidate.snap));
  const motionDifferences = compareTraces(baseline.traces, candidate.traces);
  const name = alohaLive ? "aloha-live" : "behavior";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    path.join(outDir, `${name}.json`),
    `${JSON.stringify({ probe: name, expected, differences, motionDifferences, baseline, candidate }, null, 2)}\n`,
  );
  console.log(
    `${name}: ${expected} checks per side, ${differences.length} difference(s), ${motionDifferences.length} motion difference(s) → ${path.join(outDir, `${name}.json`)}`,
  );
  for (const d of differences.slice(0, 40))
    console.log(
      `  ${d.path}\n    baseline:  ${JSON.stringify(d.baseline)?.slice(0, 300)}\n    candidate: ${JSON.stringify(d.candidate)?.slice(0, 300)}`,
    );
  for (const m of motionDifferences)
    console.log(`  MOTION ${m.trace}: worst Δ ${m.worst ?? m.problem}`);
  if (expected === 0) return 2;
  return differences.length || motionDifferences.length ? 1 : 0;
}
