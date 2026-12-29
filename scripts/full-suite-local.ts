/**
 * Local full suite (DRAFT, 30 Nov 2026; for while GitHub Actions is locked). The helper behind
 * scripts/full-suite-local.sh: it is not a check and CI does not run it. docs/ci/full-suite-local.md has the steps.
 *
 * It runs what .github/workflows/full-suite.yml runs: every browser shard in that workflow's matrix, each as
 * `bun .github/ci/run-shard.ts <shard>` (so scripts/run-checks.ts's own timeouts, FAIL detection and depth), in a
 * clean worktree "slot" with the workflow's environment (CI=true, NODE_OPTIONS with the 8 GB heap and the dev-server
 * capture, the CI arcade baseline), N shards at a time. Then it applies the standing re-run rule, prints one table and
 * saves it.
 *
 * Why a slot per job and a network namespace per shard: in CI every shard has its own machine. Here several would share
 * one, and checks build into .output, write fixtures and, above all, listen on fixed ports (22 scripts hard-code one, a
 * few the same one). So each running shard gets its own worktree and its own network namespace (only a private loopback:
 * the checks proved on 12 Oct 2026 to need no network once the dependencies and the browser are installed). Without
 * namespaces (--isolate off) the shell script runs one shard at a time.
 *
 * Re-run rule (the standing rule): a check that times out before any assertion line was printed, or an
 * arcade-self-replay-check part that times out while other checks also timed out and no FAIL line was printed, gets
 * ONE re-run, alone (nothing else running), and the table says so. A timeout after a FAIL line, or a plain failure,
 * is never re-run.
 *
 * Small machines (1 Dec 2026, docs/ci/full-suite-local.md "Small machines"): the workflow's dev servers get an 8 GB
 * heap limit, which on a runner with 16 GB is harmless but on a 6 GB WSL lets vite dev grow past 5 GB before V8
 * collects, so the kernel kills it and every later game of the check fails with ERR_CONNECTION_REFUSED. Below 12 GB of
 * usable memory (the machine's, or its container's or cgroup's, whichever is less) the runner therefore (1) sizes the
 * dev servers' heap limit to the memory (half of it for one shard at a time, at least 2.5 GB), and (2) puts
 * scripts/full-suite-local/ first on PATH, whose `npx vite dev` is a guard (vite-guard.cjs) that caps the heap limit
 * even where a check sets its own, holds the check's port and restarts the server if it is stopped anyway, logging
 * each restart. A check that did not pass in a shard whose server was restarted gets one re-run alone, reported as
 * such. On a machine with the memory the suite was written for, none of this applies and nothing changes.
 *
 * Shorter and safer runs (24 Dec 2026, docs/checks/suite-speed-dec24.md):
 *  - each shard runs under scripts/full-suite-local/share.ts, so its checks share one warm app dev server and one bundled
 *    harness page instead of starting their own (JOULZ_SHARE_SERVERS=off: as before). A re-run and --checks never share.
 *  - a shard that passed on this same commit is not run again (scripts/full-suite-local/progress.ts); --fresh runs all.
 *  - the page shards (play-theme-*, play-nowrap-*, play-page-*: every check draws the one bundled page, mostly waiting) run last, --page-jobs
 *    at a time: without a Vite each they are small. Every other shard runs --jobs at a time, before them, as ever.
 *
 * Called by the shell script; not meant to be run by hand:
 *   bun scripts/full-suite-local.ts --sha <sha> --jobs <n> --slots <dir,dir…> --out <dir> [--pr <n>] [--chromium <path>]
 *        [--full] [--only <shard,…>] [--checks <entry,…>] [--isolate on|off] [--dry-run] [--probe]
 *        [--page-jobs <n>] [--fresh]
 *
 * --checks (7 Dec 2026, Joe): named check entries (`nav-check.ts`, `theme-check.tsx@57/80`…), run one at a time, each
 * alone in the first slot, through the same path the re-run rule uses (scripts/run-checks.ts with the entry, the same
 * timeout scale, lean guarded dev servers, the private network). The table is the same; the last line says SUBSET,
 * never FULL SUITE PASSED. No re-run follows: each has already run alone.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, createWriteStream } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cpus, totalmem, release } from "node:os";

import { forgetPassed, passedBefore, rememberPassed, type Passed } from "./full-suite-local/progress";

type Status = "pass" | "fail" | "timeout";
type CheckResult = { file: string; status: Status; ms: number; output?: string };
type Row = {
  shard: string;
  check: string;
  status: Status | "not run";
  ms: number;
  note: string;
};

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const opt = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};

// ------------------------------------------------------------------ network namespace
const UID = process.getuid?.() ?? 1000;
const GID = process.getgid?.() ?? 1000;

/**
 * Brings up the namespace's network: loopback, and one virtual cable (a veth pair, with no route anywhere) so Chromium
 * counts the machine as online. With loopback alone Chromium reports navigator.onLine = false and the app draws its
 * "No signal" screens, so e.g. the share welcome card never shows. With no default route an outside address fails at
 * once (as it does for a CI check that needs none) instead of hanging.
 */
const NET_UP =
  "ip link set lo up && { { ip link add veth0 type veth peer name veth1 && ip addr add 10.213.0.1/24 dev veth0 && ip addr add 10.213.0.2/24 dev veth1 && ip link set veth0 up && ip link set veth1 up; } || { ip link add dummy0 type dummy && ip addr add 10.213.0.1/24 dev dummy0 && ip link set dummy0 up; }; }";

/** The command line that runs `cmd` in a private network namespace as the current user. */
function isolated(cmd: string[]): string[] {
  if (UID === 0) return ["unshare", "-n", "--", "sh", "-c", `${NET_UP} && exec "$@"`, "sh", ...cmd];
  // An unprivileged user: a user namespace to be allowed to make the network one, then back to our own uid inside it
  // (PostgreSQL refuses to run as root, and the checks switch behaviour on getuid()).
  return [
    "unshare", "-rn", "--", "sh", "-c",
    `${NET_UP} && exec unshare -U --map-user=${UID} --map-group=${GID} -- "$@"`,
    "sh", ...cmd,
  ];
}

if (flag("probe")) {
  const bind = isolated(["bun", "-e", "require('net').createServer().listen(0,'127.0.0.1',function(){process.exit(this.address().port>0?0:1)})"]);
  const probe = spawnSync(bind[0]!, bind.slice(1), { encoding: "utf8", timeout: 30_000 });
  if (probe.status !== 0) {
    console.error((probe.stderr || probe.stdout || "").trim().split("\n").slice(-3).join("\n"));
    process.exit(1);
  }
  // Chromium must see the namespace as online, or the app shows its offline screens.
  const chrome = opt("chromium");
  if (chrome) {
    const c = isolated([chrome, "--headless", "--no-sandbox", "--disable-gpu", "--dump-dom", "data:text/html,<body><script>document.body.textContent='online='+navigator.onLine</script>"]);
    const r = spawnSync(c[0]!, c.slice(1), { encoding: "utf8", timeout: 60_000 });
    if (!/online=true/.test(r.stdout ?? "")) {
      console.error("Chromium reports no network inside the private network");
      process.exit(1);
    }
  }
  process.exit(0);
}

// ------------------------------------------------------------------ the plan
const sha = opt("sha") ?? "";
const pr = opt("pr") ?? "";
const slots = (opt("slots") ?? "").split(",").filter(Boolean);
const wantedJobs = Math.max(1, Number(opt("jobs") ?? "1") || 1);
const jobs = flag("dry-run") ? wantedJobs : Math.min(wantedJobs, slots.length || 1);
const wantedPageJobs = Math.max(jobs, Number(opt("page-jobs") ?? "1") || 1);
const fresh = flag("fresh");
const out = opt("out") ?? "";
const chromium = opt("chromium") ?? "";
const full = flag("full");
const dry = flag("dry-run");
const isolate = (opt("isolate") ?? "on") === "on";

// ------------------------------------------------------------------ memory: what this run may use
/** The memory limit of this process's own cgroup (v2 or v1) or of any ancestor, in MB; null when there is none. */
function cgroupLimitMb(): number | null {
  let own = "";
  try {
    own = readFileSync("/proc/self/cgroup", "utf8");
  } catch {
    return null;
  }
  const candidates: { root: string; file: string; path: string }[] = [];
  for (const line of own.split("\n")) {
    const [, controllers, path] = line.split(":");
    if (path === undefined) continue;
    if (controllers === "") candidates.push({ root: "/sys/fs/cgroup", file: "memory.max", path });
    else if (controllers!.split(",").includes("memory")) candidates.push({ root: "/sys/fs/cgroup/memory", file: "memory.limit_in_bytes", path });
  }
  let best: number | null = null;
  for (const c of candidates) {
    for (let dir = c.path; ; dir = dirname(dir)) {
      const f = join(c.root, dir, c.file);
      if (existsSync(f)) {
        const text = readFileSync(f, "utf8").trim();
        const bytes = Number(text);
        if (text !== "max" && Number.isFinite(bytes) && bytes > 0 && bytes < 2 ** 50) best = Math.min(best ?? Infinity, Math.floor(bytes / 1048576));
      }
      if (dir === "/" || dir === ".") break;
    }
  }
  return best;
}
const totalMb = Math.round(totalmem() / 1048576);
const cgroupMb = cgroupLimitMb();
/** Memory this run can really use: the machine's, or its container's / cgroup's if that is less. */
const availableMb = Math.min(totalMb, cgroupMb ?? Infinity);
/** Below this much usable memory the dev servers are sized to the machine and guarded (see the header). */
const SMALL_MACHINE_MB = 12 * 1024;
const guardOpt = process.env["JOULZ_VITE_GUARD"] ?? "auto"; // auto | on | off
const small = availableMb < SMALL_MACHINE_MB;
const guardOn = guardOpt === "on" || (guardOpt === "auto" && small);
/**
 * The heap limit of every dev server (MB). The workflow's 8 GB where there is the memory it was written for. On a small
 * machine half of the memory a shard may use (a Chromium, the check's own process and the shard's other tools need the
 * rest), never under 2.5 GB, never over 8 GB, in steps of 256 MB. JOULZ_DEV_HEAP_MB sets it by hand.
 */
function devHeapMb(jobsNow: number): number {
  const set = Number(process.env["JOULZ_DEV_HEAP_MB"]);
  if (Number.isFinite(set) && set >= 1024) return Math.floor(set);
  if (!small) return 8192;
  const share = availableMb / Math.max(1, jobsNow) / 2;
  return Math.min(8192, Math.max(2560, Math.floor(share / 256) * 256));
}
const SHIM_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "full-suite-local");
/**
 * Changed with Joe's approval, 1 Dec 2026 (option B): the factor on run-checks' default per-check limit (300 s). 2 on a
 * machine with under 12 GB usable (a slow laptop took 258 s for a check that takes 128 s on a quick machine); 1, as CI,
 * elsewhere. JOULZ_TIMEOUT_SCALE sets it by hand. Checks with their own limit keep it.
 */
const timeoutScale = (() => {
  const set = Number(process.env["JOULZ_TIMEOUT_SCALE"]);
  if (Number.isFinite(set) && set > 0) return set;
  return small ? 2 : 1;
})();

const only = (opt("only") ?? "").split(",").filter(Boolean);
const checks = (opt("checks") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
if (checks.length && only.length) {
  console.error("--checks and --only can't be used together");
  process.exit(2);
}
if (!sha || slots.length === 0 || !out) {
  console.error("usage: see the header of scripts/full-suite-local.ts (the shell script calls it)");
  process.exit(2);
}

const first = slots[0]!;
process.chdir(first);
const { shardPlan } = await import(join(first, ".github/ci/plan.ts"));
const { SHARDS, isBrowserShard } = await import(join(first, ".github/ci/shards.ts"));

// The shards full-suite.yml would run: its matrix, exactly. Cross-checked against the browser keys of shards.ts.
const workflow = readFileSync(join(first, ".github/workflows/full-suite.yml"), "utf8");
const matrixLine = workflow.match(/^\s*shard:\s*\[([^\]]+)\]/m);
const warnings: string[] = [];
const browserKeys: string[] = Object.keys(SHARDS).filter((k: string) => isBrowserShard(k));
let shards: string[] = matrixLine ? matrixLine[1]!.split(",").map((s) => s.trim()).filter(Boolean) : browserKeys;
if (!matrixLine) warnings.push("could not read the shard matrix in .github/workflows/full-suite.yml; using the browser shards of shards.ts");
const notInMatrix = browserKeys.filter((k) => !shards.includes(k));
const notInShards = shards.filter((k) => !(k in SHARDS));
if (notInMatrix.length) warnings.push(`browser shards in shards.ts but not in the workflow matrix (not run, as in CI): ${notInMatrix.join(", ")}`);
if (notInShards.length) {
  warnings.push(`in the workflow matrix but not in shards.ts (skipped): ${notInShards.join(", ")}`);
  shards = shards.filter((k) => k in SHARDS);
}
if (only.length) {
  const unknown = only.filter((s) => !shards.includes(s));
  if (unknown.length) {
    console.error(`--only names shards that are not in the full suite: ${unknown.join(", ")}\nThe shards are: ${shards.join(" ")}`);
    process.exit(2);
  }
  shards = shards.filter((s) => only.includes(s));
}

type Planned = { shard: string; entries: string[]; notYet: string[] };
const planned: Planned[] = shards.map((shard) => {
  const p = shardPlan(shard) as { files: string[]; notYet: string[] };
  return { shard, entries: p.files, notYet: p.notYet };
});
const toRun = planned.filter((p) => p.entries.length > 0);
const empty = planned.filter((p) => p.entries.length === 0).map((p) => p.shard);
if (empty.length) warnings.push(`shards with nothing to run in this commit: ${empty.join(", ")}`);
const depthName = full ? ("full" as const) : ("quick" as const);
/** Shards that already passed on this very commit (progress.ts), left out of this run. */
const carried = new Map<string, Passed>();
if (!fresh && checks.length === 0)
  for (const p of toRun) {
    const before = passedBefore(out, { sha, shard: p.shard, depth: depthName, entries: p.entries });
    if (before) carried.set(p.shard, before);
  }
const share = (process.env["JOULZ_SHARE_SERVERS"] ?? "on") !== "off";
/** Page shards: every check in them draws the bundled page (this commit's own list) and stays small, so several run at a time. */
const bundle = existsSync(join(first, "scripts/harness-bundle.ts")) ? ((await import(join(first, "scripts/harness-bundle.ts"))) as { SHARED_HARNESS: readonly string[]; HUNGRY_HARNESS: readonly string[] }) : null;
const isPageShard = (p: Planned) =>
  !!bundle && p.entries.every((e) => bundle.SHARED_HARNESS.includes(e.split("@")[0]!) && !bundle.HUNGRY_HARNESS.includes(e.split("@")[0]!));
const pageJobs = share && bundle ? (dry ? wantedPageJobs : Math.min(wantedPageJobs, slots.length || 1)) : jobs;
// Heaviest first (most checks), so the long ones don't start last.
const waiting = toRun.filter((p) => !carried.has(p.shard)).sort((a, b) => b.entries.length - a.entries.length);
const queue = waiting.filter((p) => !isPageShard(p));
const pageQueue = waiting.filter(isPageShard);
const pageQueueLength = pageQueue.length;
const totalChecks = toRun.reduce((n, p) => n + p.entries.length, 0);
// --checks: each entry with the shard that holds it in the full suite (for the table), refused if it names no check.
type Picked = { shard: string; entry: string };
const picked: Picked[] = [];
{
  const bad: string[] = [];
  for (const entry of checks) {
    const m = entry.match(/^([^@]+?)(?:@(\d+)\/(\d+))?$/);
    const file = m?.[1] ?? "";
    const k = m?.[2] ? Number(m[2]) : 0;
    const n = m?.[3] ? Number(m[3]) : 0;
    if (!m || !/-check\.tsx?$/.test(file) || !existsSync(join(first, "scripts", file)) || (m[2] !== undefined && (k < 1 || n < 1 || k > n))) {
      bad.push(entry);
      continue;
    }
    const home = planned.find((p) => p.entries.includes(entry)) ?? planned.find((p) => p.entries.some((e) => e.split("@")[0] === file));
    picked.push({ shard: home?.shard ?? "checks", entry });
  }
  if (bad.length) {
    console.error(`--checks names entries that are not checks in this commit (a file in scripts/ ending -check.ts or -check.tsx, then @k/n for a part): ${bad.join(", ")}`);
    process.exit(2);
  }
}
const partial = only.length > 0 || picked.length > 0;
const subsetLabel = picked.length ? `checks ${picked.map((c) => c.entry).join(", ")}` : only.join(", ");

const label = pr ? `PR #${pr}, ${sha.slice(0, 10)}` : sha.slice(0, 10);
const depth = full ? "full depth (CHECKS_FULL=1)" : "quick depth";

function header(): string[] {
  return [
    `Full suite, local run — ${label}`,
    `Commit:   ${sha}`,
    `Depth:    ${depth}`,
    picked.length
      ? `Checks:   ${picked.length} named check entr${picked.length === 1 ? "y" : "ies"} (--checks), one at a time, each alone${isolate ? (dry ? ", in a private network if this machine allows it" : ", in its own network namespace") : ""}`
      : `Shards:   ${toRun.length} (${totalChecks} check entries), ${jobs} at a time${isolate ? (dry ? ", each in a private network if this machine allows it" : ", each in its own network namespace") : ""}${partial ? "; ONLY " + only.join(", ") : ""}`,
    `Machine:  ${cpus().length} cores, ${Math.round(totalMb / 1024)} GB RAM${cgroupMb !== null && cgroupMb < totalMb ? `, limited to ${(cgroupMb / 1024).toFixed(1)} GB by its container` : ""}, kernel ${release()}`,
    ...(timeoutScale !== 1 ? [`Timeouts: every check's default limit x${timeoutScale} (300 s -> ${300 * timeoutScale} s; JOULZ_TIMEOUT_SCALE=${timeoutScale}, ${small ? "this machine has under 12 GB" : "set by hand"}); checks with their own limit keep it`] : []),
    `Servers:  dev-server heap limit ${devHeapMb(jobs)} MB${guardOn ? `, guarded (scripts/full-suite-local/: lean dev servers without TanStack Start's import-protection cache, a server that stops is restarted and logged; ${small ? "this machine has under 12 GB" : "forced on"})` : small ? ", NOT guarded (JOULZ_VITE_GUARD=off)" : " (as the workflow; this machine has the memory it was written for)"}`,
    ...(picked.length ? [] : [`Sharing:  ${share ? "each shard's checks share one app dev server and one bundled harness page (JOULZ_SHARE_SERVERS=off: each its own)" : "off, every check starts its own servers (JOULZ_SHARE_SERVERS=off)"}${pageQueueLength && pageJobs > jobs ? `; the ${pageQueueLength} page shards run last, ${pageJobs} at a time` : ""}`]),
    ...(carried.size ? [`Carried:  ${carried.size} shard(s) already passed on this commit and are not run again (--fresh runs everything): ${[...carried.keys()].join(", ")}`] : []),
    ...warnings.map((w) => `Note:     ${w}`),
  ];
}

if (dry && picked.length) {
  console.log(header().join("\n"));
  console.log("\nDry run: nothing is installed or run. The checks, in the order they would run, each alone:\n");
  for (const c of picked) console.log(`  ${c.entry.padEnd(44)} (${c.shard === "checks" ? "in no full-suite shard" : `full suite: ${c.shard}`})`);
  console.log(`\nThen: the table and a SUBSET line (never FULL SUITE PASSED); no re-run follows, each has already run alone.`);
  process.exit(0);
}
if (dry) {
  console.log(header().join("\n"));
  console.log("\nDry run: nothing is installed or run. The shards, in the order they would start:\n");
  for (const p of [...queue, ...pageQueue]) {
    console.log(`  ${p.shard.padEnd(14)} ${String(p.entries.length).padStart(2)} check${p.entries.length === 1 ? " " : "s"}  ${p.entries.join(" ")}`);
    if (p.notYet.length) console.log(`  ${"".padEnd(14)} (not in this commit, skipped: ${p.notYet.join(" ")})`);
  }
  console.log(`\nThen: any check that timed out before an assertion ran gets one re-run alone; the table and the final line follow.`);
  process.exit(0);
}

// ------------------------------------------------------------------ running a shard
mkdirSync(join(out, "logs"), { recursive: true });
const git = (cwd: string, ...args: string[]) => spawnSync("git", args, { cwd, encoding: "utf8" });

/** A slot as a CI runner starts: the commit as checked out, only node_modules kept, the CI arcade baseline in place. */
function prepareSlot(slot: string) {
  git(slot, "reset", "--hard", "-q");
  git(slot, "clean", "-fdxq", "-e", "node_modules");
  const ci = join(slot, ".github/ci/arcade-play-baseline.json");
  const dest = join(slot, "scripts/fixtures/arcade-play-baseline.json");
  if (existsSync(ci)) cpSync(ci, dest);
  else writeFileSync(dest, "{}\n");
}

function envFor(slot: string): NodeJS.ProcessEnv {
  const dev = join(slot, "ci-results/dev-server");
  mkdirSync(dev, { recursive: true });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CI: "true", // as on a runner: checks that need PostgreSQL fail instead of skipping
    DUELZ_DEV_SERVER_LOG_DIR: dev,
    // The workflow's NODE_OPTIONS: the dev-server capture and an 8 GB heap for every check's vite dev server (less on a
    // machine without the memory for that: devHeapMb).
    NODE_OPTIONS: `--require ${join(slot, ".github/ci/dev-server-log.cjs")} --report-on-fatalerror --report-directory=${dev} --max-old-space-size=${devHeapMb(jobs)}`,
  };
  env["JOULZ_GUARD"] = guardOn ? "on" : "off";
  if (timeoutScale !== 1) env["JOULZ_TIMEOUT_SCALE"] = String(timeoutScale);
  if (guardOn) {
    // `npx vite dev` becomes the guard (scripts/full-suite-local/npx); every other npx call is the real one.
    env["PATH"] = `${SHIM_DIR}:${process.env["PATH"] ?? ""}`;
    env["JOULZ_VITE_HEAP_MB"] = String(devHeapMb(jobs));
  }
  if (chromium) env["PLAYWRIGHT_CHROMIUM"] = chromium;
  if (full) env["CHECKS_FULL"] = "1";
  else delete env["CHECKS_FULL"];
  delete env["GITHUB_STEP_SUMMARY"];
  return env;
}

// Every shard's process group, so a Ctrl-C or kill stops the dev servers and browsers too and no half-run table is saved.
const children = new Set<number>();
let aborting = false;
function killLeftovers() {
  for (const pid of children) {
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      /* already gone */
    }
  }
  // Dev servers and browsers started by the checks live in their own groups; their command lines name the worktree.
  for (const slot of slots) spawnSync("pkill", ["-f", `${slot}/`], { stdio: "ignore" });
}
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
  process.on(sig, () => {
    aborting = true;
    console.error(`\n[full-suite-local] ${sig}: stopping every shard; no result is saved.`);
    killLeftovers();
    process.exit(130);
  });

function run(slot: string, cmd: string[], logFile: string, label: string): Promise<number> {
  const line = isolate ? isolated(cmd) : cmd;
  return new Promise((resolve) => {
    const log = createWriteStream(logFile, { flags: "a" });
    log.write(`$ ${cmd.join(" ")}   (${label}, ${new Date().toISOString()})\n`);
    const child = spawn(line[0]!, line.slice(1), { cwd: slot, env: envFor(slot), stdio: ["ignore", "pipe", "pipe"], detached: true });
    if (child.pid) children.add(child.pid);
    child.stdout.on("data", (d) => log.write(d));
    child.stderr.on("data", (d) => log.write(d));
    child.on("error", (e) => {
      log.write(`\n[full-suite-local] could not start: ${e.message}\n`);
    });
    child.on("close", (code) => {
      if (child.pid) children.delete(child.pid);
      // A shard's own leftovers (a dev server a check did not stop) must not outlive it or hold its ports.
      spawnSync("pkill", ["-f", `${slot}/node_modules/`], { stdio: "ignore" });
      log.end();
      resolve(code ?? 1);
    });
  });
}

function readResults(slot: string, name: string): CheckResult[] {
  const f = join(slot, "ci-results", `${name}.json`);
  if (!existsSync(f)) return [];
  try {
    return JSON.parse(readFileSync(f, "utf8")).results as CheckResult[];
  } catch {
    return [];
  }
}

function keepArtifacts(slot: string, name: string) {
  const dest = join(out, "logs", name);
  rmSync(dest, { recursive: true, force: true });
  if (existsSync(join(slot, "ci-results"))) cpSync(join(slot, "ci-results"), dest, { recursive: true });
}

const clock = () => new Date().toLocaleTimeString("en-GB");
const mins = (ms: number) => (ms >= 60_000 ? `${Math.floor(ms / 60_000)} min ${String(Math.round((ms % 60_000) / 1000)).padStart(2, "0")} s` : `${(ms / 1000).toFixed(1)} s`);
const started = Date.now();

const rows: Row[] = [];
const serverRestarts = new Map<string, string[]>(); // shard → the guard's "DEV SERVER STOPPED" lines (one per restart)
/** The dev-server stops the guard recorded in this slot's ci-results since the shard began. */
function serverStops(slot: string): string[] {
  const f = join(slot, "ci-results/dev-server/guard.log");
  if (!existsSync(f)) return [];
  return readFileSync(f, "utf8").split("\n").filter((l) => l.includes("DEV SERVER STOPPED"));
}
const shardWall: { shard: string; ms: number; slot: number }[] = [];
const firstResults = new Map<string, CheckResult[]>(); // shard → results of the first run (kept for the re-run rule)
const reran = new Map<string, { first: Status; second: CheckResult; reason: string }>(); // "shard|entry"
const pretendStop = opt("pretend-server-stop"); // test only, see the re-run rule below
const pretend = opt("pretend-timeout"); // test only
let finishedShards = 0;

console.log(header().join("\n") + "\n");
console.log(`Starting at ${clock()}. Logs: ${join(out, "logs")}\n`);

/** Keeps a shard whose every planned check has now passed, so a later run of this commit can leave it out. */
function remember(p: Planned, ms: number) {
  const results = firstResults.get(p.shard) ?? [];
  const checks = p.entries.map((entry) => {
    const again = reran.get(`${p.shard}|${entry}`);
    const r = results.find((x) => x.file === entry);
    const passed = again ? again.second.status === "pass" : r?.status === "pass";
    return passed ? { check: entry, ms: (r?.ms ?? 0) + (again?.second.ms ?? 0), note: again ? `${again.first} first, re-run alone: pass` : "" } : null;
  });
  if (aborting || checks.some((c) => c === null)) return;
  rememberPassed(out, { version: 1, sha, shard: p.shard, depth: depthName, finished: new Date().toISOString(), ms, checks: checks.map((c) => c!) });
}

async function worker(slotIndex: number, queue: Planned[]) {
  const slot = slots[slotIndex]!;
  for (;;) {
    const next = queue.shift();
    if (!next) return;
    prepareSlot(slot);
    forgetPassed(out, next.shard, depthName);
    const t0 = Date.now();
    console.log(`[${clock()}] slot ${slotIndex + 1}: ${next.shard} starts (${next.entries.length} check${next.entries.length === 1 ? "" : "s"})`);
    // Built (or found built) before the shard's first check: ~2 GB for ~15 s, too much beside a dev server of the app.
    if (share && bundle && next.entries.some((e) => bundle.SHARED_HARNESS.includes(e.split("@")[0]!)))
      await run(slot, ["bun", "scripts/harness-bundle.ts", "--prepare"], join(out, "logs", "harness-bundle.log"), "the bundled page");
    const shard = ["bun", ".github/ci/run-shard.ts", next.shard];
    const code = await run(slot, share ? ["bun", join(SHIM_DIR, "share.ts"), ...shard] : shard, join(out, "logs", `${next.shard}.log`), next.shard);
    const ms = Date.now() - t0;
    const results = readResults(slot, next.shard);
    keepArtifacts(slot, next.shard);
    firstResults.set(next.shard, results);
    const stops = serverStops(slot);
    if (stops.length) {
      serverRestarts.set(next.shard, stops);
      console.log(`[${clock()}] slot ${slotIndex + 1}: ${next.shard}: a dev server was stopped (memory?) and restarted ${stops.length} time(s); the guard held the check's connections meanwhile (${join(out, "logs", next.shard, "dev-server", "guard.log")})`);
    }
    shardWall.push({ shard: next.shard, ms, slot: slotIndex + 1 });
    finishedShards++;
    const bad = next.entries.filter((e) => results.find((r) => r.file === e)?.status !== "pass").length;
    console.log(`[${clock()}] slot ${slotIndex + 1}: ${next.shard} finished in ${mins(ms)}, ${bad === 0 && code === 0 ? "all passed" : `${bad || "?"} not passed`} (${finishedShards}/${waiting.length} shards done${carried.size ? `, ${carried.size} carried over` : ""})`);
    if (bad === 0 && code === 0 && !pretendStop && !pretend) remember(next, ms);
  }
}

// --checks: one entry at a time in the first slot, exactly as the re-run rule runs one (and nothing else at the time).
const pickedResults = new Map<string, { result: CheckResult; stops: number }>();
if (picked.length) {
  const slot = slots[0]!;
  let n = 0;
  for (const c of picked) {
    n++;
    prepareSlot(slot);
    const name = `check-${n}`;
    const t0 = Date.now();
    console.log(`[${clock()}] ${n}/${picked.length}: ${c.entry} starts, alone`);
    await run(slot, ["bun", "scripts/run-checks.ts", `--json=ci-results/${name}.json`, c.entry], join(out, "logs", `${name}.log`), c.entry);
    const result = readResults(slot, name).find((r) => r.file === c.entry) ?? { file: c.entry, status: "fail" as Status, ms: Date.now() - t0 };
    keepArtifacts(slot, name);
    const stops = serverStops(slot).length;
    if (stops) serverRestarts.set(`${c.entry} (${name})`, serverStops(slot));
    pickedResults.set(c.entry, { result, stops });
    shardWall.push({ shard: c.entry, ms: Date.now() - t0, slot: 1 });
    console.log(`[${clock()}] ${c.entry}: ${result.status} in ${mins(result.ms)}`);
  }
} else {
  await Promise.all(Array.from({ length: jobs }, (_, i) => worker(i, queue)));
  // The bundled page of each worktree, one after another: a build needs ~2 GB for ~15 s, the shards after it far less.
  if (pageQueue.length && pageJobs > 1)
    for (const slot of slots.slice(0, pageJobs)) {
      prepareSlot(slot);
      await run(slot, ["bun", "scripts/harness-bundle.ts", "--prepare"], join(out, "logs", "harness-bundle.log"), "the page shards' bundled page");
    }
  await Promise.all(Array.from({ length: pageJobs }, (_, i) => worker(i, pageQueue)));
}

// ------------------------------------------------------------------ the standing re-run rule
const hasFailLine = (output = "") => /^FAIL(?:\s|:)|^[1-9]\d* CHECK\(S\) FAILED|^[1-9]\d* failures;|^[1-9]\d* failed\s*$/m.test(output);
const hasAssertionLine = (output = "") => /^\s*(?:PASS|FAIL|ok|✓|✔|✅|❌)\b/m.test(output);

// Test only (docs/ci/full-suite-local.md does not mention it): pretend that one check timed out with no output, to
// exercise the re-run path without waiting five minutes for a real timeout.
// --pretend-server-stop <check entry> (test only too): the same for the small-machine rule: that check "did not pass" in a
// shard whose dev server "was stopped and restarted", so the guard's re-run path runs without a real crash.
if (pretendStop)
  for (const [shard, results] of firstResults) {
    const r = results.find((x) => x.file === pretendStop);
    if (r) {
      r.status = "fail";
      r.output = "";
      serverRestarts.set(shard, [...(serverRestarts.get(shard) ?? []), "(pretended) DEV SERVER STOPPED"]);
    }
  }
if (pretend)
  for (const results of firstResults.values()) {
    const r = results.find((x) => x.file === pretend);
    if (r) {
      r.status = "timeout";
      r.output = "";
    }
  }

type Retry = { shard: string; entry: string; reason: string; first: Status };
const timeouts: { shard: string; r: CheckResult }[] = [];
for (const [shard, results] of firstResults) for (const r of results) if (r.status === "timeout") timeouts.push({ shard, r });
const retries: Retry[] = [];
for (const { shard, r } of timeouts) {
  if (hasFailLine(r.output)) continue;
  if (!hasAssertionLine(r.output)) retries.push({ shard, entry: r.file, first: "timeout", reason: "timed out before any assertion ran" });
  else if (r.file.startsWith("arcade-self-replay-check.ts") && timeouts.length >= 2)
    retries.push({ shard, entry: r.file, first: "timeout", reason: `arcade-self-replay-check part timed out with ${timeouts.length - 1} other timeout(s) and no failing assertion` });
}
// Added 1 Dec 2026 (small machines): a check that did not pass in a shard whose dev server had to be restarted (the guard's
// log) lost a server mid-check, not an assertion, so it gets the same one re-run, alone. A server that is restarted
// leaves a line in the table either way; a check that fails again on the re-run stays failed.
for (const [shard, results] of firstResults) {
  const stops = serverRestarts.get(shard);
  if (!stops?.length) continue;
  for (const r of results) {
    if (r.status === "pass" || retries.some((x) => x.shard === shard && x.entry === r.file)) continue;
    retries.push({ shard, entry: r.file, first: r.status, reason: `the dev server was stopped and restarted ${stops.length} time(s) during the shard` });
  }
}

if (retries.length) {
  console.log(`\n[${clock()}] Re-run rule: ${retries.length} check(s) get one re-run, alone: ${retries.map((r) => r.entry).join(", ")}`);
  const slot = slots[0]!;
  let n = 0;
  for (const rt of retries) {
    n++;
    prepareSlot(slot);
    const name = `rerun-${n}`;
    const t0 = Date.now();
    console.log(`[${clock()}] re-running ${rt.entry} (${rt.shard})`);
    await run(slot, ["bun", "scripts/run-checks.ts", `--json=ci-results/${name}.json`, rt.entry], join(out, "logs", `${rt.shard}.rerun-${n}.log`), `re-run of ${rt.entry}`);
    const second = readResults(slot, name).find((r) => r.file === rt.entry) ?? { file: rt.entry, status: "fail" as Status, ms: Date.now() - t0 };
    keepArtifacts(slot, name);
    reran.set(`${rt.shard}|${rt.entry}`, { first: rt.first, second, reason: rt.reason });
    console.log(`[${clock()}] ${rt.entry}: re-run ${second.status} in ${mins(second.ms)}`);
    const home = toRun.find((p) => p.shard === rt.shard);
    if (home && !pretendStop && !pretend) remember(home, shardWall.find((x) => x.shard === rt.shard)?.ms ?? 0);
  }
}

// ------------------------------------------------------------------ the table
for (const c of picked) {
  const got = pickedResults.get(c.entry);
  if (!got) rows.push({ shard: c.shard, check: c.entry, status: "not run", ms: 0, note: "the run stopped before this check" });
  else rows.push({ shard: c.shard, check: c.entry, status: got.result.status, ms: got.result.ms, note: got.stops ? `run alone; its dev server was stopped and restarted ${got.stops} time(s)` : "run alone" });
}
for (const p of picked.length ? [] : toRun) {
  const before = carried.get(p.shard);
  if (before) {
    for (const c of before.checks) rows.push({ shard: p.shard, check: c.check, status: "pass", ms: c.ms, note: `passed on this commit in an earlier run, ${before.finished.slice(0, 16).replace("T", " ")} UTC${c.note ? `; ${c.note}` : ""}` });
    continue;
  }
  const results = firstResults.get(p.shard) ?? [];
  for (const entry of p.entries) {
    const r = results.find((x) => x.file === entry);
    const again = reran.get(`${p.shard}|${entry}`);
    if (again) {
      rows.push({
        shard: p.shard,
        check: entry,
        status: again.second.status,
        ms: (r?.ms ?? 0) + again.second.ms,
        note: `${again.first === "timeout" ? "timed out" : again.first === "fail" ? "failed" : String(again.first)} first (${mins(r?.ms ?? 0)}), re-run alone: ${again.second.status} in ${mins(again.second.ms)} — ${again.reason}`,
      });
    } else if (!r) rows.push({ shard: p.shard, check: entry, status: "not run", ms: 0, note: "the shard stopped before this check" });
    else rows.push({ shard: p.shard, check: entry, status: r.status, ms: r.ms, note: "" });
  }
}

const failed = rows.filter((r) => r.status !== "pass");
const wallMs = Date.now() - started;
const lines: string[] = [...header(), ""];
const w = (n: number, s: string) => (s.length > n ? s : s.padEnd(n));
const cw = Math.max(5, ...rows.map((r) => r.check.length));
lines.push(`${w(14, "SHARD")} ${w(cw, "CHECK")} ${w(8, "RESULT")} TIME`);
for (const r of rows)
  lines.push(`${w(14, r.shard)} ${w(cw, r.check)} ${w(8, r.status)} ${r.status === "not run" ? "—" : mins(r.ms)}${r.note ? `   [${r.note}]` : ""}`);
lines.push("", picked.length ? "Checks (wall time, each alone):" : "Shards (wall time, slot):");
for (const s of [...shardWall].sort((a, b) => b.ms - a.ms)) lines.push(`  ${w(14, s.shard)} ${mins(s.ms)}  (slot ${s.slot})`);
const sumMs = shardWall.reduce((n, s) => n + s.ms, 0);
lines.push("", `Total: ${mins(wallMs)} wall, ${mins(sumMs)} of shard time, ${jobs} at a time${pageQueueLength && pageJobs > jobs ? ` (page shards ${pageJobs})` : ""}.`);
if (carried.size) lines.push(`Carried over: ${carried.size} shard(s) passed on this same commit in an earlier run and were not run again: ${[...carried.keys()].join(", ")}.`);
for (const [shard, stops] of serverRestarts)
  lines.push(`Dev server: restarted ${stops.length} time(s) in ${shard} after it stopped (the guard's log: ${join(out, "logs", shard, "dev-server", "guard.log")}).`);
if (reran.size)
  lines.push(`Re-run rule applied to ${reran.size} check(s): ${[...reran.keys()].map((k) => k.split("|")[1]).join(", ")} (see the notes above; each was re-run once, alone).`);
lines.push(`Logs: ${join(out, "logs")}`, "");
const final = partial
  ? failed.length
    ? `SUBSET FAILED (only ${subsetLabel}; not a full-suite result): ${failed.map((r) => `${r.check} [${r.shard}] ${r.status}`).join(", ")}`
    : `SUBSET PASSED at ${sha} (only ${subsetLabel}; this is NOT a full-suite result)`
  : failed.length
    ? `FAILED: ${failed.map((r) => `${r.check} [${r.shard}] ${r.status}`).join(", ")}`
    : `FULL SUITE PASSED at ${sha}`;
lines.push(final);

killLeftovers();
if (aborting) process.exit(130);
const text = lines.join("\n");
console.log("\n" + text);
writeFileSync(join(out, "..", `${sha}.txt`), text + "\n");
console.log(`\nSaved to ${join(out, "..", `${sha}.txt`)}`);
process.exit(failed.length ? 1 : 0);
