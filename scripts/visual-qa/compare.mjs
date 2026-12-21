#!/usr/bin/env node
/**
 * Visual parity: capture every compare scenario from a BASELINE server and a
 * CANDIDATE server back-to-back (same browser, same settings), diff the
 * pixels, and write a report. Any differing pixel fails the run; there is no
 * tolerance and no masking.
 *
 *   node scripts/visual-qa/compare.mjs \
 *     --baseline-url=http://127.0.0.1:3201 --candidate-url=http://127.0.0.1:3202 \
 *     --label=s3-next16 [--page=home,contact] [--locale=en] [--viewport=mobile|390x844]
 *     [--state=default,mobile-menu] [--store-baseline=<commit>] [--plant]
 *
 * Output: artifacts/screenshots/compare/<label>/{baseline,candidate,diff}/,
 * report.json, index.html. `--store-baseline=<commit>` also copies the
 * baseline captures into artifacts/screenshots/baseline/<commit>/ with a
 * sha256 manifest; that directory is write-once.
 * `--plant` adds a 1px outline on the candidate side only: a control that
 * must make the run fail.
 *
 * Exit codes: 0 all equal, 1 differences or page errors, 2 inconclusive
 * (a capture failed, or nothing was selected).
 */
import { createHash } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "playwright";

import {
  cspViolations,
  newParityContext,
  settleFullPage,
  watchPage,
} from "../parity/browser.mjs";
import { openMobileMenu } from "./capture.mjs";
import {
  assertSafeCompareFile,
  compareRunDirs,
  createWriteOnceBaselineDir,
} from "./fs-safety.mjs";
import { comparePngs } from "./image-diff.mjs";
import { COMPARE_SCENARIOS, ROOT } from "./scenarios.mjs";

const PLANT_CSS =
  "footer { outline: 1px solid #ff00ff !important; outline-offset: -1px; }";

function parseArgs(argv) {
  const opts = { filters: {} };
  for (const arg of argv) {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    if (key === "plant") opts.plant = true;
    else if (["baseline-url", "candidate-url", "label", "store-baseline"].includes(key))
      opts[key] = value;
    else if (["page", "locale", "viewport", "state"].includes(key))
      opts.filters[key] = value.split(",").filter(Boolean);
    else throw new Error(`unknown argument ${arg}`);
  }
  for (const required of ["baseline-url", "candidate-url", "label"]) {
    if (!opts[required]) throw new Error(`--${required} is required`);
  }
  return opts;
}

function selected({ page, locale, viewport, state }) {
  return COMPARE_SCENARIOS.filter(
    (s) =>
      (!page || page.includes(s.routeSlug)) &&
      (!locale || locale.includes(s.locale)) &&
      (!viewport || viewport.includes(s.class) || viewport.includes(s.viewportName)) &&
      (!state || state.includes(s.state)),
  );
}

/** Put the page into the scenario's state. Throws if the state is unreachable. */
async function applyState(page, scenario) {
  switch (scenario.state) {
    case "default":
    case "turnstile-unavailable":
      return;
    case "mobile-menu": {
      const failures = await openMobileMenu({ page, scenario });
      if (failures.length) throw new Error(failures.join("; "));
      return;
    }
    case "faq-open": {
      const button = page
        .locator("main button[aria-expanded='false'][aria-controls]")
        .first();
      await button.click();
      await page
        .locator("main button[aria-expanded='true'][aria-controls]")
        .first()
        .waitFor();
      return;
    }
    case "lightbox-open": {
      await page.locator("main button:has(img)").first().click();
      await page.locator("[role='dialog'][aria-modal='true']").waitFor();
      await page.evaluate(() =>
        Promise.all(
          Array.from(document.querySelectorAll("[role='dialog'] img")).map((img) =>
            img.decode().catch(() => {}),
          ),
        ),
      );
      return;
    }
    case "skip-link-focus":
      await page.keyboard.press("Tab");
      return;
    case "contact-errors": {
      const submit = page.locator("main form button[type='submit']");
      await submit.scrollIntoViewIfNeeded();
      await submit.click();
      await page.locator("main form [aria-invalid='true']").first().waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      return;
    }
    default:
      throw new Error(`no action for state ${scenario.state}`);
  }
}

async function captureSide(browser, baseUrl, scenario, { plant }) {
  const { context } = await newParityContext(browser, baseUrl, {
    viewport: { width: scenario.width, height: scenario.height },
    blockTurnstile: scenario.state === "turnstile-unavailable",
  });
  const page = await context.newPage();
  const errors = watchPage(page);
  try {
    const response = await page.goto(`${baseUrl}/${scenario.locale}${scenario.path}`, {
      waitUntil: "networkidle",
      timeout: 45_000,
    });
    const status = response?.status() ?? 0;
    if (plant) await page.addStyleTag({ content: PLANT_CSS });
    await settleFullPage(page);
    await applyState(page, scenario);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await page.waitForTimeout(300);
    const png = await page.screenshot({
      type: "png",
      fullPage: scenario.fullPage,
      animations: "disabled",
      caret: "hide",
    });
    const csp = await cspViolations(page);
    return { png, status, errors: [...errors, ...csp.map((c) => `csp: ${c}`)] };
  } finally {
    await context.close();
  }
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function reportHtml(label, rows) {
  const cell = (dir, file) =>
    file ? `<a href="${dir}/${file}"><img loading="lazy" src="${dir}/${file}"></a>` : "";
  const body = rows
    .map(
      (r) =>
        `<tr class="${r.verdict}"><td><b>${r.id}</b><br>${r.verdict}<br>` +
        `${r.mismatched ?? "-"} px${r.sizeMismatch ? `<br>size ${r.sizes.a} → ${r.sizes.b}` : ""}` +
        `${r.bbox ? `<br>bbox ${JSON.stringify(r.bbox)}` : ""}` +
        `${r.notes.length ? `<br><small>${r.notes.join("<br>")}</small>` : ""}</td>` +
        `<td>${cell("baseline", r.verdict === "inconclusive" ? null : r.filename)}</td>` +
        `<td>${cell("candidate", r.verdict === "inconclusive" ? null : r.filename)}</td>` +
        `<td>${cell("diff", r.diff ? r.filename : null)}</td></tr>`,
    )
    .join("\n");
  return `<!doctype html><meta charset="utf-8"><title>Visual parity: ${label}</title>
<style>body{font:13px system-ui;margin:16px}table{border-collapse:collapse}td{border:1px solid #ccc;vertical-align:top;padding:4px}
img{width:260px}tr.equal td:first-child{background:#e8f6e8}tr.different td:first-child{background:#fde8e8}tr.inconclusive td:first-child{background:#fff4d6}</style>
<h1>Visual parity: ${label}</h1><p>Worst first. Columns: baseline, candidate, diff (red = changed pixel).</p>
<table><tr><th>scenario</th><th>baseline</th><th>candidate</th><th>diff</th></tr>${body}</table>`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const scenarios = selected(opts.filters);
  if (!scenarios.length) {
    console.error("visual compare: no scenarios selected — INCONCLUSIVE");
    process.exit(2);
  }
  const dirs = compareRunDirs(opts.label);
  await rm(dirs.root, { recursive: true, force: true });
  for (const d of [dirs.baseline, dirs.candidate, dirs.diff])
    await mkdir(d, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const diffPage = await (await browser.newContext()).newPage();
  const rows = [];
  try {
    for (const scenario of scenarios) {
      const row = { id: scenario.id, filename: scenario.filename, notes: [] };
      try {
        const a = await captureSide(browser, opts["baseline-url"], scenario, {});
        const b = await captureSide(browser, opts["candidate-url"], scenario, {
          plant: opts.plant,
        });
        await writeFile(assertSafeCompareFile(dirs.baseline, scenario.filename), a.png);
        await writeFile(assertSafeCompareFile(dirs.candidate, scenario.filename), b.png);
        const result = await comparePngs(diffPage, a.png, b.png);
        if (result.diffPng) {
          await writeFile(
            assertSafeCompareFile(dirs.diff, scenario.filename),
            result.diffPng,
          );
        }
        if (a.status !== b.status) row.notes.push(`status ${a.status} → ${b.status}`);
        // Errors present on both sides (an expected 404 resource, a blocked
        // script) are recorded but are not a difference; one-sided errors are.
        row.sharedErrors = a.errors.filter((e) => b.errors.includes(e));
        for (const e of a.errors.filter((x) => !b.errors.includes(x)))
          row.notes.push(`baseline only: ${e}`);
        for (const e of b.errors.filter((x) => !a.errors.includes(x)))
          row.notes.push(`candidate only: ${e}`);
        Object.assign(row, {
          verdict: result.equal && row.notes.length === 0 ? "equal" : "different",
          mismatched: result.mismatched,
          sizeMismatch: result.sizeMismatch,
          sizes: result.sizes,
          bbox: result.bbox,
          diff: Boolean(result.diffPng),
          baselineSha256: sha256(a.png),
          candidateSha256: sha256(b.png),
        });
      } catch (error) {
        row.verdict = "inconclusive";
        row.notes.push(
          error instanceof Error ? error.message.split("\n")[0] : String(error),
        );
      }
      rows.push(row);
      process.stdout.write(
        `${scenario.id.padEnd(52)} ${row.verdict}${row.mismatched ? ` (${row.mismatched} px)` : ""}\n`,
      );
    }
  } finally {
    await browser.close();
  }

  const rank = { inconclusive: 0, different: 1, equal: 2 };
  rows.sort(
    (x, y) =>
      rank[x.verdict] - rank[y.verdict] || (y.mismatched ?? 0) - (x.mismatched ?? 0),
  );
  const counts = Object.fromEntries(
    ["equal", "different", "inconclusive"].map((v) => [
      v,
      rows.filter((r) => r.verdict === v).length,
    ]),
  );
  const report = {
    label: opts.label,
    generatedAt: new Date().toISOString(),
    baselineUrl: opts["baseline-url"],
    candidateUrl: opts["candidate-url"],
    plant: Boolean(opts.plant),
    expected: scenarios.length,
    counts,
    rows,
  };
  await writeFile(
    path.join(dirs.root, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  await writeFile(path.join(dirs.root, "index.html"), reportHtml(opts.label, rows));

  if (opts["store-baseline"]) {
    if (counts.inconclusive) {
      console.error("not storing a baseline from a run with inconclusive captures");
    } else {
      const dir = await createWriteOnceBaselineDir(opts["store-baseline"]);
      const { copyFile } = await import("node:fs/promises");
      const manifest = {};
      for (const row of rows) {
        await copyFile(
          path.join(dirs.baseline, row.filename),
          path.join(dir, row.filename),
        );
        manifest[row.filename] = row.baselineSha256;
      }
      await writeFile(
        path.join(dir, "manifest.json"),
        `${JSON.stringify(manifest, null, 2)}\n`,
      );
      console.log(
        `stored ${rows.length} baseline captures in ${path.relative(ROOT, dir)}`,
      );
    }
  }

  console.log(
    `\n${scenarios.length} scenarios: ${counts.equal} equal, ${counts.different} different, ` +
      `${counts.inconclusive} inconclusive → ${path.relative(ROOT, dirs.root)}/index.html`,
  );
  process.exit(counts.inconclusive ? 2 : counts.different ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(2);
});
