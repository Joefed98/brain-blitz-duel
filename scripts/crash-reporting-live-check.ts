/**
 * crash-reporting-live-check (L2 of the load and safety audit, Dec 2026): switching crash reporting on needs only
 * Joe's Sentry DSN, and then the phone and the server both report, and an uptime monitor has an address to call.
 *
 * What it proves, against a stand-in Sentry (a local HTTP server that records every envelope; nothing leaves the
 * machine):
 * 1. Server (bun, the real modules): with the DSN set (a check stand-in for betaConfig's value), a database failure
 *    through the real dbError reaches the stand-in as one Sentry event tagged side "server" and where "db:…", the
 *    refused value left out; the same error again within ten minutes is not sent twice; at most MAX_PER_MINUTE a
 *    minute; with the DSN empty nothing is sent.
 * 2. Health (bun, on the harness's PostgreSQL and REST stand-in): /health answers 200 {ok, db: "ok"} with the
 *    database up, 503 "not_configured" with no keys and 503 "down" with the database gone; nothing else in the body.
 * 3. A real production build (vite build, Nitro's node-server preset into .output) with only VITE_SENTRY_DSN set to
 *    the stand-in: the built server answers GET /health with 200, and in headless Chromium an uncaught error and an
 *    unhandled rejection on the page each reach the stand-in as a Sentry envelope (exception, release, route tag) with
 *    no user id; and the built server bundle holds the server reporter.
 *
 * Needs the PostgreSQL 16 binaries and the pre-installed Chromium. ~1.5 min (the build is ~40 s).
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { SERVICE_KEY, ANON_KEY, postgresBin, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";
import { setCheckOverride } from "../src/lib/checkOverride";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ the stand-in Sentry */
interface Received {
  path: string;
  header: Record<string, unknown>;
  event: Record<string, unknown>;
}
const received: Received[] = [];
const sentry = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req) {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const text = await req.text();
    const [header, , event] = text.split("\n");
    try {
      received.push({ path: new URL(req.url).pathname, header: JSON.parse(header!), event: JSON.parse(event!) });
    } catch {
      /* a malformed envelope counts as nothing */
    }
    return new Response("{}", { headers: { ...cors, "content-type": "application/json" } });
  },
});
const DSN = `http://checkpublickey@127.0.0.1:${sentry.port}/42`;
const waitFor = async (pred: () => boolean, ms = 10_000) => {
  const end = Date.now() + ms;
  while (!pred() && Date.now() < end) await sleep(50);
  return pred();
};

let db: LocalDb | null = null;
let rest: RestServer | null = null;
let server: ChildProcess | null = null;
try {
  /* ---------------------------------------------------------------- 1. the server reporter */
  setCheckOverride("__DUELZ_BETA_CONFIG__", { SENTRY_DSN: DSN });
  const crash = await import("../src/lib/serverCrash.server");
  const { dbError } = await import("../src/lib/duel/dbError");
  crash.installServerCrashReporting();
  crash.resetServerCrash();
  const origError = console.error;
  console.error = () => undefined; // dbError logs every failure in full; quiet here
  try {
    dbError({ message: 'invalid input syntax for type uuid: "Bob Smith"', code: "22P02" }, "checkWhere");
    check(await waitFor(() => received.length === 1), `server: a database failure reaches Sentry (${received.length})`);
    const ev = received[0]?.event ?? {};
    const tags = (ev["tags"] ?? {}) as Record<string, string>;
    const value = JSON.stringify(ev["exception"] ?? "");
    check(tags["side"] === "server" && tags["where"] === "db:checkWhere", `server: tagged side and where (${JSON.stringify(tags)})`);
    check(value.includes("22P02") && !value.includes("Bob Smith"), "server: the refused value is left out of the report");
    check(received[0]?.path === "/api/42/envelope/", `server: sent to the DSN's envelope endpoint (${received[0]?.path})`);
    check(!JSON.stringify(ev).includes('"user"'), "server: no user in the event");

    dbError({ message: 'invalid input syntax for type uuid: "Bob Smith"', code: "22P02" }, "checkWhere");
    await sleep(300);
    check(received.length === 1, "server: the same failure again within ten minutes is not sent twice");
    for (let i = 0; i < crash.MAX_PER_MINUTE + 5; i++) dbError({ message: `failure ${i}`, code: "XX000" }, "flood");
    await waitFor(() => received.length >= crash.MAX_PER_MINUTE, 5000);
    await sleep(300);
    check(received.length === crash.MAX_PER_MINUTE, `server: at most ${crash.MAX_PER_MINUTE} a minute (${received.length})`);

    received.length = 0;
    crash.resetServerCrash();
    setCheckOverride("__DUELZ_BETA_CONFIG__", { SENTRY_DSN: "" });
    dbError({ message: "nothing to send", code: "XX000" }, "off");
    await sleep(300);
    check(received.length === 0, "server: with the DSN empty nothing is sent");
  } finally {
    console.error = origError;
    setCheckOverride("__DUELZ_BETA_CONFIG__", undefined);
  }

  /* ---------------------------------------------------------------- 2. /health on the harness */
  if (!postgresBin()) throw new Error("no PostgreSQL binaries");
  db = startLocalDb("crash-live-");
  if (db.failed) throw new Error(`migrations: ${db.failed.file}: ${db.failed.error}`);
  rest = await startRestServer(db.socketDir);
  const health = await import("../src/lib/health.server");
  const get = () => health.handleHealth(new Request("http://x/health"));
  const keys = { url: process.env["SUPABASE_URL"], role: process.env["SUPABASE_SERVICE_ROLE_KEY"] };
  delete process.env["SUPABASE_URL"];
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
  health.resetHealth();
  const none = await get();
  check(none.status === 503 && (await none.json()).db === "not_configured", "health: 503 not_configured with no database keys");
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  health.resetHealth();
  const up = await get();
  const upBody = (await up.json()) as Record<string, unknown>;
  check(up.status === 200 && upBody["ok"] === true && upBody["db"] === "ok", `health: 200 ok with the database up (${JSON.stringify(upBody)})`);
  check(Object.keys(upBody).sort().join(",") === "build,db,ok", "health: says nothing but ok, db and build");
  check(up.headers.get("cache-control") === "no-store", "health: never cached by a browser or CDN");
  await rest.stop();
  rest = null;
  const cachedUp = await get();
  check(cachedUp.status === 200, "health: the database answer is kept for its cache time");
  health.resetHealth();
  const down = await get();
  check(down.status === 503 && (await down.json()).db === "down", "health: 503 down with the database gone");
  if (keys.url) process.env["SUPABASE_URL"] = keys.url;
  else delete process.env["SUPABASE_URL"];
  if (keys.role) process.env["SUPABASE_SERVICE_ROLE_KEY"] = keys.role;
  else delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
  rest = await startRestServer(db.socketDir);

  /* ---------------------------------------------------------------- 3. a production build */
  const OUT = ".output";
  const built = spawnSync("bunx", ["vite", "build"], {
    stdio: ["ignore", "pipe", "pipe"],
    // The phone talks only to the harness (never the project in .env: process env wins over .env in Vite).
    env: {
      ...process.env,
      NITRO_PRESET: "node-server",
      VITE_SENTRY_DSN: DSN,
      VITE_SUPABASE_URL: rest.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
      VITE_SUPABASE_PROJECT_ID: "harness",
    },
    encoding: "utf8",
    timeout: 600_000,
  });
  if (built.status !== 0 || !existsSync(`${OUT}/server/index.mjs`)) {
    console.log(`${built.stdout?.slice(-2000) ?? ""}\n${built.stderr?.slice(-2000) ?? ""}`);
    throw new Error("production build failed");
  }
  const serverFiles = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? serverFiles(join(dir, f)) : [join(dir, f)]));
  const serverText = serverFiles(`${OUT}/server`).filter((f) => f.endsWith(".mjs")).map((f) => readFileSync(f, "utf8"));
  check(serverText.some((t) => t.includes(`127.0.0.1:${sentry.port}`)), "build: the server bundle carries the build's DSN");
  check(serverText.some((t) => t.includes("joulz-server")), "build: the server bundle holds the server reporter");

  const PORT = 47000 + Math.floor(Math.random() * 1000);
  server = spawn("node", [`${OUT}/server/index.mjs`], {
    stdio: "ignore",
    env: {
      ...process.env,
      PORT: String(PORT),
      HOST: "127.0.0.1",
      NITRO_PORT: String(PORT),
      NITRO_HOST: "127.0.0.1",
      SUPABASE_URL: rest.url,
      SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
      SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
    },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  let started = false;
  for (let i = 0; i < 60 && !started; i++) {
    try {
      started = (await fetch(`${origin}/health`)).status > 0;
    } catch {
      await sleep(500);
    }
  }
  if (!started) throw new Error("production server did not start");
  const live = await fetch(`${origin}/health`);
  const liveBody = (await live.json()) as Record<string, unknown>;
  check(live.status === 200 && liveBody["db"] === "ok", `build: GET /health answers 200 ok (${live.status} ${JSON.stringify(liveBody)})`);

  received.length = 0;
  const { chromium } = await import("playwright");
  const executablePath = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find(
    (p) => p && existsSync(p),
  );
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    // Nothing leaves the machine: every request to another host is refused.
    const offHost: string[] = [];
    await page.route("**/*", (route) => {
      const host = new URL(route.request().url()).hostname;
      if (host === "127.0.0.1" || host === "localhost") return route.continue();
      offHost.push(host);
      return route.abort();
    });
    await page.goto(`${origin}/`, { waitUntil: "load", timeout: 60_000 });
    await page.waitForTimeout(2500); // the root's effect starts the reporter after hydration
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error("crash-live-check: uncaught");
      }, 0);
      void Promise.reject(new Error("crash-live-check: rejection"));
    });
    const got = await waitFor(
      () =>
        received.some((r) => JSON.stringify(r.event).includes("crash-live-check: uncaught")) &&
        received.some((r) => JSON.stringify(r.event).includes("crash-live-check: rejection")),
      15_000,
    );
    check(got, `phone: an uncaught error and an unhandled rejection reach Sentry from the production build (${received.length})`);
    const phone = received.find((r) => JSON.stringify(r.event).includes("crash-live-check: uncaught"));
    const tags = (phone?.event["tags"] ?? {}) as Record<string, string>;
    check(tags["route"] === "/" && typeof tags["device"] === "string", `phone: tagged with route and device (${JSON.stringify(tags)})`);
    check(/^joulz@/.test(String(phone?.event["release"] ?? "")), `phone: the release is the build (${phone?.event["release"]})`);
    check(phone?.event["environment"] === "production", "phone: environment production");
    check(!!phone && !JSON.stringify(phone.event).includes('"user"'), "phone: no user in the event");
    check(phone?.header["dsn"] === DSN, "phone: the envelope names the build's DSN");
    console.log(`NOTE requests to other hosts refused: ${[...new Set(offHost)].join(", ") || "none"}`);
  } finally {
    await browser.close();
  }
} catch (error) {
  check(false, `crashed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
} finally {
  server?.kill();
  await rest?.stop();
  db?.stop();
  sentry.stop(true);
}

console.log(`crash-reporting-live-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: with only a Sentry DSN the phone and the server report errors, and /health answers an uptime monitor.");
process.exit(0);
