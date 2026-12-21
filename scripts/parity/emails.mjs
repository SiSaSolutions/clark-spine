/**
 * Compare the emails captured by two `npm run test:e2e` runs (office and
 * confirmation, both locales). Each run uses a unique token in the synthetic
 * visitor address; that token, the submission reference shown to the
 * office, capture timestamps, and the content-derived idempotency key are the
 * only values masked. Everything else, including the
 * full HTML and text bodies, must be byte-identical.
 *
 *   node scripts/parity/cli.mjs emails --baseline-dir=<capture dir> --candidate-dir=<capture dir> --label=…
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { diffJson } from "./diff.mjs";

export function loadCaptures(dir) {
  const out = {};
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const record = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    const html = readFileSync(path.join(dir, file.replace(/\.json$/, ".html")), "utf8");
    const token = JSON.stringify(record).match(/visitor-(?:en|es)-([a-z0-9]+)@/)?.[1];
    // The office email shows an opaque submission reference derived from the
    // (run-specific) submission; mask that value too.
    const reference = record.text?.match(/Reference: ([0-9A-F]{6,})/)?.[1];
    const mask = (s) => {
      let out = token ? s.replaceAll(token, "<run>") : s;
      if (reference) out = out.replaceAll(reference, "<reference>");
      return out;
    };
    const normalized = JSON.parse(mask(JSON.stringify(record)));
    normalized.capturedAt = "<time>";
    normalized.idempotencyKey = record.idempotencyKey?.replace(
      /[0-9a-f]{40}$/,
      "<digest>",
    );
    const locale = /\[ES\]|Gracias|recibimos/i.test(record.subject) ? "es" : "en";
    out[`${record.purpose} ${locale}`] = { ...normalized, html: mask(html) };
  }
  return out;
}

export async function run({ "baseline-dir": a, "candidate-dir": b, outDir }) {
  const baseline = loadCaptures(a);
  const candidate = loadCaptures(b);
  const differences = diffJson(baseline, candidate);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    path.join(outDir, "emails.json"),
    `${JSON.stringify({ probe: "emails", expected: Object.keys(baseline).length, differences }, null, 2)}\n`,
  );
  console.log(
    `emails: ${Object.keys(baseline).length} baseline / ${Object.keys(candidate).length} candidate captures, ${differences.length} difference(s)`,
  );
  for (const d of differences.slice(0, 20)) console.log(`  ${d.path}`);
  if (Object.keys(baseline).length !== 4) return 2;
  return differences.length ? 1 : 0;
}
