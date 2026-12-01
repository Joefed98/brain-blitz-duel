/*
 * The dev-server guard of the local full suite (1 Dec 2026; docs/ci/full-suite-local.md "Small machines"). Started by
 * scripts/full-suite-local/npx in place of `npx vite dev …` when scripts/full-suite-local.ts finds a machine with
 * less than 12 GB to use (a 6 GB WSL, say). Not used in CI, and not on a machine with the memory the checks were
 * written for. It changes nothing a check asserts or measures; it only keeps the check's dev server alive.
 *
 *   node vite-guard.cjs <path of node_modules/.bin/vite> dev --port 5195 --host 127.0.0.1 --strictPort …
 *
 * Why: on a 6 GB machine the checks' `vite dev` dies of memory (docs: the 8 GB heap limit lets V8 put off collecting
 * until the server is 5 GB or more, and 5 GB + Chromium is over 6 GB), after which every later game of the check
 * fails with ERR_CONNECTION_REFUSED. So the guard
 *   1. caps the server's heap limit (JOULZ_VITE_HEAP_MB), whatever --max-old-space-size the check asked for, so V8
 *      collects before the machine runs out;
 *   2. starts the project's own vite config WITHOUT TanStack Start's two import-protection plugins (a generated wrapper
 *      config, --config; the repo's files are not touched): their transform cache parses every module with Babel and
 *      keeps the whole syntax tree for the life of the server, about 1.7 GB of the 3 GB a dev server held after the
 *      first few games (measured with V8's sampling heap profiler, 1 Dec 2026; a server that skips them held about
 *      2 GB). What they do is refuse a client import of a server file, which the production build (`bun run build`, the
 *      CI build job) refuses just the same and no check here asserts; JOULZ_VITE_LEAN=off keeps them;
 *   3. owns the port the check uses and passes every connection through, byte for byte, to vite on a private port;
 *   4. WARMS the server before it lets the check in: a fresh dev server compiles its whole generator graph on its first
 *      practice deal (about 40 s on a quick machine, over 2 minutes on a slow one: measured 1 Dec 2026), and
 *      bottom-clearance-check warms up only the Practice list, so on a slow laptop that compile fell inside game 1's
 *      fixed 90 s wait and games 1 and 2 timed out. The guard opens the first game's intro in a headless Chromium of its
 *      own, on vite's private port, and holds the check's connections until the Ready button shows; the compile is
 *      the same work the check would have paid for itself, done first. No browser or no Playwright: it says so and goes on;
 *   5. if vite stops without being asked to (killed for memory, a fatal heap error), starts it again on the same
 *      private port and HOLDS new connections until it answers, so the check's next page load waits instead of being
 *      refused; and it writes one line about it to $DUELZ_DEV_SERVER_LOG_DIR/guard.log, which the runner reports
 *      (and uses for its one infrastructure re-run).
 * It stops with the check: SIGTERM, SIGINT or SIGHUP stop vite and exit; a check that kills its server's process group
 * takes vite and the guard together.
 *
 * Environment: JOULZ_VITE_HEAP_MB (the heap cap; none set: no cap), JOULZ_VITE_RESTARTS (restarts allowed per server,
 * default 6), JOULZ_VITE_HOLD_S (how long a connection is held while vite restarts, default 240), JOULZ_VITE_LEAN
 * (on by default; "off" keeps the import-protection plugins), JOULZ_VITE_WARM_GAME (the game whose intro warms the
 * server; default wordsmith; "off" = no warm-up) and JOULZ_VITE_WARM_S (the most seconds the warm-up may take, default
 * 420). The warm-up uses the project's own Playwright and PLAYWRIGHT_CHROMIUM.
 */
"use strict";

const net = require("node:net");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const [viteBin, ...viteArgs] = process.argv.slice(2);
if (!viteBin || viteArgs[0] !== "dev") {
  console.error("vite-guard: usage: node vite-guard.cjs <vite> dev [args]");
  process.exit(2);
}

// ---------------------------------------------------------------- the arguments: our port and host, vite's own
function takeOption(args, name) {
  const rest = [];
  let value;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === `--${name}`) {
      value = args[++i];
    } else if (a.startsWith(`--${name}=`)) {
      value = a.slice(name.length + 3);
    } else rest.push(a);
  }
  return { value, rest };
}
let args = viteArgs.slice(1);
const portOpt = takeOption(args, "port");
args = portOpt.rest;
const hostOpt = takeOption(args, "host");
args = hostOpt.rest;
const publicPort = Number(portOpt.value);
const publicHost = hostOpt.value || "127.0.0.1";

const heapMb = Number(process.env.JOULZ_VITE_HEAP_MB) || 0;
const maxRestarts = process.env.JOULZ_VITE_RESTARTS === undefined ? 6 : Number(process.env.JOULZ_VITE_RESTARTS);
const holdMs = (Number(process.env.JOULZ_VITE_HOLD_S) || 240) * 1000;
const logDir = process.env.DUELZ_DEV_SERVER_LOG_DIR || "";

/** NODE_OPTIONS for vite: every --max-old-space-size over the cap lowered to it; one added when none is there. */
function nodeOptionsFor(original) {
  const raw = original || "";
  if (!heapMb) return raw;
  let seen = false;
  let text = raw.replace(/--max-old-space-size=(\d+)/g, (_m, n) => {
    seen = true;
    return `--max-old-space-size=${Math.min(Number(n), heapMb)}`;
  });
  if (!seen) text = `${text} --max-old-space-size=${heapMb}`.trim();
  return text;
}

function note(line) {
  const text = `${new Date().toISOString()} port ${publicPort || "?"} pid ${process.pid}: ${line}`;
  try {
    process.stderr.write(`[vite-guard] ${text}\n`);
  } catch {
    /* stdio may be closed */
  }
  if (!logDir) return;
  try {
    fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(path.join(logDir, "guard.log"), `${text}\n`);
  } catch {
    /* the guard's own notes never get in the way */
  }
}

// ---------------------------------------------------------------- the lean config
const IMPORT_PROTECTION = /^tanstack-start-core:import-protection/;
const CONFIG_NAMES = ["vite.config.ts", "vite.config.mts", "vite.config.js", "vite.config.mjs", "vite.config.cts", "vite.config.cjs"];

/**
 * The wrapper's source: the project's config, with every plugin whose name matches dropped (plugins nest in arrays).
 * Exported as text so the check can load and run it against a stand-in config.
 */
function leanConfigSource(baseConfig, notePath) {
  return `import { appendFileSync } from "node:fs";
import base from ${JSON.stringify(baseConfig)};
const DROP = ${IMPORT_PROTECTION.toString()};
export default async (env) => {
  const cfg = typeof base === "function" ? await base(env) : await base;
  const dropped = [];
  const walk = (list) => Array.isArray(list)
    ? list.map(walk).filter((p) => p !== null)
    : list && typeof list === "object" && typeof list.name === "string" && DROP.test(list.name) ? (dropped.push(list.name), null) : list;
  const out = { ...cfg, plugins: walk(cfg.plugins) };
  try { appendFileSync(${JSON.stringify(notePath)}, "dropped " + dropped.length + ": " + (dropped.join(", ") || "none") + "\\n"); } catch {}
  return out;
};
`;
}

/** Writes the wrapper beside the guard's log and returns its path, or null when the check asked for its own config or there is none. */
let leanNote = "";
function writeLeanConfig() {
  if (process.env.JOULZ_VITE_LEAN === "off") return null;
  if (args.some((a) => a === "--config" || a === "-c" || a.startsWith("--config="))) return null;
  const found = CONFIG_NAMES.map((n) => path.resolve(process.cwd(), n)).find((f) => fs.existsSync(f));
  if (!found) return null;
  const dir = logDir || require("node:os").tmpdir();
  try {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `lean-vite.config-${publicPort}.mjs`);
    leanNote = path.join(dir, `lean-vite-${publicPort}.note`);
    fs.writeFileSync(leanNote, "");
    fs.writeFileSync(file, leanConfigSource(found, leanNote));
    return file;
  } catch {
    return null;
  }
}
let leanFile = null;

// ---------------------------------------------------------------- vite, and the private port it listens on
let innerPort = 0;
let child = null;
let ready = false;
let stopping = false;
let restarts = 0;
let startedAt = 0;
let leanReported = false;

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

function startVite() {
  ready = false;
  startedAt = Date.now();
  child = spawn(
    process.execPath,
    [viteBin, "dev", ...(leanFile ? ["--config", leanFile] : []), ...args, "--port", String(innerPort), "--host", "127.0.0.1", "--strictPort"],
    { stdio: "ignore", env: { ...process.env, NODE_OPTIONS: nodeOptionsFor(process.env.JOULZ_GUARD_NODE_OPTIONS) } },
  );
  const mine = child;
  mine.on("exit", (code, signal) => {
    if (mine !== child) return;
    ready = false;
    if (stopping) return finish(0);
    const lived = ((Date.now() - startedAt) / 1000).toFixed(1);
    if (restarts >= maxRestarts) {
      note(`vite stopped (code ${code}, signal ${signal}) after ${lived} s and has already been restarted ${restarts} time(s): giving up`);
      return finish(1);
    }
    restarts += 1;
    note(`DEV SERVER STOPPED (code ${code}, signal ${signal}) after ${lived} s: restarting it, restart ${restarts} of ${maxRestarts}; new connections wait until it answers`);
    setTimeout(startVite, 500);
  });
  probe(mine);
}

/** Marks vite ready once it accepts a connection on the private port (a cold server takes a while to open it). */
function probe(mine) {
  if (mine !== child || stopping) return;
  const s = net.connect(innerPort, "127.0.0.1");
  s.once("connect", async () => {
    s.destroy();
    if (mine !== child) return;
    const warmed = await warmUp(mine);
    if (mine !== child || stopping) return;
    note(`warm-up: ${warmed}`);
    ready = true;
    if (!leanReported && leanFile) {
      leanReported = true;
      let said = "";
      try {
        said = fs.readFileSync(leanNote, "utf8").trim().split("\n").pop() || "";
      } catch {
        /* none */
      }
      note(said && !said.startsWith("dropped 0") ? `lean dev server: import protection off (${said})` : `lean dev server: NOT applied (${said || "the wrapper config did not run"}); vite runs with its full plugins`);
    }
    if (restarts > 0) note(`vite answers again on its private port ${innerPort} (restart ${restarts}); ${held.length} held connection(s) released`);
    release();
  });
  s.once("error", () => {
    s.destroy();
    setTimeout(() => probe(mine), 250);
  });
}

// ---------------------------------------------------------------- the warm-up
const warmGame = process.env.JOULZ_VITE_WARM_GAME === undefined ? "wordsmith" : process.env.JOULZ_VITE_WARM_GAME;
const warmMs = (Number(process.env.JOULZ_VITE_WARM_S) || 420) * 1000;
let warmBrowser = null;

/** Opens the first game's intro, as the checks do, so the server has compiled what a first deal needs. Resolves to a sentence for the log. */
async function warmUp(mine) {
  if (!warmGame || warmGame === "off") return "warm-up off";
  let pw;
  try {
    pw = require(path.join(process.cwd(), "node_modules", "playwright"));
  } catch {
    return "no Playwright in this project: not warmed";
  }
  const started = Date.now();
  const left = () => Math.max(1000, warmMs - (Date.now() - started));
  try {
    const exe = process.env.PLAYWRIGHT_CHROMIUM;
    warmBrowser = await pw.chromium.launch(exe ? { executablePath: exe } : {});
    const context = await warmBrowser.newContext({ viewport: { width: 375, height: 667 } });
    const page = await context.newPage();
    const url = `http://127.0.0.1:${innerPort}/practice?game=${encodeURIComponent(warmGame)}`;
    let lastError = "";
    // vite may reload the page once while it optimises dependencies it has just found: try again
    for (let attempt = 1; attempt <= 3 && Date.now() - started < warmMs; attempt++) {
      if (mine !== child || stopping) return "stopped while warming";
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: left() });
        await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: left() });
        return `${warmGame}'s first deal ready after ${((Date.now() - started) / 1000).toFixed(1)} s`;
      } catch (e) {
        lastError = String((e && e.message) || e).split("\n")[0];
      }
    }
    return `NOT warmed after ${((Date.now() - started) / 1000).toFixed(1)} s (${lastError || "out of time"}); the check goes ahead cold`;
  } catch (e) {
    return `NOT warmed (${String((e && e.message) || e).split("\n")[0]})`;
  } finally {
    const b = warmBrowser;
    warmBrowser = null;
    if (b) await b.close().catch(() => {});
  }
}

// ---------------------------------------------------------------- the public port: pass-through, holding while vite is down
const held = [];
function pipeThrough(client) {
  const upstream = net.connect(innerPort, "127.0.0.1");
  let connected = false;
  upstream.once("connect", () => {
    connected = true;
    client.pipe(upstream);
    upstream.pipe(client);
    client.resume();
  });
  upstream.on("error", () => {
    if (!connected && !stopping) {
      // vite went away between the probe and this connection: wait for the restart instead of refusing
      ready = false;
      hold(client);
    } else client.destroy();
    upstream.destroy();
  });
  upstream.on("close", () => client.destroy());
  client.on("close", () => upstream.destroy());
  client.on("error", () => upstream.destroy());
}

function hold(client) {
  client.pause();
  const entry = { client, timer: setTimeout(() => {
    const i = held.indexOf(entry);
    if (i >= 0) held.splice(i, 1);
    client.destroy();
  }, holdMs) };
  client.once("close", () => {
    clearTimeout(entry.timer);
    const i = held.indexOf(entry);
    if (i >= 0) held.splice(i, 1);
  });
  held.push(entry);
}

function release() {
  for (const entry of held.splice(0)) {
    clearTimeout(entry.timer);
    if (!entry.client.destroyed) pipeThrough(entry.client);
  }
}

const server = net.createServer({ pauseOnConnect: true }, (client) => {
  if (ready) pipeThrough(client);
  else hold(client);
});

// ---------------------------------------------------------------- stopping
let finished = false;
function finish(code) {
  if (finished) return;
  finished = true;
  for (const entry of held.splice(0)) {
    clearTimeout(entry.timer);
    entry.client.destroy();
  }
  server.close();
  process.exit(code);
}
function stop() {
  stopping = true;
  if (warmBrowser) warmBrowser.close().catch(() => {});
  if (child && child.exitCode === null && child.signalCode === null) {
    child.kill("SIGTERM");
    setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        /* gone */
      }
      finish(0);
    }, 3000).unref();
  } else finish(0);
}
for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(sig, stop);
process.on("exit", () => {
  try {
    if (child && child.exitCode === null) child.kill("SIGKILL");
  } catch {
    /* gone */
  }
});
// A check that died without stopping its server leaves the guard with a new parent: go with it.
const parent = process.ppid;
setInterval(() => {
  if (process.ppid !== parent) stop();
}, 5000).unref();

// ---------------------------------------------------------------- go
(async () => {
  if (!Number.isInteger(publicPort) || publicPort <= 0) {
    // No --port to take over: nothing to guard, run vite as the check asked.
    const direct = spawn(process.execPath, [viteBin, "dev", ...viteArgs.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_OPTIONS: nodeOptionsFor(process.env.JOULZ_GUARD_NODE_OPTIONS) } });
    direct.on("exit", (code) => process.exit(code ?? 1));
    for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(sig, () => direct.kill(sig));
    return;
  }
  innerPort = await freePort();
  leanFile = writeLeanConfig();
  server.on("error", (e) => {
    // --strictPort: the check's port is taken, as vite itself would say
    note(`cannot listen on ${publicHost}:${publicPort}: ${e.message}`);
    finish(1);
  });
  server.listen(publicPort, publicHost, () => {
    note(`guarding vite dev for ${publicHost}:${publicPort} (private port ${innerPort}, heap cap ${heapMb ? heapMb + " MB" : "none"}, lean config ${leanFile ? "on" : "off"}, ${maxRestarts} restart(s) allowed)`);
    startVite();
  });
})();
