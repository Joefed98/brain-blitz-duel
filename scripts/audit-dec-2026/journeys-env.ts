/**
 * Journeys audit (Dec 2026), copied from the speed lane, report only. Starts the measuring environment and keeps it up:
 *   - the server-fn harness's local PostgreSQL (every migration) and its PostgREST / GoTrue stand-in;
 *   - the production build (.output, NITRO_PRESET=node-server, built with VITE_SUPABASE_URL=http://127.0.0.1:4494
 *     and VITE_SUPABASE_PUBLISHABLE_KEY=the harness's ANON_KEY, so the phone's own Supabase calls stay on this
 *     machine) on 4493;
 *   - a proxy on 4494 that gzips text as Cloudflare would (level 6), sends /rest/v1 and /auth/v1 to the stand-in,
 *     refuses /realtime, and answers GET /__speed/rest-log (the stand-in's request log: one row per database call).
 * Nothing here talks to joulz.uk or the live Supabase project.
 *   bun scripts/audit-dec-2026/speed-env.ts
 */
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";
import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer } from "../server-fn-harness";

const SERVER_PORT = 4493;
const PROXY_PORT = 4494;
const db = startLocalDb("journeys-audit-");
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
let slowMs = 0;
const TEXT = /text|javascript|json|css|svg|xml|webmanifest/;
Bun.serve({
  port: PROXY_PORT,
  hostname: "127.0.0.1",
  idleTimeout: 120,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/__speed/rest-log") return Response.json({ n: rest.log.length, log: rest.log.slice(Number(url.searchParams.get("from") ?? 0)) });
    if (url.pathname === "/__j/mail") return Response.json(rest.mail);
    if (url.pathname === "/__j/slow") { slowMs = Number(url.searchParams.get("ms") ?? 0); return Response.json({ slowMs }); }
    if (slowMs > 0 && (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/rest/v1"))) await new Promise((r) => setTimeout(r, slowMs));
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
    let body: ArrayBuffer | Uint8Array = await response.arrayBuffer();
    const type = out.get("content-type") ?? "";
    if (TEXT.test(type) && (request.headers.get("accept-encoding") ?? "").includes("gzip") && body.byteLength > 1024) {
      body = gzipSync(new Uint8Array(body), { level: 6 });
      out.set("content-encoding", "gzip");
    }
    if (url.pathname.startsWith("/assets/") && !out.has("cache-control")) out.set("cache-control", "public, max-age=31536000, immutable");
    return new Response(body, { status: response.status, headers: out });
  },
});
console.log(`proxy http://127.0.0.1:${PROXY_PORT}`);
const stop = async () => { server.kill(); await rest.stop(); db.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
