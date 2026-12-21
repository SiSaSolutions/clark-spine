/**
 * Deterministic browser contexts for parity runs.
 *
 * Same-origin requests pass; Turnstile is replaced by the shared stub (or
 * blocked); every other third-party request gets an empty response unless
 * its origin is explicitly allowed (the render-only live Aloha check). CSP
 * violations, console errors, and page errors are collected per page.
 */
import { TURNSTILE_SRC, TURNSTILE_STUB } from "./env.mjs";

/** Fixed client clock so any Date-dependent client rendering is stable. */
export const FIXED_TIME = new Date("2026-12-21T15:00:00-05:00");

export async function newParityContext(
  browser,
  baseUrl,
  {
    viewport = { width: 1440, height: 900 },
    reducedMotion = "reduce",
    javaScriptEnabled = true,
    blockTurnstile = false,
    allowOrigins = [],
    locale = "en-US",
  } = {},
) {
  const origin = new URL(baseUrl).origin;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion,
    colorScheme: "light",
    timezoneId: "America/New_York",
    locale,
    javaScriptEnabled,
  });
  const thirdParty = new Set();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    // Vercel Web Analytics/Speed Insights exist only on deployments; never
    // load or report them from a test browser (keeps real analytics clean).
    if (url.origin === origin && url.pathname.startsWith("/_vercel/")) {
      return route.fulfill({ status: 204, body: "" });
    }
    if (url.origin === origin || url.protocol === "data:") return route.continue();
    if (url.href.startsWith(TURNSTILE_SRC)) {
      if (blockTurnstile) return route.abort("blockedbyclient");
      return route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: TURNSTILE_STUB,
      });
    }
    if (allowOrigins.some((o) => url.origin === o)) return route.continue();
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

/** Attach error collectors to a page. */
export function watchPage(page) {
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e)}`));
  return errors;
}

export async function cspViolations(page) {
  return page.evaluate(() => window.__csp ?? []).catch(() => []);
}

/**
 * Scroll through the page so lazy images load, wait for them to decode and
 * for fonts, then return to the top.
 */
export async function settleFullPage(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    const pending = Array.from(document.images).map((img) =>
      img.complete
        ? img.decode().catch(() => {})
        : new Promise((r) => {
            img.addEventListener("load", r, { once: true });
            img.addEventListener("error", r, { once: true });
          }).then(() => img.decode().catch(() => {})),
    );
    await Promise.race([Promise.all(pending), new Promise((r) => setTimeout(r, 15_000))]);
    window.scrollTo(0, 0);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForTimeout(250);
}
