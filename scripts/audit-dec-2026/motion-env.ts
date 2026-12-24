/**
 * Motion audit (Dec 2026), report only. Starts the capture environment and keeps it up (after the speed lane's
 * speed-env.ts, without its gzip): the server-fn harness's local PostgreSQL (every migration) and its PostgREST /
 * GoTrue stand-in; the production build (.output, NITRO_PRESET=node-server, built with
 * VITE_SUPABASE_URL=http://127.0.0.1:4494 and the harness's ANON_KEY) on 4493; and a proxy on 4494 that sends
 * /rest/v1 and /auth/v1 to the stand-in and refuses /realtime. Nothing here talks to joulz.uk.
 *   bun scripts/audit-dec-2026/motion-env.ts
 */
import { spawn } from "node:child_process";
import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer } from "../server-fn-harness";

const SERVER_PORT = 4493;
const PROXY_PORT = 4494;
const db = startLocalDb("motion-audit-");
if (db.failed) throw new Error(`migrations: ${db.failed.file}: ${db.failed.error}`);
const rest = await startRestServer(db.socketDir);
console.log(`db up, ${db.applied.length} migrations; rest ${rest.url}`);
const server = spawn("node", [".output/server/index.mjs"], {
  stdio: ["ignore", "inherit", "inherit"],
  env: {
    ...process.env,
    PORT: String(SERVER_PORT), HOST: "127.0.0.1", NITRO_PORT: String(SERVER_PORT), NITRO_HOST: "127.0.0.1",
    SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, PRACTICE_SEAL_KEY: "",
  },
});
Bun.serve({
  port: PROXY_PORT,
  hostname: "127.0.0.1",
  idleTimeout: 120,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/realtime/")) return new Response("no realtime here", { status: 404 });
    const toRest = url.pathname.startsWith("/rest/v1") || url.pathname.startsWith("/auth/v1");
    const target = toRest ? `${rest.url}${url.pathname}${url.search}` : `http://127.0.0.1:${SERVER_PORT}${url.pathname}${url.search}`;
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("accept-encoding");
    if (!headers.get("cf-connecting-ip")) headers.set("cf-connecting-ip", `198.51.100.${(Math.random() * 250) | 0}`);
    const response = await fetch(target, {
      method: request.method, headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
      redirect: "manual",
    });
    const out = new Headers(response.headers);
    out.delete("content-encoding");
    out.delete("content-length");
    return new Response(await response.arrayBuffer(), { status: response.status, headers: out });
  },
});
console.log(`proxy http://127.0.0.1:${PROXY_PORT}`);
const stop = async () => { server.kill(); await rest.stop(); db.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
