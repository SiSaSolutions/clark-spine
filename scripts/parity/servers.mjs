/**
 * Build and serve one side (baseline or candidate worktree) of a parity
 * comparison with the controlled environment from env.mjs.
 *
 * Builds use the worktree's own `npm run build` (so each side keeps its own
 * build flags and gates) into `.next-parity`; servers bind to 127.0.0.1 with
 * the in-server egress guard, so any outbound request is refused and logged.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { PARITY_DIST, parityEnv } from "./env.mjs";

function run(cmd, args, { cwd, env, logFile }) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    const chunks = [];
    child.stdout.on("data", (d) => chunks.push(d));
    child.stderr.on("data", (d) => chunks.push(d));
    child.on("close", (code) => {
      const output = Buffer.concat(chunks).toString();
      if (logFile) {
        mkdirSync(path.dirname(logFile), { recursive: true });
        writeFileSync(logFile, output);
      }
      if (code === 0) resolve(output);
      else
        reject(
          new Error(`${cmd} ${args.join(" ")} exited ${code}\n${output.slice(-3000)}`),
        );
    });
  });
}

/** Production build of `dir` into `.next-parity`. Returns wall-clock seconds. */
export async function buildSide(dir, { logFile } = {}) {
  const started = Date.now();
  await run("npm", ["run", "build"], { cwd: dir, env: parityEnv(), logFile });
  return (Date.now() - started) / 1000;
}

export async function waitForServer(url, timeoutMs = 60_000) {
  const started = Date.now();
  for (;;) {
    try {
      const res = await fetch(`${url}/en`, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // not up yet
    }
    if (Date.now() - started > timeoutMs)
      throw new Error(`server at ${url} did not start`);
    await new Promise((r) => setTimeout(r, 300));
  }
}

/**
 * Start `next start` for `dir` on 127.0.0.1:`port`. Resolves once it answers.
 * Egress is logged to `<dir>/artifacts/parity/egress-<port>.jsonl`.
 */
export async function startSide(dir, port, { alohaLive = false } = {}) {
  if (!existsSync(path.join(dir, PARITY_DIST, "BUILD_ID"))) {
    throw new Error(
      `No parity build in ${dir}/${PARITY_DIST}. Run the build command first.`,
    );
  }
  const logDir = path.join(dir, "artifacts", "parity");
  mkdirSync(logDir, { recursive: true });
  const egressLog = path.join(logDir, `egress-${port}.jsonl`);
  writeFileSync(egressLog, "");
  // Live widgets load in the browser only; the server still gets the guard.
  const env = parityEnv({ egressLog, alohaLive });
  const child = spawn(
    process.execPath,
    [
      path.join(dir, "node_modules", "next", "dist", "bin", "next"),
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  const log = [];
  child.stdout.on("data", (d) => log.push(String(d)));
  child.stderr.on("data", (d) => log.push(String(d)));
  const url = `http://127.0.0.1:${port}`;
  await waitForServer(url);
  return {
    url,
    child,
    log,
    egress: () =>
      readFileSync(egressLog, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l)),
  };
}
