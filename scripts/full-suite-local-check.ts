/**
 * full-suite-local-check (24 Dec 2026): the local full suite's sharing and its memory of what already passed
 * (scripts/full-suite-local.ts, scripts/full-suite-local/share.ts, share-forward.cjs, progress.ts, scripts/harness-bundle.ts;
 * docs/checks/suite-speed-dec24.md). No browser and no real Vite: stand-ins show what the runner does around the checks.
 *
 *  1. sharing the app: two checks, one after the other, each start `npx vite dev --port N …` on a port of their own and
 *     reach ONE server; killing "their server" as checks do frees their port and leaves the shared one up; the page still
 *     sees the address the check used;
 *  2. a check that brings environment of its own, or other arguments, gets a server of its own with exactly those, and
 *     never beside an idle shared one (idle also when the last check's process is gone but not yet cleared away);
 *  3. the shard's exit code comes through, and nothing is left running after it;
 *     On a small machine `bunx vite build` runs with less memory and nothing else changed; any other bunx call is untouched;
 *  4. the bundled harness goes only to the checks on its list, each build id on an origin of its own, and files that are
 *     not there (or lie outside) are 404;
 *  5. a shard that passed is remembered for exactly its commit, depth and check list; a half-written record is ignored;
 *  6. the runner end to end on a stand-in repository: killed in its second shard, the next run of the same commit skips
 *     the first and runs the rest; a failed shard is run again; --fresh runs everything; another commit starts from nothing.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { forgetPassed, passedBefore, rememberPassed, type Passed } from "./full-suite-local/progress";
import { SHARED_HARNESS, serveHarness } from "./harness-bundle";

let failures = 0;
function check(ok: boolean, label: string) {
  console.log(`${ok ? "PASS" : "FAIL"}: ${label}`);
  if (!ok) failures++;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: () => Promise<T | false> | T | false, ms = 20_000): Promise<T | false> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) {
    const got = await what();
    if (got !== false) return got;
  }
  return false;
}
const alive = (pid: number) => {
  try {
    return !/^State:\s+Z/m.test(readFileSync(`/proc/${pid}/status`, "utf8"));
  } catch {
    return false;
  }
};
const dir = mkdtempSync(join(tmpdir(), "full-suite-local-"));
const RUNNER = resolve("scripts/full-suite-local.ts");
const SHARE = resolve("scripts/full-suite-local/share.ts");

try {
  // ------------------------------------------------------------------ 1–3: the app
  const project = join(dir, "project");
  mkdirSync(join(project, "node_modules/.bin"), { recursive: true });
  // The stand-in vite: answers with its pid, the Host it was asked by, its arguments and what the check's environment said.
  writeFileSync(
    join(project, "node_modules/.bin/vite"),
    `const a = process.argv; const port = Number(a[a.indexOf("--port") + 1]);
require("node:http").createServer((q, r) => { r.setHeader("connection", "close"); r.end(JSON.stringify({ pid: process.pid, host: q.headers.host, args: a.slice(2), own: process.env.SUPABASE_URL || "" })); }).listen(port, "127.0.0.1");`,
  );
  // The stand-in shard: "checks" that start, use and kill their servers as the real ones do.
  writeFileSync(
    join(project, "shard.ts"),
    `import { spawn } from "node:child_process"; import { readFileSync, writeFileSync } from "node:fs"; import { createServer } from "node:net";
const free = () => new Promise<number>((d) => { const s = createServer(); s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => d(p)); }); });
const ask = async (port: number, tries = 200) => { for (let i = 0; i < tries; i++) { try { return await (await fetch("http://127.0.0.1:" + port + "/")).json(); } catch { await new Promise((r) => setTimeout(r, 50)); } } return null; };
async function one(env = {}, extra: string[] = []) {
  const port = await free();
  const proc = spawn("npx", ["vite", "dev", "--port", String(port), "--host", "127.0.0.1", "--strictPort", ...extra], { stdio: "ignore", detached: true, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=4096", JOULZ_CHECK_RUN: String(port), ...env } });
  const said = await ask(port);
  process.kill(-proc.pid!, "SIGKILL");
  await new Promise((r) => setTimeout(r, 200));
  return { port, said, after: await ask(port, 1) };
}
const out: any = { first: await one(), second: await one() };
out.sharedUp = (() => { try { process.kill(out.first.said.pid, 0); return true; } catch { return false; } })();
out.env = await one({ SUPABASE_URL: "http://own" });
out.idleGone = (() => { try { process.kill(out.first.said.pid, 0); return false; } catch { return true; } })();
out.args = await one({}, ["--force"]);
out.again = await one();
// A check that is gone the moment it has killed its server: nobody clears the forwarder away, it stays listed as a zombie.
{
  const port = await free();
  const line = "npx vite dev --port " + port + " --host 127.0.0.1 --strictPort & echo $!; exec sleep 20";
  const gone = spawn("bash", ["-c", line], { stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=4096" } });
  const pid = Number(await new Promise((r) => gone.stdout!.once("data", (d) => r(String(d)))));
  out.zombie = { pid: (await ask(port))?.pid };
  process.kill(pid, "SIGKILL");
  await new Promise((r) => setTimeout(r, 200));
  out.zombie.state = readFileSync("/proc/" + pid + "/stat", "utf8").replace(/^.*\\) /s, "")[0];
  await fetch(process.env.JOULZ_SHARE + "/harness?check=x&build=x");
  out.zombie.idleGone = (() => { try { process.kill(out.zombie.pid, 0); return false; } catch { return true; } })();
  gone.kill("SIGKILL");
}
const get = async (q: string) => (await (await fetch(process.env.JOULZ_SHARE + "/harness?" + q)).json()).origin;
out.noBundle = await get("check=theme-check.tsx&build=x");
writeFileSync("out.json", JSON.stringify(out));
process.exit(7);`,
  );
  const env = { ...process.env, JOULZ_GUARD: "off", NODE_OPTIONS: "", BUN_OPTIONS: "" } as Record<string, string>;
  delete env["SUPABASE_URL"];
  delete env["JOULZ_SHARE"];
  const run = spawnSync("bun", [SHARE, "bun", "shard.ts"], { cwd: project, env, encoding: "utf8", timeout: 60_000 });
  const out = existsSync(join(project, "out.json")) ? JSON.parse(readFileSync(join(project, "out.json"), "utf8")) : null;
  check(out !== null, `the stand-in shard ran (${(run.stderr ?? "").split("\n").slice(-3).join(" | ")})`);
  if (out) {
    check(out.first.said && out.second.said && out.first.said.pid === out.second.said.pid, "two checks on two ports reach one app server");
    check(out.first.said?.host === `127.0.0.1:${out.first.port}` && out.second.said?.host === `127.0.0.1:${out.second.port}`, "and the app sees the address each check used");
    check(out.first.after === null && out.second.after === null && out.sharedUp, "a check that kills its server frees its port; the shared server stays up");
    check(out.env.said?.own === "http://own" && out.env.said.pid !== out.first.said?.pid, "a check with environment of its own gets its own server, with it");
    check(out.idleGone, "and the idle shared server is stopped first");
    check(out.args.said?.args.includes("--force") && out.args.said.pid !== out.env.said?.pid, "so does a check with other arguments");
    check(out.env.after === null && out.args.after === null && !alive(out.env.said.pid) && !alive(out.args.said.pid), "killing an own server's group ends it");
    check(!!out.again.said && ![out.env.said?.pid, out.args.said?.pid].includes(out.again.said.pid), "the next plain check shares again");
    check(out.zombie.pid === out.again.said?.pid && out.zombie.state === "Z" && out.zombie.idleGone, `a check that exited at once is no longer using the shared server, listed as a zombie or not (${out.zombie.state})`);
    check(out.noBundle === null, "no bundled harness in the commit: the check is told to start its own");
    check(run.status === 7, "the shard's exit code comes through");
    check((await until(() => !alive(out.again.said.pid) as true, 5000)) === true, "nothing is left running after the shard");
  }

  // ------------------------------------------------------------------ the production build on a small machine
  const real = join(dir, "real-bin");
  mkdirSync(real, { recursive: true });
  writeFileSync(join(real, "bunx"), `#!/bin/sh\necho "$*|\${ROLLDOWN_WORKER_THREADS:-}|$NODE_OPTIONS|$NITRO_PRESET"\nexit 7\n`, { mode: 0o755 });
  const shims = resolve("scripts/full-suite-local");
  const bunx = (guard: string, ...args: string[]) => {
    const r = spawnSync("bunx", args, { encoding: "utf8", env: { ...process.env, PATH: `${shims}:${shims}:${real}:${process.env["PATH"]}`, JOULZ_GUARD: guard, NODE_OPTIONS: "--max-old-space-size=2816", NITRO_PRESET: "node-server", ROLLDOWN_WORKER_THREADS: "" } });
    return { said: r.stdout.trim(), code: r.status };
  };
  const small = bunx("on", "vite", "build");
  check(small.said === "vite build|1|--max-old-space-size=2816 --max-old-space-size=1536|node-server" && small.code === 7, `a small machine builds with less memory, and the build's exit code comes through (${small.said})`);
  check(bunx("off", "vite", "build").said === "vite build||--max-old-space-size=2816|node-server", "a big machine builds as ever");
  check(bunx("on", "tsc", "--noEmit").said === "tsc --noEmit||--max-old-space-size=2816|node-server", "any other bunx call is left alone");

  // ------------------------------------------------------------------ 4: the harness's files
  const bundle = join(dir, "bundle");
  mkdirSync(join(bundle, "assets"), { recursive: true });
  writeFileSync(join(bundle, "manifest.json"), JSON.stringify({ "scripts/safe-area-harness.tsx": { file: "assets/page.js", css: ["assets/page.css"] } }));
  writeFileSync(join(bundle, "assets/page.js"), "page();");
  writeFileSync(join(bundle, "assets/page.css"), "a{}");
  writeFileSync(join(dir, "secret.txt"), "no");
  const served = serveHarness(bundle);
  const [a, b] = [served.originFor("one"), served.originFor("two")];
  const html = async (origin: string) => (await fetch(`${origin}/safe-area.html?mode=home`)).text();
  check(a !== b && served.originFor("one") === a, "each build id has an origin of its own");
  check((await html(a)).includes(`__harnessBuildId = "one"`) && (await html(b)).includes(`__harnessBuildId = "two"`), "and its page carries that build id");
  const js = await fetch(`${a}/assets/page.js`);
  check((await js.text()) === "page();" && /javascript/.test(js.headers.get("content-type") ?? "") && (await fetch(`${a}/assets/page.js`, { headers: { "if-none-match": js.headers.get("etag")! } })).status === 304, "files are served with a type, and asked again but not sent again");
  check((await fetch(`${a}/favicon.ico`)).status === (existsSync("public/favicon.ico") ? 200 : 404) && (await fetch(`${a}/not-there.png`)).status === 404 && (await fetch(`${a}/%2e%2e%2fsecret.txt`)).status === 404, "public files are served, missing and outside ones are 404");
  served.stop();
  check(SHARED_HARNESS.length > 0 && SHARED_HARNESS.every((f) => existsSync(`scripts/${f}`)), "every check on the proven list exists");

  // ------------------------------------------------------------------ 5: what is remembered
  const kept = join(dir, "kept");
  const record: Passed = { version: 1, sha: "s1", shard: "play1", depth: "quick", finished: new Date().toISOString(), ms: 5, checks: [{ check: "a-check.ts@1/2", ms: 2, note: "" }, { check: "b-check.ts", ms: 3, note: "" }] };
  rememberPassed(kept, record);
  const want = { sha: "s1", shard: "play1", depth: "quick" as const, entries: ["b-check.ts", "a-check.ts@1/2"] };
  check(passedBefore(kept, want)?.checks.length === 2, "a passed shard is remembered");
  check(!passedBefore(kept, { ...want, sha: "s2" }) && !passedBefore(kept, { ...want, depth: "full" }) && !passedBefore(kept, { ...want, shard: "play2" }), "only for its commit, its depth and its name");
  check(!passedBefore(kept, { ...want, entries: [...want.entries, "c-check.ts"] }) && !passedBefore(kept, { ...want, entries: ["b-check.ts"] }) && !passedBefore(kept, { ...want, entries: [] }), "and only for exactly its checks");
  const file = join(kept, "passed/play1.quick.json");
  writeFileSync(file, readFileSync(file, "utf8").slice(0, 60));
  check(passedBefore(kept, want) === null, "a half-written record is ignored");
  rememberPassed(kept, record);
  forgetPassed(kept, "play1", "quick");
  check(passedBefore(kept, want) === null, "a shard that starts again is forgotten first");

  // ------------------------------------------------------------------ 6: the runner, end to end
  const repo = join(dir, "repo");
  mkdirSync(join(repo, ".github/ci"), { recursive: true });
  mkdirSync(join(repo, ".github/workflows"), { recursive: true });
  mkdirSync(join(repo, "scripts/fixtures"), { recursive: true });
  writeFileSync(join(repo, "scripts/fixtures/kept.json"), "{}");
  writeFileSync(join(repo, ".github/workflows/full-suite.yml"), "        shard: [play1, play2, play3]\n");
  writeFileSync(join(repo, ".github/ci/shards.ts"), `export const SHARDS = { play1: ["a-check.ts", "b-check.ts", "c-check.ts"], play2: ["d-check.ts", "e-check.ts"], play3: ["f-check.ts"] };\nexport const isBrowserShard = () => true;\n`);
  writeFileSync(join(repo, ".github/ci/plan.ts"), `import { SHARDS } from "./shards";\nexport const shardPlan = (s: keyof typeof SHARDS) => ({ files: SHARDS[s], notYet: [] });\n`);
  // The stand-in shard notes that it ran, waits if told to, and fails if told to.
  writeFileSync(
    join(repo, ".github/ci/run-shard.ts"),
    `import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs"; import { SHARDS } from "./shards";
const s = process.argv[2] as keyof typeof SHARDS; const T = process.env.FAKE_DIR!; appendFileSync(T + "/ran", s + "\\n");
while (existsSync(T + "/hang-" + s)) await new Promise((r) => setTimeout(r, 50));
const bad = existsSync(T + "/fail-" + s); mkdirSync("ci-results", { recursive: true });
writeFileSync("ci-results/" + s + ".json", JSON.stringify({ results: SHARDS[s].map((file, i) => ({ file, status: bad && i === 0 ? "fail" : "pass", ms: 1000, output: "" })) }));
process.exit(bad ? 1 : 0);`,
  );
  const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: repo, encoding: "utf8" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "one");
  const home = join(dir, "home");
  const start = (sha: string, ...extra: string[]) =>
    spawn("bun", [RUNNER, "--sha", sha, "--jobs", "1", "--slots", repo, "--out", join(home, sha), "--isolate", "off", ...extra], { env: { ...env, FAKE_DIR: dir }, stdio: ["ignore", "pipe", "pipe"] });
  const ran = () => (existsSync(join(dir, "ran")) ? readFileSync(join(dir, "ran"), "utf8").trim().split("\n") : []).join(" ");
  const finish = async (sha: string, ...extra: string[]) => {
    rmSync(join(dir, "ran"), { force: true });
    const p = start(sha, ...extra);
    let text = "";
    p.stdout!.on("data", (d) => (text += d));
    p.stderr!.on("data", (d) => (text += d));
    const code = await new Promise<number>((r) => p.on("close", (c) => r(c ?? 1)));
    return { code, text, ran: ran() };
  };

  writeFileSync(join(dir, "hang-play2"), "");
  const crashed = start("c1");
  check((await until(() => (ran() === "play1 play2") as true)) === true, `the first run finishes play1 and is in play2 (ran: ${ran()})`);
  crashed.kill("SIGKILL"); // the crash: no handler runs, no table is written
  await sleep(200);
  rmSync(join(dir, "hang-play2"));
  await sleep(300);
  check(!existsSync(join(home, "c1.txt")), "a killed run writes no result");
  writeFileSync(join(dir, "fail-play3"), "");
  const second = await finish("c1");
  check(second.ran === "play2 play3", `the next run of the commit starts at the shard that was cut short (ran: ${second.ran})`);
  check(second.code === 1 && /^FAILED: f-check\.ts \[play3\] fail$/m.test(second.text), "a failure fails the run, with the carried shard in the table");
  check(/a-check\.ts\s+pass .*passed on this commit in an earlier run/.test(second.text) && /Carried over: 1 shard/.test(second.text), "which says what was carried over");
  rmSync(join(dir, "fail-play3"));
  const third = await finish("c1");
  check(third.ran === "play3" && third.code === 0 && /^FULL SUITE PASSED at c1$/m.test(third.text), `the failed shard alone is run again, and then the suite has passed (ran: ${third.ran})`);
  const nothing = await finish("c1");
  check(nothing.ran === "" && nothing.code === 0, "a run with nothing left to do says so and passes");
  const fresh = await finish("c1", "--fresh");
  check(fresh.ran === "play1 play2 play3" && fresh.code === 0, `--fresh runs every shard (ran: ${fresh.ran})`);
  const deep = await finish("c1", "--full");
  check(deep.ran === "play1 play2 play3", "a quick pass does not stand in for a full-depth one");
  const other = await finish("c2");
  check(other.ran === "play1 play2 play3", "another commit starts from nothing");
  const redone = await finish("c2", "--only", "play2");
  check(redone.ran === "" && /SUBSET PASSED/.test(redone.text) && !/FULL SUITE PASSED/.test(redone.text), "--only is still only a subset");
} finally {
  spawnSync("pkill", ["-f", `${dir}/`], { stdio: "ignore" });
  rmSync(dir, { recursive: true, force: true });
}
if (failures) {
  console.log(`FAIL full-suite-local-check: ${failures} assertion(s) failed`);
  process.exit(1);
}
console.log("PASS full-suite-local-check");
