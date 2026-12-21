#!/usr/bin/env node
/**
 * Baseline-vs-candidate parity tools.
 *
 *   build <dir>                         production build of a worktree into .next-parity
 *   serve <dir> <port> [--aloha-live]   next start on 127.0.0.1:<port> (stays in foreground)
 *   http     --baseline-url=… --candidate-url=… --label=… [--plant]
 *   behavior --baseline-url=… --candidate-url=… --label=… [--plant] [--aloha-live]
 *   perf     --baseline-url=… --candidate-url=… --label=… [--runs=10] [--plant] [--noise=<A/A perf.json>]
 *   emails   --baseline-dir=<e2e email capture> --candidate-dir=<…> --label=…
 *
 * Probe output goes to artifacts/parity/<label>/<probe>.json in this
 * worktree. Exit codes: 0 equal, 1 differences, 2 inconclusive.
 * `--plant` seeds one known difference on the candidate side; a run with it
 * must fail, proving the probe can see a mismatch.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildSide, startSide } from "./servers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (const arg of argv) {
    if (arg.startsWith("--")) {
      const [key, value = "true"] = arg.slice(2).split("=");
      flags[key] = value;
    } else positional.push(arg);
  }
  return { flags, positional };
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const { flags, positional } = parseFlags(rest);
  switch (command) {
    case "build": {
      const dir = path.resolve(positional[0] ?? ROOT);
      const seconds = await buildSide(dir, {
        logFile: path.join(dir, "artifacts", "parity-build.log"),
      });
      console.log(`built ${dir} in ${seconds.toFixed(1)} s`);
      return 0;
    }
    case "serve": {
      const dir = path.resolve(positional[0]);
      const port = Number(positional[1]);
      const side = await startSide(dir, port, {
        alohaLive: flags["aloha-live"] === "true",
      });
      console.log(`serving ${dir} at ${side.url}`);
      const stop = () => {
        side.child.kill("SIGTERM");
        process.exit(0);
      };
      process.on("SIGTERM", stop);
      process.on("SIGINT", stop);
      side.child.on("exit", (code) => {
        console.error(`server exited (${code})\n${side.log.join("").slice(-2000)}`);
        process.exit(1);
      });
      await new Promise(() => {});
      return 0;
    }
    case "http":
    case "behavior":
    case "perf":
    case "emails": {
      const inputs =
        command === "emails"
          ? ["baseline-dir", "candidate-dir"]
          : ["baseline-url", "candidate-url"];
      for (const required of [...inputs, "label"]) {
        if (!flags[required]) throw new Error(`--${required} is required`);
      }
      if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(flags.label))
        throw new Error("bad --label");
      const outDir = path.join(ROOT, "artifacts", "parity", flags.label);
      const probe = await import(`./${command}.mjs`);
      return probe.run({ ...flags, plant: flags.plant === "true", outDir });
    }
    default:
      console.error("usage: cli.mjs build|serve|http|behavior|perf … (see file header)");
      return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => process.exit(code ?? 0),
    (error) => {
      console.error(error);
      process.exit(2);
    },
  );
}
