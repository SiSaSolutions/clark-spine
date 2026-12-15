/**
 * Email visual QA — renders every sample in `src/emails/samples.tsx` through
 * the real send-path renderer (`src/emails/render.tsx`) and screenshots it
 * under approximations of the major mail clients, in light and dark mode,
 * from 320px phones to desktop. Writes HTML, PNGs, and a contact sheet
 * (`index.html`) to artifacts/email-qa/ (git-ignored).
 *
 * These are browser approximations, not the clients themselves. They catch
 * layout, wrapping, overflow, and dark-mode palette problems early; confirm
 * in real inboxes with `npm run email:send-test` (see docs/email-qa.md).
 *
 * Usage: npm run email:qa [-- --only=confirmation-es]
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { type Browser, chromium, webkit } from "playwright";
import React from "react";

import { emailLogos } from "@/emails/assets/logo";
import { renderConfirmationEmail, renderOwnerEmail } from "@/emails/render";
import { emailSamples } from "@/emails/samples";

// tsx compiles the templates' JSX with the classic runtime (tsconfig keeps
// `jsx: preserve` for Next), which expects a global React.
(globalThis as { React?: typeof React }).React = React;

const OUT = path.resolve("artifacts/email-qa");
const LOCAL_ORIGIN = "http://localhost:3000";

interface Scenario {
  id: string;
  label: string;
  engine: "chromium" | "webkit";
  widths: number[];
  colorScheme: "light" | "dark";
  /** Block Google Fonts, like Gmail and Outlook (fallback fonts). */
  blockWebFonts?: boolean;
  /** Approximate Gmail iOS / Android forced dark mode (full color inversion). */
  forcedInversion?: boolean;
  /** Approximate Outlook.com dark mode (adds its `data-ogsc` marker). */
  outlookDark?: boolean;
}

const scenarios: Scenario[] = [
  {
    id: "apple-light",
    label: "Apple Mail / iOS Mail — light",
    engine: "webkit",
    widths: [320, 375, 768, 1024],
    colorScheme: "light",
  },
  {
    id: "apple-dark",
    label: "Apple Mail / iOS Mail — dark (prefers-color-scheme)",
    engine: "webkit",
    widths: [375, 1024],
    colorScheme: "dark",
  },
  {
    id: "gmail-light",
    label: "Gmail web / app — light (fallback fonts, no dark media query)",
    engine: "chromium",
    widths: [320, 375, 600, 1024],
    colorScheme: "light",
    blockWebFonts: true,
  },
  {
    id: "gmail-app-forced-dark",
    label: "Gmail iOS/Android dark — forced inversion (approximation)",
    engine: "chromium",
    widths: [375],
    colorScheme: "light",
    blockWebFonts: true,
    forcedInversion: true,
  },
  {
    id: "outlook-com-dark",
    label: "Outlook.com dark — [data-ogsc] rules (approximation)",
    engine: "chromium",
    widths: [1024],
    colorScheme: "light",
    blockWebFonts: true,
    outlookDark: true,
  },
];

/** Browser previews cannot resolve cid: images; swap in data URIs. */
function inlineLogos(html: string): string {
  return html
    .replaceAll(
      "cid:clark-spine-logo-light",
      `data:image/png;base64,${emailLogos.light.base64}`,
    )
    .replaceAll(
      "cid:clark-spine-logo-dark",
      `data:image/png;base64,${emailLogos.dark.base64}`,
    );
}

const INVERSION_CSS = `
  html { filter: invert(1) hue-rotate(180deg); background: #fff; }
  img { filter: invert(1) hue-rotate(180deg); }
`;

async function main() {
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
  const samples = emailSamples.filter((s) => !only || s.id === only);
  if (samples.length === 0) throw new Error(`No sample matches --only=${only}`);

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const browsers: Partial<Record<Scenario["engine"], Browser>> = {};
  const launch = async (engine: Scenario["engine"]) =>
    (browsers[engine] ??= await (engine === "webkit" ? webkit : chromium).launch());

  const shots: { sample: string; scenario: Scenario; width: number; file: string }[] = [];
  const problems: string[] = [];

  for (const sample of samples) {
    const rendered =
      sample.kind === "confirmation"
        ? await renderConfirmationEmail({
            data: sample.data,
            locale: sample.locale,
            origin: LOCAL_ORIGIN,
          })
        : await renderOwnerEmail({
            data: sample.data,
            submittedLocale: sample.locale,
            requestId: "qa-0000",
            origin: LOCAL_ORIGIN,
          });
    const htmlFile = path.join(OUT, `${sample.id}.html`);
    await writeFile(htmlFile, inlineLogos(rendered.html));
    await writeFile(path.join(OUT, `${sample.id}.txt`), rendered.text);

    const bytes = Buffer.byteLength(rendered.html);
    if (bytes > 100_000) {
      problems.push(
        `${sample.id}: HTML is ${bytes} bytes; Gmail clips messages over ~102 KB`,
      );
    }

    for (const scenario of scenarios) {
      const browser = await launch(scenario.engine);
      for (const width of scenario.widths) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          colorScheme: scenario.colorScheme,
          deviceScaleFactor: 2,
        });
        if (scenario.blockWebFonts) {
          await context.route("https://fonts.googleapis.com/**", (r) => r.abort());
          await context.route("https://fonts.gstatic.com/**", (r) => r.abort());
        }
        const page = await context.newPage();
        await page.goto(`file://${htmlFile}`, { waitUntil: "load" });
        if (scenario.forcedInversion) await page.addStyleTag({ content: INVERSION_CSS });
        if (scenario.outlookDark) {
          await page.evaluate(() => document.body.setAttribute("data-ogsc", ""));
        }
        await page.evaluate(() => document.fonts.ready);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        if (overflow > 0) {
          problems.push(
            `${sample.id} @ ${scenario.id} ${width}px: ${overflow}px horizontal overflow`,
          );
        }
        const brokenImages = await page.evaluate(
          () =>
            [...document.images]
              .filter((img) => img.getBoundingClientRect().width > 0)
              .filter((img) => !img.complete || img.naturalWidth === 0).length,
        );
        if (brokenImages > 0) {
          problems.push(
            `${sample.id} @ ${scenario.id} ${width}px: ${brokenImages} broken image(s)`,
          );
        }

        const file = `${sample.id}--${scenario.id}--${width}.png`;
        await page.screenshot({ path: path.join(OUT, file), fullPage: true });
        shots.push({ sample: sample.id, scenario, width, file });
        await context.close();
      }
    }
    console.log(`✓ ${sample.id}`);
  }

  await Promise.all(Object.values(browsers).map((b) => b?.close()));
  await writeFile(path.join(OUT, "index.html"), contactSheet(shots, problems));

  console.log(
    `\n${shots.length} screenshots → ${path.relative(process.cwd(), OUT)}/index.html`,
  );
  if (problems.length > 0) {
    console.log(`\n${problems.length} problem(s):`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exitCode = 1;
  } else {
    console.log("No overflow, broken images, or size problems found.");
  }
}

function contactSheet(
  shots: { sample: string; scenario: Scenario; width: number; file: string }[],
  problems: string[],
): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const bySample = new Map<string, typeof shots>();
  for (const shot of shots)
    bySample.set(shot.sample, [...(bySample.get(shot.sample) ?? []), shot]);
  const sections = [...bySample.entries()]
    .map(
      ([sample, list]) => `<section><h2>${esc(sample)}
  <a href="${esc(sample)}.html">html</a> · <a href="${esc(sample)}.txt">text</a></h2>
  <div class="grid">${list
    .map(
      (s) => `<figure><figcaption>${esc(s.scenario.label)} · ${s.width}px</figcaption>
    <a href="${esc(s.file)}"><img src="${esc(s.file)}" loading="lazy" alt=""></a></figure>`,
    )
    .join("")}</div></section>`,
    )
    .join("");
  return `<!doctype html><meta charset="utf-8"><title>Email QA</title>
<style>
  body{font:14px system-ui,sans-serif;margin:24px;background:#f5f8fb;color:#16202e}
  h2{font-size:18px;margin:32px 0 12px}h2 a{font-size:13px;font-weight:400}
  .grid{display:flex;gap:16px;align-items:flex-start;overflow-x:auto;padding-bottom:12px}
  figure{margin:0;flex:none}figcaption{font-size:12px;color:#5a6a7e;margin-bottom:6px;max-width:260px}
  img{width:260px;border:1px solid #e2e7ee;background:#fff}
  .problems{background:#fff7ed;border:1px solid #fed7aa;padding:12px 16px;border-radius:8px}
</style>
<h1>Email QA</h1>
<p>Browser approximations of mail clients. Confirm in real inboxes with <code>npm run email:send-test</code>.</p>
${
  problems.length
    ? `<div class="problems"><strong>Problems</strong><ul>${problems.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`
    : "<p>No overflow, broken images, or size problems found.</p>"
}
${sections}`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
