#!/usr/bin/env node
/**
 * Local end-to-end check of the Contact form against the ACTUAL production
 * build (`npm run build:verify` → `.next-verify`), in English and Spanish:
 *
 *   browser form → /api/inquiry → services → captured email (local files)
 *
 * Isolation (no real provider is ever contacted):
 *  - The server runs with an explicit, safe environment. Every provider and
 *    deployment-identity variable is set here (blank or synthetic). Next.js
 *    loads .env.local at start but never overrides variables already present,
 *    so neither the shell nor .env.local can enable real email, production
 *    Redis, live widgets, or a hosted identity.
 *  - EMAIL_DELIVERY=capture writes messages to artifacts/e2e/email-capture.
 *  - scripts/e2e/egress-guard.mjs runs INSIDE the server: it answers
 *    Turnstile siteverify locally (real-key response shape) and refuses and
 *    logs every other outbound request. Any logged egress fails the run.
 *  - In the browser, the Turnstile script is replaced by a local stub and all
 *    other third-party requests get an empty response (and are listed).
 *  - Aloha widgets stay stubbed (never the live practice account).
 *  - The server binds to 127.0.0.1 only. Synthetic data only.
 *
 * Usage: npm run build:verify && npm run test:e2e
 * Artifacts: artifacts/e2e/ (git-ignored; replaced on every run).
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { chromium } from "playwright";

const ROOT = process.cwd();
const DIST = ".next-verify";
const HOST = "127.0.0.1";
const PORT = Number(process.env.E2E_PORT || 3107);
const BASE = `http://${HOST}:${PORT}`;
const OUT = path.join(ROOT, "artifacts", "e2e");
const CAPTURE_REL = "artifacts/e2e/email-capture";
const CAPTURE = path.join(ROOT, CAPTURE_REL);
const EGRESS_LOG = path.join(OUT, "server-egress.jsonl");
const GUARD = path.join(ROOT, "scripts", "e2e", "egress-guard.mjs");
const RUN = Date.now().toString(36);

const COPY = {
  en: {
    labels: [/^First name/, /^Last name/, /^Email address/, /^Phone number/, /^Message/],
    submit: "Send message",
    success: "Thank you — your message was submitted",
    sendAnother: "Send another message",
    verificationFailed: "The security verification could not load",
  },
  es: {
    labels: [
      /^Nombre/,
      /^Apellido/,
      /^Correo electrónico/,
      /^Número de teléfono/,
      /^Mensaje/,
    ],
    submit: "Enviar mensaje",
    success: "Gracias — su mensaje fue enviado",
    sendAnother: "Enviar otro mensaje",
    verificationFailed: "La verificación de seguridad no se pudo cargar",
  },
};

/** Variables that could change identity, delivery, or providers. */
const CONTROLLED = [
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_TARGET_ENV",
  "VERCEL_REGION",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_PROJECT_ID",
  "DEPLOYMENT_ENV",
  "CI",
  "RESEND_API_KEY",
  "RESEND_BASE_URL",
  "DEV_EMAIL_OVERRIDE",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_SALT",
];

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, HOST, () => server.close(() => resolve(true)));
  });
}

function captures() {
  if (!existsSync(CAPTURE)) return [];
  return readdirSync(CAPTURE)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(path.join(CAPTURE, f), "utf8")));
}

/** Rendered HTML stored next to a capture record (same name, .html). */
function captureHtml(record) {
  const id = createHash("sha256")
    .update(record.idempotencyKey)
    .digest("hex")
    .slice(0, 16);
  return readFileSync(path.join(CAPTURE, `${record.purpose}-${id}.html`), "utf8");
}

function cspOf(response) {
  const header = response.headers()["content-security-policy"] ?? "";
  const directives = Object.fromEntries(
    header
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((p) => p[0])
      .map(([k, ...v]) => [k, v]),
  );
  const nonce = (directives["script-src"] ?? []).find((v) => v.startsWith("'nonce-"));
  return { header, directives, nonce: nonce?.slice(7, -1) };
}

const TURNSTILE_STUB = `
  window.__turnstileRenders = [];
  window.turnstile = {
    render(el, opts) {
      window.__turnstileRenders.push({ action: opts.action, sitekey: opts.sitekey });
      const box = document.createElement("div");
      box.textContent = "verification stub";
      el.appendChild(box);
      window.__turnstileOpts = opts;
      setTimeout(() => (window.__tokensIssued = (window.__tokensIssued || 0) + 1, opts.callback("e2e-token-" + Math.random().toString(36).slice(2))), 30);
      return "w" + window.__turnstileRenders.length;
    },
    reset() {
      const opts = window.__turnstileOpts;
      if (opts) setTimeout(() => (window.__tokensIssued = (window.__tokensIssued || 0) + 1, opts.callback("e2e-token-" + Math.random().toString(36).slice(2))), 30);
    },
    remove() {},
  };
`;

async function main() {
  if (!existsSync(path.join(ROOT, DIST, "BUILD_ID"))) {
    fail(`No build in ${DIST}. Run \`npm run build:verify\` first.`);
  }
  if (!(await portFree(PORT))) fail(`Port ${PORT} is busy; set E2E_PORT.`);

  // Only this script's own directory is ever removed.
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(EGRESS_LOG, "");

  const env = { ...process.env };
  for (const name of CONTROLLED) env[name] = "";
  Object.assign(env, {
    NODE_ENV: "production",
    NEXT_DIST_DIR: DIST,
    NEXT_TELEMETRY_DISABLED: "1",
    EMAIL_DELIVERY: "capture",
    EMAIL_CAPTURE_DIR: CAPTURE_REL,
    INQUIRY_FROM_EMAIL: "website@clinic.example",
    INQUIRY_OWNER_EMAIL: "office@clinic.example",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "e2e-synthetic-site-key",
    TURNSTILE_SECRET_KEY: "e2e-synthetic-secret-not-a-dummy-key",
    TURNSTILE_ALLOWED_HOSTNAMES: HOST,
    ALOHA_WIDGETS: "stub",
    E2E_EGRESS_LOG: EGRESS_LOG,
    E2E_SITEVERIFY_HOSTNAME: HOST,
    NODE_OPTIONS:
      `${process.env.NODE_OPTIONS ?? ""} --import ${pathToFileURL(GUARD).href}`.trim(),
  });

  const serverLog = [];
  const server = spawn(
    process.execPath,
    [
      path.join(ROOT, "node_modules", "next", "dist", "bin", "next"),
      "start",
      "-H",
      HOST,
      "-p",
      String(PORT),
    ],
    { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  server.stdout.on("data", (d) => serverLog.push(String(d)));
  server.stderr.on("data", (d) => serverLog.push(String(d)));

  let browser;
  try {
    const started = Date.now();
    for (;;) {
      try {
        const r = await fetch(`${BASE}/en`, { redirect: "manual" });
        if (r.status < 500) break;
      } catch {
        // not up yet
      }
      if (Date.now() - started > 60_000) throw new Error("server did not start");
      await new Promise((r) => setTimeout(r, 300));
    }

    await apiChecks();

    browser = await chromium.launch();
    for (const locale of ["en", "es"]) await formFlow(browser, locale);
    await fallbackChecks(browser);
    await renderingChecks(browser);

    // Server-side egress: only stubbed siteverify calls are allowed.
    const egress = readFileSync(EGRESS_LOG, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    const blocked = egress.filter((e) => e.kind !== "siteverify-stubbed");
    check(
      "server made no outbound provider requests (siteverify answered locally)",
      blocked.length === 0,
      JSON.stringify(blocked),
    );
    check(
      "server verified every submission with siteverify (stubbed)",
      egress.filter((e) => e.kind === "siteverify-stubbed").length === 4,
      `${egress.length} entries`,
    );
  } catch (error) {
    check("run completed", false, error instanceof Error ? error.message : String(error));
  } finally {
    await browser?.close();
    server.kill("SIGTERM");
    writeFileSync(path.join(OUT, "server.log"), serverLog.join(""));
  }

  const failed = results.filter((r) => !r.ok);
  writeFileSync(path.join(OUT, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
  console.log(
    `\n${results.length - failed.length}/${results.length} checks passed. Artifacts: artifacts/e2e/`,
  );
  process.exit(failed.length ? 1 : 0);
}

async function apiChecks() {
  const url = `${BASE}/api/inquiry?locale=en`;
  const before = captures().length;
  const same = { "content-type": "application/json", "sec-fetch-site": "same-origin" };
  const body = JSON.stringify({
    firstName: "Api",
    lastName: "Check",
    email: `api-${RUN}@example.test`,
    phone: "9085550100",
    message: "Synthetic API boundary check.",
    turnstileToken: "e2e-token",
  });

  const get = await fetch(url);
  check(
    "GET → 405 with Allow: POST",
    get.status === 405 && get.headers.get("allow") === "POST",
  );
  const text = await fetch(url, {
    method: "POST",
    headers: { ...same, "content-type": "text/plain" },
    body,
  });
  check("text/plain → 415", text.status === 415);
  const cross = await fetch(url, {
    method: "POST",
    headers: { ...same, "sec-fetch-site": "cross-site" },
    body,
  });
  check("cross-site Fetch Metadata → 403", cross.status === 403);
  const evil = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://evil.example",
      host: "evil.example",
    },
    body,
  });
  check("foreign Origin (forged Host) → 403", evil.status === 403);
  const big = await fetch(url, {
    method: "POST",
    headers: same,
    body: JSON.stringify({ message: "é".repeat(9000) }),
  });
  check("16 KB UTF-8 byte cap → 413", big.status === 413);
  const honeypot = await fetch(url, {
    method: "POST",
    headers: same,
    body: JSON.stringify({ ...JSON.parse(body), company: "bot" }),
  });
  check("honeypot → 200 without sending", honeypot.status === 200);
  check(
    "API responses are no-store",
    [get, text, cross, big, honeypot].every(
      (r) => r.headers.get("cache-control") === "no-store",
    ),
  );
  check("rejected API requests captured zero emails", captures().length === before);
}

async function newContext(browser, { blockTurnstile = false } = {}) {
  const context = await browser.newContext();
  const thirdParty = new Set();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === HOST) return route.continue();
    if (url.href.startsWith("https://challenges.cloudflare.com/turnstile/v0/api.js")) {
      if (blockTurnstile) return route.abort("blockedbyclient");
      return route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: TURNSTILE_STUB,
      });
    }
    thirdParty.add(url.origin);
    return route.fulfill({ status: 204, body: "" });
  });
  await context.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return { context, thirdParty };
}

function watch(page) {
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

async function fill(page, locale, values) {
  const [first, last, email, phone, message] = COPY[locale].labels;
  await page.getByLabel(first).fill(values.firstName);
  await page.getByLabel(last).fill(values.lastName);
  await page.getByLabel(email).fill(values.email);
  await page.getByLabel(phone).fill(values.phone);
  await page.getByLabel(message).fill(values.message);
}

async function formFlow(browser, locale) {
  const copy = COPY[locale];
  const { context, thirdParty } = await newContext(browser);
  const page = await context.newPage();
  const errors = watch(page);

  const first = await page.goto(`${BASE}/${locale}/contact`);
  const csp1 = cspOf(first);
  const html = await first.text();
  const script = csp1.directives["script-src"] ?? [];
  check(
    `[${locale}] production CSP: nonce + strict-dynamic, no unsafe-*/wildcards in script-src`,
    csp1.nonce &&
      script.includes("'strict-dynamic'") &&
      !script.some((v) => v.includes("unsafe") || v.includes("*")) &&
      (csp1.directives["frame-ancestors"] ?? []).join(" ") === "'none'",
    csp1.header,
  );
  check(
    `[${locale}] Next scripts carry the response nonce`,
    html.includes(`nonce="${csp1.nonce}"`),
  );
  const second = await page.goto(`${BASE}/${locale}/contact`);
  check(
    `[${locale}] nonce is fresh per request`,
    cspOf(second).nonce && cspOf(second).nonce !== csp1.nonce,
  );

  check(
    `[${locale}] server-rendered form marker (used by the production health check)`,
    html.includes('data-contact-form="ready"') &&
      !html.includes('data-contact-form="unavailable"'),
  );
  await page.waitForFunction(() => (window.__turnstileRenders ?? []).length > 0);
  const renders = await page.evaluate(() => window.__turnstileRenders);
  check(
    `[${locale}] Turnstile rendered with action "contact"`,
    renders[0]?.action === "contact",
  );

  const marker = `marker-${locale}-${RUN}`;
  const values = {
    firstName: locale === "es" ? "Lucía" : "Avery",
    lastName: "Synthetic",
    email: `visitor-${locale}-${RUN}@example.test`,
    phone: "9085550101",
    message: `Synthetic test message ${marker}. Please ignore.`,
  };
  await fill(page, locale, values);
  await page.waitForFunction(() => (window.__tokensIssued ?? 0) >= 1);
  await page.getByRole("button", { name: copy.submit }).click();
  const status = page.getByRole("status").filter({ hasText: copy.success });
  await status.waitFor({ timeout: 15_000 });
  check(`[${locale}] inline success shown`, await status.isVisible());

  const mine = captures().filter(
    (c) => c.to === values.email || c.replyTo === values.email,
  );
  const office = mine.find((c) => c.purpose === "office");
  const confirmation = mine.find((c) => c.purpose === "confirmation");
  check(
    `[${locale}] office email captured: office recipient, reply-to visitor, [TEST] subject, message included`,
    office &&
      office.to === "office@clinic.example" &&
      office.replyTo === values.email &&
      office.subject.startsWith("[TEST] ") &&
      office.text.includes(marker) &&
      (locale === "es"
        ? office.subject.includes("[ES]")
        : !office.subject.includes("[ES]")),
    JSON.stringify(office ?? null),
  );
  check(
    `[${locale}] confirmation captured with NO submitted content`,
    confirmation &&
      confirmation.subject.startsWith("[TEST] ") &&
      !confirmation.text.includes(marker) &&
      !confirmation.text.includes(values.firstName) &&
      !captureHtml(confirmation).includes(marker) &&
      !captureHtml(confirmation).includes(values.firstName),
    JSON.stringify(confirmation ?? null),
  );

  // Replay the identical submission: success again, nothing new sent.
  const countBefore = captures().length;
  await page.getByRole("button", { name: copy.sendAnother }).click();
  await fill(page, locale, values);
  // The widget issues a fresh token after the reset that follows a success.
  await page.waitForFunction(() => (window.__tokensIssued ?? 0) >= 2);
  // Settle to null on timeout right away: if no request is sent, this wait
  // expires while the success wait below is still pending, and an unhandled
  // rejection would end the run before the diagnostics in the catch block.
  const replayResponse = page
    .waitForResponse((r) => r.url().includes("/api/inquiry"), { timeout: 15_000 })
    .catch(() => null);
  await page.getByRole("button", { name: copy.submit }).click();
  try {
    await page
      .getByRole("status")
      .filter({ hasText: copy.success })
      .waitFor({ timeout: 15_000 });
  } catch (error) {
    const api = await replayResponse;
    const alertText = await page
      .getByRole("alert")
      .first()
      .textContent()
      .catch(() => "");
    await page.screenshot({
      path: path.join(OUT, `replay-failure-${locale}.png`),
      fullPage: true,
    });
    const state = await page.evaluate(() => ({
      tokensIssued: window.__tokensIssued ?? 0,
      submitDisabled:
        document.querySelector("form button[type=submit]")?.disabled ?? null,
      invalid: [...document.querySelectorAll("[aria-invalid=true]")].map((e) => e.name),
    }));
    throw new Error(
      `[${locale}] replay: no success (api ${api ? api.status() : "no request"}; alert "${alertText?.trim()}"; ${JSON.stringify(state)})`,
      { cause: error },
    );
  }
  check(
    `[${locale}] identical resubmission is deduplicated`,
    captures().length === countBefore,
  );

  const csp = await page.evaluate(() => window.__csp);
  check(`[${locale}] no CSP violations`, csp.length === 0, csp.join("; "));
  check(`[${locale}] no console errors`, errors.length === 0, errors.join(" | "));
  console.log(
    `  [${locale}] third-party requests stubbed in browser: ${[...thirdParty].join(", ") || "none"}`,
  );
  await context.close();
}

async function fallbackChecks(browser) {
  // Turnstile blocked → localized phone fallback, no submission possible.
  for (const locale of ["en", "es"]) {
    const { context } = await newContext(browser, { blockTurnstile: true });
    const page = await context.newPage();
    await page.goto(`${BASE}/${locale}/contact`);
    const notice = page.getByText(COPY[locale].verificationFailed).first();
    await notice.waitFor({ timeout: 15_000 }).catch(() => {});
    check(
      `[${locale}] blocked Turnstile shows the phone fallback`,
      await notice.isVisible(),
    );
    await context.close();
  }

  // Aloha stays stubbed: no vendor script, phone alternative shown, no chat.
  const { context, thirdParty } = await newContext(browser);
  const page = await context.newPage();
  const errors = watch(page);
  for (const route of ["/en/schedule", "/es/patient-forms"]) {
    await page.goto(`${BASE}${route}`);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(500);
    const disabled = await page.getByTestId("embed-disabled").isVisible();
    const vendorScripts = await page.locator('script[src*="reviewwave"]').count();
    check(
      `${route}: live Aloha widget not loaded; phone alternative shown`,
      disabled && vendorScripts === 0,
    );
  }
  check(
    "no Aloha origin contacted by the browser",
    ![...thirdParty].some((o) => o.includes("reviewwave")),
  );
  const csp = await page.evaluate(() => window.__csp);
  check(
    "embed pages: no CSP violations or console errors",
    csp.length === 0 && errors.length === 0,
    [...csp, ...errors].join(" | "),
  );
  await context.close();
}

async function renderingChecks(browser) {
  // Without JavaScript, nothing may stay hidden: the home hero is static and
  // reveal-on-scroll content has a <noscript> override.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const route of ["/en", "/es", "/en/services"]) {
    await page.goto(`${BASE}${route}`);
    const state = await page.evaluate(() => {
      const opacity = (el) => {
        let value = 1;
        for (let e = el; e; e = e.parentElement)
          value *= Number(getComputedStyle(e).opacity);
        return value;
      };
      const h1 = document.querySelector("h1");
      const hidden = [...document.querySelectorAll("[data-animate-in]")].filter(
        (el) => opacity(el) === 0,
      ).length;
      return { h1: h1 ? opacity(h1) : 0, hidden };
    });
    check(
      `${route}: content visible without JavaScript`,
      state.h1 === 1 && state.hidden === 0,
      JSON.stringify(state),
    );
  }
  await context.close();

  // Search engines read canonical/hreflang/robots from the initial <head>.
  const googlebot =
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
  const html = await (
    await fetch(`${BASE}/en/contact`, { headers: { "user-agent": googlebot } })
  ).text();
  const head = html.slice(0, html.indexOf("</head>"));
  const tags = [
    "<title>",
    '<meta name="description"',
    '<link rel="canonical"',
    'hrefLang="es"',
    '<meta name="robots"',
  ];
  const missing = tags.filter((tag) => !head.includes(tag));
  check(
    "metadata (title, description, canonical, hreflang, robots) in <head> for Googlebot",
    missing.length === 0,
    missing.join(", "),
  );

  // The 404 page has a title in <head> and offers the office phone.
  for (const [locale, title] of [
    ["en", "Page not found"],
    ["es", "Página no encontrada"],
  ]) {
    const response = await fetch(`${BASE}/${locale}/no-such-page`);
    const body = await response.text();
    const notFoundHead = body.slice(0, body.indexOf("</head>"));
    check(
      `[${locale}] 404 page: status 404, title in <head>, office phone link`,
      response.status === 404 &&
        notFoundHead.includes(`<title>${title}`) &&
        body.includes('href="tel:+19084979440"'),
    );
  }
}

main();
