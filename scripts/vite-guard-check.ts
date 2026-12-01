/**
 * vite-guard-check (1 Dec 2026): the dev-server guard of the local full suite (scripts/full-suite-local/vite-guard.cjs and
 * the `npx` beside it; docs/ci/full-suite-local.md "Small machines"). No browser, no real vite: a stand-in "vite" (a few
 * lines of Node that listens where it is told and says who it is) shows what the guard does around a server.
 *
 *  1. the check's port answers through the guard, byte for byte, and vite itself sits on a private port;
 *  2. vite's heap limit is capped (every --max-old-space-size over JOULZ_VITE_HEAP_MB lowered, one added when none),
 *     lower ones left alone, and a machine with no cap set gets the check's NODE_OPTIONS untouched;
 *  3. a vite killed without being asked is started again on the same private port; a request made while it is down is
 *     HELD and answered by the new server (never refused), and guard.log says so;
 *  4. past JOULZ_VITE_RESTARTS the guard gives up, exits and the port is refused;
 *  5. SIGTERM stops vite and the guard and frees the port, as a check's own proc.kill() does;
 *  6. the npx shim turns `npx vite dev …` into the guard and passes every other call to the real npx;
 *  7. the lean config: vite is started with `--config <wrapper>`, which loads the project's own config (an object or a
 *     function) and drops TanStack Start's import-protection plugins however deeply they nest, and nothing else; it is
 *     left out when JOULZ_VITE_LEAN=off or the check names its own --config; guard.log says what it did.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const GUARD = resolve("scripts/full-suite-local/vite-guard.cjs");
const SHIM_DIR = resolve("scripts/full-suite-local");
let failures = 0;
function check(ok: boolean, label: string) {
  console.log(`${ok ? "PASS" : "FAIL"}: ${label}`);
  if (!ok) failures++;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dir = mkdtempSync(join(tmpdir(), "vite-guard-"));
const logDir = join(dir, "dev-server");
mkdirSync(logDir, { recursive: true });
// The stand-in vite: `fake-vite dev --port N --host H --strictPort`; it answers every request with its pid, port and NODE_OPTIONS.
const fakeVite = join(dir, "fake-vite.cjs");
writeFileSync(
  fakeVite,
  `const http = require("node:http");
const a = process.argv; const port = Number(a[a.indexOf("--port") + 1]);
const startDelay = Number(process.env.FAKE_START_DELAY_MS || 0);
const cfgAt = a.indexOf("--config");
const loadConfig = cfgAt >= 0 && a[cfgAt + 1].includes("lean-vite.config") ? import(a[cfgAt + 1]).then((m) => m.default({ command: "serve", mode: "development" })) : Promise.resolve();
loadConfig.then(() => setTimeout(() => http.createServer((req, res) => { res.setHeader("connection", "close"); res.end(JSON.stringify({ pid: process.pid, port, args: a.slice(2), nodeOptions: process.env.NODE_OPTIONS || "" })); }).listen(port, "127.0.0.1"), startDelay));`,
);

async function freePort(): Promise<number> {
  return new Promise((res) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const p = (s.address() as { port: number }).port;
      s.close(() => res(p));
    });
  });
}
type Answer = { pid: number; port: number; args: string[]; nodeOptions: string };
async function ask(port: number, timeoutMs = 30000): Promise<Answer | string> {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(timeoutMs), headers: { connection: "close" } });
    return (await r.json()) as Answer;
  } catch (e) {
    return String((e as Error).cause ?? e);
  }
}
async function until<T>(f: () => Promise<T | false>, ms: number): Promise<T | false> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await f();
    if (v) return v;
    await sleep(100);
  }
  return false;
}
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
function startGuard(port: number, env: Record<string, string>, extra: string[] = [], cwd?: string): ChildProcess {
  return spawn("node", [GUARD, fakeVite, "dev", "--port", String(port), "--host", "127.0.0.1", "--strictPort", ...extra], {
    stdio: "ignore",
    cwd: cwd ?? dir, // a folder with no vite config unless the test brings one (the real config is never loaded here)
    env: { ...process.env, DUELZ_DEV_SERVER_LOG_DIR: logDir, ...env },
  });
}
const guardLog = () => (existsSync(join(logDir, "guard.log")) ? readFileSync(join(logDir, "guard.log"), "utf8") : "");

try {
  // 1 + 2: pass-through, the private port, the cap
  {
    const port = await freePort();
    const g = startGuard(port, { JOULZ_VITE_HEAP_MB: "3072", JOULZ_GUARD_NODE_OPTIONS: "--max-old-space-size=8192 --report-on-fatalerror" });
    const a = await until(async () => {
      const r = await ask(port, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(a !== false, "the check's port answers through the guard");
    if (a) {
      check(a.port !== port && a.port > 0, `vite listens on a private port (${a.port}), not the check's (${port})`);
      check(a.nodeOptions.includes("--max-old-space-size=3072") && !a.nodeOptions.includes("8192"), `an 8192 heap limit is capped to 3072 (got "${a.nodeOptions}")`);
      check(a.nodeOptions.includes("--report-on-fatalerror"), "the check's other NODE_OPTIONS reach vite");
      check(a.args[0] === "dev" && a.args.includes("--strictPort") && a.args.includes(String(a.port)), `vite is started as \`vite dev … --strictPort\` on that port (${a.args.join(" ")})`);
    }
    g.kill("SIGTERM");
    await until(async () => (g.exitCode !== null || g.signalCode !== null ? true : false), 10000);
    if (a) check(await until(async () => (alive(a.pid) ? false : true), 10000) === true, "SIGTERM stops vite as well as the guard");
    check(typeof (await ask(port, 2000)) === "string", "and frees the check's port");
  }
  {
    const port = await freePort();
    const g = startGuard(port, { JOULZ_VITE_HEAP_MB: "3072", JOULZ_GUARD_NODE_OPTIONS: "--max-old-space-size=2048" });
    const a = await until(async () => {
      const r = await ask(port, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(a !== false && a.nodeOptions.includes("--max-old-space-size=2048"), "a limit already under the cap is left alone");
    g.kill("SIGTERM");
    const port2 = await freePort();
    const g2 = startGuard(port2, { JOULZ_GUARD_NODE_OPTIONS: "--max-old-space-size=8192" });
    const b = await until(async () => {
      const r = await ask(port2, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(b !== false && b.nodeOptions === "--max-old-space-size=8192", "with no cap set the check's NODE_OPTIONS are untouched");
    g2.kill("SIGTERM");
    await sleep(500);
  }

  // 3: killed without being asked: restarted, requests held, never refused, logged
  {
    const port = await freePort();
    rmSync(join(logDir, "guard.log"), { force: true });
    const g = startGuard(port, { JOULZ_VITE_HEAP_MB: "3072", FAKE_START_DELAY_MS: "1500" });
    const first = await until(async () => {
      const r = await ask(port, 5000);
      return typeof r === "string" ? false : r;
    }, 30000);
    check(first !== false, "(restart) the first server answers");
    if (first) {
      process.kill(first.pid, "SIGKILL"); // as the kernel's out-of-memory killer does
      await sleep(100);
      const t0 = Date.now();
      const held = await ask(port, 60000); // made while vite is down and its replacement is still starting
      check(typeof held !== "string", `a request made while vite is down is held and answered, not refused (${typeof held === "string" ? held : `after ${Date.now() - t0} ms`})`);
      if (typeof held !== "string") {
        check(held.pid !== first.pid, "the answer comes from a new vite");
        check(held.port === first.port, "on the same private port");
        check(held.nodeOptions.includes("--max-old-space-size=3072"), "with the heap cap again");
      }
      const log = guardLog();
      check(/DEV SERVER STOPPED \(code null, signal SIGKILL\) after [\d.]+ s: restarting it, restart 1 of 6/.test(log), "guard.log records the stop and the restart");
      check(/vite answers again on its private port \d+ \(restart 1\)/.test(log), "guard.log records the new server answering");
    }
    g.kill("SIGTERM");
    await sleep(800);
  }

  // 4: past the restart allowance the guard gives up
  {
    const port = await freePort();
    const g = startGuard(port, { JOULZ_VITE_RESTARTS: "1" });
    let pid = 0;
    for (let round = 0; round < 2; round++) {
      const a = await until(async () => {
        const r = await ask(port, 3000);
        return typeof r === "string" || r.pid === pid ? false : r;
      }, 30000);
      if (!a) break;
      pid = a.pid;
      process.kill(a.pid, "SIGKILL");
    }
    const exited = await until(async () => (g.exitCode !== null ? true : false), 15000);
    check(exited === true && g.exitCode === 1, `after JOULZ_VITE_RESTARTS restart(s) the guard gives up and exits 1 (exit ${g.exitCode})`);
    check(/giving up/.test(guardLog()), "guard.log says it gave up");
    check(typeof (await ask(port, 2000)) === "string", "the port is refused again, so the check sees a dead server and does not hang");
  }

  // 6: the npx shim
  {
    const port = await freePort();
    const root = join(dir, "project");
    mkdirSync(join(root, "node_modules/.bin"), { recursive: true });
    // `vite` of this project: the stand-in (a node script with a shebang, as the real .bin/vite is)
    writeFileSync(join(root, "node_modules/.bin/vite"), `#!/usr/bin/env node\nrequire(${JSON.stringify(fakeVite)});\n`, { mode: 0o755 });
    const env = { ...process.env, PATH: `${SHIM_DIR}:${process.env.PATH}`, NODE_OPTIONS: "--max-old-space-size=8192", JOULZ_VITE_HEAP_MB: "3072", DUELZ_DEV_SERVER_LOG_DIR: logDir };
    const p = spawn("npx", ["vite", "dev", "--port", String(port), "--host", "127.0.0.1", "--strictPort"], { cwd: root, env, stdio: "ignore", detached: true });
    const a = await until(async () => {
      const r = await ask(port, 2000);
      return typeof r === "string" ? false : r;
    }, 30000);
    check(a !== false, "`npx vite dev --port …` through the shim is served by the guard");
    check(a !== false && a.nodeOptions.includes("--max-old-space-size=3072"), "with the heap cap applied to the check's own NODE_OPTIONS");
    try {
      process.kill(-p.pid!, "SIGKILL"); // as a check does: the whole group
    } catch {
      /* gone */
    }
    if (a) check(await until(async () => (alive(a.pid) ? false : true), 10000) === true, "killing the process group takes vite and the guard together");
    check(typeof (await ask(port, 2000)) === "string", "and the port is refused afterwards");
    const v = spawnSync("npx", ["--version"], { env, encoding: "utf8" });
    check(v.status === 0 && /^\d+\.\d+\.\d+/.test(v.stdout.trim()), `any other npx call reaches the real npx (npx --version: ${v.stdout.trim() || v.stderr.trim()})`);
  }

  // 7: the lean config
  {
    const project = join(dir, "lean-project");
    mkdirSync(project, { recursive: true });
    // A project config like the real one: a function returning plugins, some nested, among them the two to drop.
    writeFileSync(
      join(project, "vite.config.mjs"),
      `export default async ({ command }) => ({
  server: { marker: command },
  plugins: [{ name: "keep-1" }, [{ name: "tanstack-start-core:import-protection" }, [{ name: "keep-2" }, { name: "tanstack-start-core:import-protection-transform-cache" }]], false, null, { name: "keep-3" }],
});`,
    );
    const port = await freePort();
    rmSync(join(logDir, "guard.log"), { force: true });
    const g = startGuard(port, { JOULZ_VITE_HEAP_MB: "3072" }, [], project);
    const a = await until(async () => {
      const r = await ask(port, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    const at = a ? a.args.indexOf("--config") : -1;
    check(a !== false && at >= 0, "vite is started with --config <wrapper> when the project has a config");
    if (a && at >= 0) {
      const wrapper = a.args[at + 1]!;
      check(existsSync(wrapper) && readFileSync(wrapper, "utf8").includes(join(project, "vite.config.mjs")), "the wrapper loads the project's own config file");
      const mod = await import(wrapper);
      const cfg = await mod.default({ command: "serve", mode: "development" });
      const names = JSON.stringify(cfg.plugins);
      check(!names.includes("import-protection"), "both import-protection plugins are gone, however deeply they nest");
      check(names.includes("keep-1") && names.includes("keep-2") && names.includes("keep-3"), "every other plugin is kept, nested or not");
      check(cfg.server.marker === "serve", "the rest of the config, and the arguments it is called with, are passed through");
    }
    await until(async () => (/lean dev server: import protection off \(dropped 2:/.test(guardLog()) ? true : false), 5000);
    check(/lean dev server: import protection off \(dropped 2: tanstack-start-core:import-protection, tanstack-start-core:import-protection-transform-cache\)/.test(guardLog()), "guard.log says the two plugins were dropped");
    g.kill("SIGTERM");
    await sleep(500);

    const portOff = await freePort();
    const gOff = startGuard(portOff, { JOULZ_VITE_LEAN: "off" }, [], project);
    const off = await until(async () => {
      const r = await ask(portOff, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(off !== false && !off.args.includes("--config"), "JOULZ_VITE_LEAN=off: vite gets no wrapper");
    gOff.kill("SIGTERM");
    await sleep(500);

    const portOwn = await freePort();
    const gOwn = startGuard(portOwn, {}, ["--config", "mine.config.ts"], project);
    const own = await until(async () => {
      const r = await ask(portOwn, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(own !== false && own.args.filter((x) => x === "--config").length === 1 && own.args.includes("mine.config.ts"), "a check that names its own --config keeps it, with no wrapper");
    gOwn.kill("SIGTERM");

    const portNone = await freePort();
    const gNone = startGuard(portNone, {}, [], dir); // a folder with no vite config
    const none = await until(async () => {
      const r = await ask(portNone, 2000);
      return typeof r === "string" ? false : r;
    }, 20000);
    check(none !== false && !none.args.includes("--config"), "no project config: no wrapper");
    gNone.kill("SIGTERM");
    await sleep(500);
  }
} finally {
  spawnSync("pkill", ["-f", dir]);
  rmSync(dir, { recursive: true, force: true });
}

console.log(failures ? `\n${failures} FAILED` : "\nvite-guard-check: all passed");
process.exit(failures ? 1 : 0);
