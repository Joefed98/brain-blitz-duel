/**
 * Speed audit (Dec 2026), report only: the server's own start. Starts a fresh copy of the built node server
 * (.output, port 4593, the harness's REST stand-in from speed-env.ts), then times its first answers: the first page,
 * the first practice deal, the first grade and the first word check (requests captured by speed-server.ts --save),
 * each twice (cold, then warm). With SPEED_HOOK=1 a module hook records every server file loaded so far, so the code each first call
 * pulls in is measured in bytes. Node is not a Workers isolate: the bytes carry over, the times only roughly.
 *   bun scripts/audit-dec-2026/speed-cold.ts <captured.json> <rest url> [--runs=3]
 */
import { spawn } from "node:child_process";
import { readFileSync, statSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ANON_KEY, SERVICE_KEY } from "../server-fn-harness";

const [capFile, restUrl] = process.argv.slice(2);
const runs = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 3);
const cap = JSON.parse(readFileSync(capFile!, "utf8")) as { url: string; method: string; headers: Record<string, string>; body: string | null; name: string }[];
const pick = (n: string) => cap.find((c) => c.name === n);
const LOG = "/tmp/speed-cold-modules.log";
const HOOK = `data:text/javascript,${encodeURIComponent(`import { register } from "node:module"; register("data:text/javascript,${encodeURIComponent(`import { appendFileSync } from "node:fs"; export async function load(url, ctx, next) { if (url.startsWith("file:")) appendFileSync(${JSON.stringify(LOG)}, url + "\\n"); return next(url, ctx); }`)}");`)}`;
const loadedBytes = () => {
  if (!existsSync(LOG)) return { files: 0, bytes: 0 };
  const urls = [...new Set(readFileSync(LOG, "utf8").trim().split("\n"))].filter((u) => u.includes("/.output/server/"));
  return { files: urls.length, bytes: urls.reduce((a, u) => a + statSync(fileURLToPath(u)).size, 0) };
};
const MB = (b: number) => (b / 1048576).toFixed(1);
async function call(c: { url: string; method: string; headers: Record<string, string>; body: string | null } | undefined, label: string) {
  if (!c) return `${label}: not captured`;
  const url = c.url.replace(/^http:\/\/127\.0\.0\.1:4494/, "http://127.0.0.1:4593");
  const h = { ...c.headers };
  delete h["content-length"];
  const out: string[] = [];
  for (const k of ["cold", "warm"]) {
    const t0 = performance.now();
    const r = await fetch(url, { method: c.method, headers: h, body: c.body ?? undefined });
    await r.arrayBuffer();
    const l = loadedBytes();
    out.push(`${k} ${Math.round(performance.now() - t0)} ms (status ${r.status}; server code loaded so far ${l.files} files, ${MB(l.bytes)} MB)`);
  }
  return `${label}: ${out.join("; ")}`;
}
for (let i = 0; i < runs; i++) {
  if (existsSync(LOG)) rmSync(LOG);
  const t0 = performance.now();
  const proc = spawn("node", [...(process.env.SPEED_HOOK ? ["--import", HOOK] : []), ".output/server/index.mjs"], {
    stdio: "ignore",
    env: { ...process.env, PORT: "4593", HOST: "127.0.0.1", NITRO_PORT: "4593", NITRO_HOST: "127.0.0.1", SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, SUPABASE_URL: restUrl!, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, PRACTICE_SEAL_KEY: "" },
  });
  let up = 0;
  for (let k = 0; k < 400; k++) {
    try { await fetch("http://127.0.0.1:4593/favicon-32.png"); up = performance.now() - t0; break; } catch { await new Promise((r) => setTimeout(r, 25)); }
  }
  const l0 = loadedBytes();
  console.log(`run ${i + 1}: listening after ${Math.round(up)} ms (${l0.files} files, ${MB(l0.bytes)} MB loaded)`);
  console.log("  " + (await call({ url: "http://127.0.0.1:4494/practice", method: "GET", headers: {}, body: null }, "first page (/practice, server-drawn)")));
  if (process.argv.includes("--word-first")) console.log("  " + (await call(pick("practiceCheckWordFn"), "word check before any deal")));
  console.log("  " + (await call(pick("practiceGenerateFn"), "first practice deal")));
  console.log("  " + (await call(pick("practiceGradeFn"), "first practice grade")));
  console.log("  " + (await call(pick("practiceCheckWordFn"), "first word check")));
  console.log("  " + (await call(pick("practiceCheckMovesFn"), "first move check")));
  const rss = Number(readFileSync(`/proc/${proc.pid}/status`, "utf8").match(/VmRSS:\s+(\d+)/)?.[1] ?? 0);
  console.log(`  memory (RSS) after these: ${Math.round(rss / 1024)} MB`);
  proc.kill("SIGKILL");
  await new Promise((r) => setTimeout(r, 800));
}
let total = 0;
if (existsSync(LOG)) for (const f of readFileSync(LOG, "utf8").trim().split("\n")) void f;
void total; void writeFileSync;
