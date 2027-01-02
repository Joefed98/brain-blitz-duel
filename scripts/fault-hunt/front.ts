/**
 * The fault hunt's front door: the stage's app server with its files compressed, as Cloudflare sends them (the Node server
 * sends them whole, which makes a slow phone look three times slower than it is). Passes everything else through.
 *   bun scripts/fault-hunt/front.ts --app=4400 --port=4410
 */
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const app = `http://127.0.0.1:${arg("app", "4400")}`;
const kept = new Map<string, { body: Uint8Array; headers: [string, string][] }>();
Bun.serve({
  port: Number(arg("port", "4410")),
  hostname: "127.0.0.1",
  idleTimeout: 120,
  async fetch(request) {
    const url = new URL(request.url);
    const key = `${url.pathname}${url.search}`;
    const held = request.method === "GET" ? kept.get(key) : undefined;
    if (held) return new Response(held.body, { headers: held.headers });
    const headers = new Headers(request.headers);
    headers.set("accept-encoding", "identity");
    const init: RequestInit = { method: request.method, headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();
    const answer = await fetch(`${app}${key}`, init);
    const type = answer.headers.get("content-type") ?? "";
    if (request.method === "HEAD" || answer.status !== 200 || !/javascript|json|css|html|svg|manifest/.test(type) || /x-ndjson|event-stream/.test(type)) return answer;
    const raw = new Uint8Array(await answer.arrayBuffer());
    const out = new Headers(answer.headers);
    out.delete("content-length");
    const file = url.pathname.startsWith("/assets/");
    const body = file ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : gzipSync(raw);
    out.set("content-encoding", file ? "br" : "gzip");
    if (file && request.method === "GET") kept.set(key, { body, headers: [...out] });
    return new Response(body, { status: answer.status, headers: out });
  },
});
console.log("front up");
