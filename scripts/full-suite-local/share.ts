/**
 * One shard's shared servers (24 Dec 2026; docs/checks/suite-speed-dec24.md). scripts/full-suite-local.ts runs a shard as
 *
 *   bun scripts/full-suite-local/share.ts bun .github/ci/run-shard.ts <shard>
 *
 * inside the shard's private network, so the checks of one shard stop paying for the same server again and again:
 *
 *  - THE APP: a check starts its dev server with `npx vite dev --port N --host 127.0.0.1 --strictPort`. The `npx` beside
 *    this file turns that into share-forward.cjs, which listens on N and passes every byte to ONE dev server for the
 *    shard, already warm. The check kills "its server" at the end as ever; only the forwarder dies.
 *    Shared only when the check asked for exactly the plain app: another argument, or any environment of its own (the
 *    account, chat-report and room-e2e checks point the app at their own database) and it gets its own server.
 *  - THE HARNESS: scripts/safe-area-server.ts asks for the bundled page (scripts/harness-bundle.ts), which that file grants
 *    only to the checks on its proven list.
 *
 * No browser is shared: every check still launches its own Chromium, so storage, caches, permissions and a crash can never
 * pass from one check to the next (a launch is well under a second; see the doc).
 *
 * At most one app server is alive: before a check that needs a server of its own, an idle shared one is stopped (two Vites
 * would share node_modules/.vite, and a small machine has no room for both). If anything here fails, the check starts its
 * own server. The shared app server is the same guarded, warmed, restarted-if-killed server as before on a small machine
 * (vite-guard.cjs), and a restart is reported and handled by the runner in the same way.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = resolve(dirname(fileURLToPath(import.meta.url)));
const command = process.argv.slice(2);
if (command.length === 0) {
  console.error("usage: bun share.ts <command…>");
  process.exit(2);
}
const log = (line: string) => console.error(`[share] ${new Date().toISOString()} ${line}`);
const guarded = process.env["JOULZ_GUARD"] !== "off";

// ------------------------------------------------------------------ the app
type App = { proc: ChildProcess; port: number };
let app: App | null = null;
const users = new Set<number>(); // the forwarders' pids
/** Running, not merely listed: a forwarder whose check has already gone stays in /proc as a zombie until init clears it (seconds). */
function alive(pid: number): boolean {
  try {
    return !/^[ZX]/.test(readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\) /s, ""));
  } catch {
    return false;
  }
}

const freePort = () =>
  new Promise<number>((done, fail) => {
    const s = createServer();
    s.once("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => done(port));
    });
  });

const end = (proc: ChildProcess) =>
  new Promise<void>((done) => {
    if (proc.exitCode !== null || proc.signalCode !== null) return done();
    proc.once("exit", () => done());
    const kill = (signal: NodeJS.Signals) => {
      try {
        process.kill(-proc.pid!, signal);
      } catch {
        /* gone */
      }
    };
    kill("SIGTERM");
    setTimeout(() => kill("SIGKILL"), 5000).unref();
  });

async function stopIdleApp(why: string): Promise<void> {
  for (const pid of users) if (!alive(pid)) users.delete(pid);
  if (!app || users.size) return;
  const { proc } = app;
  app = null;
  await end(proc);
  log(`app server stopped (${why})`);
}

/** Names whose value may differ between the shard and a check without it being another app: none reach the app's code. */
const OWN = /^(NODE_OPTIONS|JOULZ_CHECK_RUN|JOULZ_GUARD_NODE_OPTIONS|PATH|PWD|OLDPWD|SHLVL|_|npm_.*|BUN_.*)$/;
function difference(env: Record<string, string>): string | null {
  for (const key of new Set([...Object.keys(env), ...Object.keys(childEnv)]))
    if (!OWN.test(key) && env[key] !== childEnv[key]) return key;
  return null;
}

type Asked = { pid: number; cwd: string; vite: string; args: string[]; env: Record<string, string> };
async function appFor(asked: Asked): Promise<number | null> {
  const [dev, portFlag, , ...rest] = asked.args;
  const plain = dev === "dev" && portFlag === "--port" && rest.join(" ") === "--host 127.0.0.1 --strictPort";
  const own = asked.cwd !== process.cwd() ? "another folder" : !plain ? "other arguments" : difference(asked.env);
  if (own) {
    await stopIdleApp(`a check starts its own: ${own}`);
    log(`own app server for a check (${own})`);
    return null;
  }
  if (app && (app.proc.exitCode !== null || app.proc.signalCode !== null)) app = null; // the guard gave up: start afresh
  if (!app) {
    const port = await freePort();
    const args = ["dev", "--port", String(port), "--host", "127.0.0.1", "--strictPort"];
    const options = childEnv["NODE_OPTIONS"] ?? "";
    // The heap limit is the shard's (the runner sizes it to the machine), or the most any check asks for its own server.
    const env = guarded
      ? { ...childEnv, NODE_OPTIONS: "", JOULZ_GUARD_NODE_OPTIONS: options }
      : { ...childEnv, NODE_OPTIONS: `${options} --max-old-space-size=8192`.trim() };
    const proc = spawn("node", guarded ? [join(HERE, "vite-guard.cjs"), asked.vite, ...args] : [asked.vite, ...args], { env, stdio: "ignore", detached: true });
    app = { proc, port };
    log(`app server started on ${port}${guarded ? " (guarded)" : ""}`);
  }
  users.add(asked.pid);
  return app.port;
}

// ------------------------------------------------------------------ the harness
let harness: Promise<{ proc: ChildProcess; control: number } | null> | null = null;
function startHarness() {
  return new Promise<{ proc: ChildProcess; control: number } | null>((done) => {
    const t = Date.now();
    const proc = spawn("bun", [resolve("scripts/harness-bundle.ts"), "--serve"], { env: childEnv, stdio: ["ignore", "pipe", "inherit"], detached: true });
    servers.add(proc);
    let text = "";
    proc.stdout!.on("data", (d) => {
      text += d;
      const said = /\{"control":(\d+)\}/.exec(text);
      if (!said) return;
      log(`harness bundle ready after ${((Date.now() - t) / 1000).toFixed(1)} s`);
      done({ proc, control: Number(said[1]) });
    });
    proc.once("exit", () => {
      harness = null;
      done(null);
    });
  });
}
const servers = new Set<ChildProcess>();
async function harnessFor(query: string): Promise<string | null> {
  // A check that is not on the commit's proven list starts its own: no bundle is built only to say no.
  const check = new URLSearchParams(query).get("check") ?? "";
  if (!existsSync("scripts/harness-bundle.ts") || !readFileSync("scripts/harness-bundle.ts", "utf8").includes(`"${check}"`)) return null;
  harness ??= startHarness();
  const h = await harness;
  if (!h) return null;
  return ((await (await fetch(`http://127.0.0.1:${h.control}/?${query}`)).json()) as { origin: string | null }).origin;
}

// ------------------------------------------------------------------ asked over a private loopback port
const control = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  idleTimeout: 255,
  async fetch(request) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/harness") {
        await stopIdleApp("the next check draws the harness"); // first: the page may still have to be built, which needs its memory
        const origin = await harnessFor(url.search.slice(1));
        return Response.json({ origin });
      }
      if (url.pathname === "/app") return Response.json({ port: await appFor((await request.json()) as Asked) });
    } catch (error) {
      log(`${url.pathname}: ${(error as Error).message}; the check starts its own server`);
    }
    return Response.json({ origin: null, port: null });
  },
});

const childEnv: Record<string, string> = { ...(process.env as Record<string, string>), JOULZ_SHARE: `http://127.0.0.1:${control.port}`, PATH: `${HERE}:${process.env["PATH"] ?? ""}` };
const child = spawn(command[0]!, command.slice(1), { env: childEnv, stdio: "inherit" });

async function finish(code: number) {
  users.clear();
  await stopIdleApp("the shard is over");
  for (const proc of servers) await end(proc);
  process.exit(code);
}
child.on("error", (e) => {
  log(`could not start ${command[0]}: ${e.message}`);
  void finish(1);
});
child.on("exit", (code) => void finish(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
  process.on(signal, () => {
    child.kill(signal);
    void finish(130);
  });
