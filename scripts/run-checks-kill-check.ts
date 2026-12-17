/**
 * run-checks-kill-check (13 Dec 2026, Joe's request after arcade-play-desktop-check@2/2 hung 5,896 s under a 1,500 s limit):
 * proves scripts/run-checks-process.ts, the runner's way of running one check under its limit.
 *
 *   bun scripts/run-checks-kill-check.ts
 *
 * The hang it guards: a check that runs another program through spawnSync (arcade-play-desktop-check.ts does) leaves a
 * dev server and a detached Chromium behind when only the wrapper is killed; they hold the output pipes open and the
 * runner waited for them for ever. Here a wrapper starts a same-group sleeper and a detached one (own process group, as
 * Playwright launches Chromium), and the check proves the limit ends all of it, the result comes back soon after, a check
 * that exits but leaves a daemon holding its pipes is not held to the timeout, and a plain pass or fail is untouched.
 * The process scans read /proc; where there is none (not Linux) only the result's timing is asserted.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runLimited, tokenPids } from "./run-checks-process";

let failures = 0;
let total = 0;
function ok(cond: boolean, label: string, detail = "") {
  total++;
  if (!cond) {
    failures++;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ""}`);
  }
}

const hasProc = existsSync("/proc/self/environ");
const dir = mkdtempSync(join(tmpdir(), "run-checks-kill-"));
const marker = () => `${900 + Math.floor(Math.random() * 90000)}.${Math.floor(Math.random() * 1000)}`;
const alive = (needle: string) => {
  const r = spawnSync("pgrep", ["-f", `sleep ${needle}`], { encoding: "utf8" });
  return r.status === 0 && r.stdout.trim().length > 0;
};

// The fixtures are plain bun scripts in a temp directory (not *-check.ts files, so nothing else picks them up).
const inner = join(dir, "inner.ts");
writeFileSync(
  inner,
  `import { spawn } from "node:child_process";
const [same, detached] = process.argv.slice(2);
spawn("sleep", [same!], { stdio: "inherit" }).unref();
spawn("sleep", [detached!], { stdio: "inherit", detached: true }).unref();
console.log("inner up");
setInterval(() => {}, 1000);
`,
);
const wrapper = join(dir, "wrapper.ts");
writeFileSync(
  wrapper,
  `import { spawnSync } from "node:child_process";
console.log("wrapper up");
spawnSync("bun", [${JSON.stringify(inner)}, process.argv[2]!, process.argv[3]!], { stdio: "inherit" });
`,
);
const leaker = join(dir, "leaker.ts");
writeFileSync(
  leaker,
  `import { spawn } from "node:child_process";
spawn("sleep", [process.argv[2]!], { stdio: "inherit", detached: true }).unref();
console.log("leaker done");
`,
);
const failer = join(dir, "failer.ts");
writeFileSync(failer, `console.log("about to fail");\nprocess.exit(3);\n`);
const passer = join(dir, "passer.ts");
writeFileSync(passer, `console.log("fine");\n`);

try {
  // A. A hung wrapper that started a same-group sleeper and a detached one.
  {
    const a = marker();
    const b = marker();
    const r = await runLimited("bun", [wrapper, a, b], { timeoutMs: 2_500, graceMs: 800, exitGraceMs: 800 });
    ok(r.timedOut, "A: the limit fires");
    ok(r.ms < 9_000, "A: the result comes back soon after the limit", `${r.ms} ms`);
    ok(r.output.includes("wrapper up"), "A: the output so far is kept");
    ok(r.output.includes("killed after 2500ms"), "A: the output says it was killed");
    if (hasProc) {
      ok(tokenPids("none").length === 0, "A: scanning for an unknown token finds nothing");
      ok(!alive(a), "A: the same-group sleeper is dead");
      ok(!alive(b), "A: the detached sleeper is dead", "it kept the check's pipes open before this fix");
      ok(r.swept >= 1, "A: the detached process was found by its token", `${r.swept}`);
    }
  }
  // B. A check that passes but leaves a detached daemon holding its pipes: not held to the timeout, daemon ended.
  {
    const d = marker();
    const r = await runLimited("bun", [leaker, d], { timeoutMs: 30_000, graceMs: 800, exitGraceMs: 800 });
    ok(!r.timedOut && r.code === 0, "B: a passing check stays a pass", `code ${r.code}, timedOut ${r.timedOut}`);
    ok(r.ms < 10_000, "B: it is not held to the timeout by a daemon", `${r.ms} ms`);
    ok(r.output.includes("leaker done"), "B: its output is kept");
    if (hasProc) ok(!alive(d), "B: the daemon is dead");
  }
  // C. Plain passes and failures are unchanged.
  {
    const p = await runLimited("bun", [passer], { timeoutMs: 30_000 });
    ok(p.code === 0 && !p.timedOut && p.output.trim() === "fine", "C: a plain pass", JSON.stringify(p.output));
    const f = await runLimited("bun", [failer], { timeoutMs: 30_000 });
    ok(f.code === 3 && !f.timedOut && f.output.includes("about to fail"), "C: a failing exit code comes back", `${f.code}`);
    const n = await runLimited("definitely-not-a-program-xyz", [], { timeoutMs: 5_000 });
    ok(n.code !== 0 && !n.timedOut, "C: a program that cannot start fails at once", `${n.code}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(failures === 0 ? `PASS run-checks-kill-check (${total} checks)` : `FAIL run-checks-kill-check: ${failures} of ${total} failed`);
process.exit(failures === 0 ? 0 : 1);
