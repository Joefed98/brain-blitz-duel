/**
 * The room playthrough's stage (Dec 2026; docs/audit-dec24/room-playthrough.md): everything a room runs on, on this
 * machine. A throwaway PostgreSQL 16 with every migration, the server-fn harness's REST and Auth, a Realtime stand-in
 * (realtime.ts) and the app's own production build. Never a real database: it refuses to run beside service keys.
 *
 *   bun scripts/room-playthrough/stage.ts --build     builds .output first (~2 min), then serves
 *   bun scripts/room-playthrough/stage.ts             serves the .output already built
 *
 * It writes where everything is to `--state=<file>` and serves until it is stopped; run.ts plays rooms on it.
 */
import { spawn, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer } from "../server-fn-harness";
import { startRealtime } from "./realtime";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
/** The browser's Supabase address is baked into the build, so its port is fixed. */
const GATE_PORT = Number(arg("gate", "54321"));
const APP_PORT = Number(arg("app", "4400"));
const STATE = arg("state", "/tmp/room-playthrough.json");
const gateUrl = `http://127.0.0.1:${GATE_PORT}`;

for (const key of ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL"])
  if (process.env[key]) {
    console.log(`refusing to run: ${key} is set (this tool only ever uses its own throwaway database)`);
    process.exit(2);
  }

if (process.argv.includes("--build")) {
  const out = spawnSync("bunx", ["vite", "build"], {
    stdio: "inherit",
    env: { ...process.env, NITRO_PRESET: "node-server", VITE_SUPABASE_URL: gateUrl, VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY, NODE_OPTIONS: "--max-old-space-size=6144" },
  });
  if (out.status !== 0) process.exit(1);
}

const db = startLocalDb("room-playthrough-");
if (db.failed) {
  console.log(`migration ${db.failed.file}: ${db.failed.error}`);
  db.stop();
  process.exit(1);
}
const rest = await startRestServer(db.socketDir);
const realtime = await startRealtime(db.socketDir);
const gate = Bun.serve({
  port: GATE_PORT,
  hostname: "127.0.0.1",
  idleTimeout: 120,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async fetch(request: Request, server: any) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/realtime/v1/websocket")) return realtime.upgrade(request, server) ? undefined : new Response("no upgrade", { status: 400 });
    // The fault hunt's players read their own sign-up codes here (scripts/fault-hunt/first.ts); no email is ever sent.
    if (url.pathname === "/__mail") return Response.json([...rest.mail].reverse().find((m) => m.to === url.searchParams.get("to")) ?? null);
    const init: RequestInit = { method: request.method, headers: request.headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();
    return fetch(`${rest.url}${url.pathname}${url.search}`, init);
  },
  websocket: realtime.handlers,
} as never);

// --output=<folder>: serve a copy of a build, so the next one can be made meanwhile.
const app = spawn("node", [`${arg("output", ".output")}/server/index.mjs`], {
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, PORT: String(APP_PORT), HOST: "127.0.0.1", NITRO_PORT: String(APP_PORT), NITRO_HOST: "127.0.0.1", SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY },
});
const log = Bun.file(`${STATE}.app.log`).writer();
for (const stream of [app.stdout, app.stderr]) stream?.on("data", (d: Buffer) => (log.write(d), void log.flush()));

let up = false;
for (let i = 0; i < 120 && !up; i++) {
  up = await fetch(`http://127.0.0.1:${APP_PORT}/terms`).then((r) => r.ok, () => false);
  if (!up) await Bun.sleep(250);
}
const stop = async () => {
  app.kill("SIGKILL"); // it ignores a plain stop while pages hold connections, and was left running
  gate.stop(true);
  await realtime.stop();
  await rest.stop();
  db.stop();
  process.exit(0);
};
process.on("SIGTERM", () => void stop());
process.on("SIGINT", () => void stop());
if (!up) {
  console.log("the app did not start");
  await stop();
}
writeFileSync(STATE, JSON.stringify({ origin: `http://127.0.0.1:${APP_PORT}`, gateUrl, restUrl: rest.url, socketDir: db.socketDir, pid: process.pid }));
console.log(`stage up: app ${APP_PORT}, gate ${GATE_PORT}, ${db.applied.length} migrations`);
setInterval(() => {
  const errors = rest.log.filter((r) => r.status >= 400);
  console.log(JSON.stringify({ at: new Date().toISOString(), rest: rest.log.length, errors: errors.length, lastErrors: [...new Set(errors.slice(-40).map((e) => `${e.status} ${e.method} ${e.path.slice(0, 80)} ${(e.error ?? "").slice(0, 160)}`))].slice(-6), realtime: realtime.stats }));
}, 30_000);
