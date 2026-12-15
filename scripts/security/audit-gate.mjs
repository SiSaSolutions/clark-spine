#!/usr/bin/env node
/**
 * Production dependency advisory gate.
 *
 * Fails (exit 1) when `npm audit --omit=dev` reports a HIGH or CRITICAL
 * advisory that is not on the reviewed allow-list, or when an allow-list entry
 * has expired or is invalid (missing reason, or expiring more than
 * MAX_EXPIRY_DAYS ahead). Accepted risks therefore come back for review
 * automatically instead of living on as undated notes. Lower severities are
 * printed for the weekly review. A failed or unreadable audit fails closed.
 *
 * Usage: npm run audit:gate [-- --input saved-audit.json]
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BLOCKING = new Set(["high", "critical"]);
export const MAX_EXPIRY_DAYS = 180;
const DAY_MS = 86_400_000;

/** Flatten `npm audit --json` into one record per (package, advisory). */
export function advisoriesFrom(audit) {
  const found = [];
  for (const [pkg, vuln] of Object.entries(audit?.vulnerabilities ?? {})) {
    for (const via of vuln.via ?? []) {
      if (typeof via !== "object" || !via) continue;
      const id =
        String(via.url ?? "")
          .split("/")
          .pop() || String(via.source);
      found.push({
        id,
        package: pkg,
        severity: via.severity,
        title: via.title,
        range: via.range,
      });
    }
  }
  return found;
}

export function evaluateAudit(audit, allowlist, today = new Date()) {
  const result = { blocking: [], accepted: [], invalid: [], stale: [], info: [] };
  const entries = allowlist?.entries ?? [];
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

  const valid = new Map();
  for (const entry of entries) {
    const expires = Date.parse(`${entry.expires}T00:00:00Z`);
    const problem =
      !entry.id || !entry.package
        ? "missing id/package"
        : !entry.reason || entry.reason.length < 20
          ? "missing reason"
          : Number.isNaN(expires)
            ? "invalid expires date"
            : expires < now
              ? `expired on ${entry.expires}`
              : expires - now > MAX_EXPIRY_DAYS * DAY_MS
                ? `expires more than ${MAX_EXPIRY_DAYS} days ahead`
                : null;
    if (problem) result.invalid.push({ ...entry, problem });
    else valid.set(`${entry.package}|${entry.id}`, entry);
  }

  const seen = new Set();
  for (const advisory of advisoriesFrom(audit)) {
    const key = `${advisory.package}|${advisory.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!BLOCKING.has(advisory.severity)) result.info.push(advisory);
    else if (valid.has(key))
      result.accepted.push({ ...advisory, expires: valid.get(key).expires });
    else result.blocking.push(advisory);
  }
  for (const [key, entry] of valid) if (!seen.has(key)) result.stale.push(entry);
  return result;
}

function runAudit() {
  const out = spawnSync("npm", ["audit", "--omit=dev", "--json"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  // npm exits 1 when advisories exist; only unparseable output is a failure.
  return JSON.parse(out.stdout);
}

function main() {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const inputIndex = process.argv.indexOf("--input");
  let audit;
  try {
    audit =
      inputIndex > -1
        ? JSON.parse(readFileSync(process.argv[inputIndex + 1], "utf8"))
        : runAudit();
    if (audit.error) throw new Error(audit.error.summary ?? "npm audit error");
  } catch (error) {
    console.error(
      `✗ Could not read npm audit results (failing closed): ${error.message}`,
    );
    process.exit(1);
  }
  const allowlist = JSON.parse(
    readFileSync(path.join(root, "audit-allowlist.json"), "utf8"),
  );
  const r = evaluateAudit(audit, allowlist);

  const line = (a) => `  ${a.severity.padEnd(8)} ${a.package} ${a.id} — ${a.title}`;
  if (r.accepted.length) {
    console.log("Accepted (reviewed, expiring):");
    for (const a of r.accepted) console.log(`${line(a)} [expires ${a.expires}]`);
  }
  if (r.info.length) {
    console.log("Lower severity (review weekly):");
    for (const a of r.info) console.log(line(a));
  }
  if (r.stale.length) {
    console.log("Allow-list entries no longer needed (remove them):");
    for (const e of r.stale) console.log(`  ${e.package} ${e.id}`);
  }
  if (r.invalid.length) {
    console.error("✗ Allow-list entries needing review:");
    for (const e of r.invalid) console.error(`  ${e.package} ${e.id}: ${e.problem}`);
  }
  if (r.blocking.length) {
    console.error("✗ Unreviewed high/critical production advisories:");
    for (const a of r.blocking) console.error(line(a));
  }
  const failed = r.blocking.length > 0 || r.invalid.length > 0;
  console.log(failed ? "\nAdvisory gate FAILED." : "\nAdvisory gate passed.");
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}
