/**
 * Speed audit (Dec 2026), report only: every request one first open makes, grouped and timed.
 *   bun scripts/audit-dec-2026/speed-requests.ts <path> [--wait=8000] [--json=<file>]
 */
import { writeFileSync } from "node:fs";
import { closeBrowser, kb, newSession, ORIGIN, PHONE_M, sleep } from "./speed-lib";
const path = process.argv[2] ?? "/";
const wait = Number(process.argv.find((a) => a.startsWith("--wait="))?.slice(7) ?? 8000);
const s = await newSession({ device: PHONE_M });
await s.page.goto(`${ORIGIN}${path}`, { waitUntil: "commit" });
await sleep(wait);
const log = s.requestsLog;
const t0 = Math.min(...log.map((r) => r.start));
const groups: Record<string, { n: number; kb: number; firstMs: number; lastMs: number }> = {};
for (const r of log) {
  const u = new URL(r.url);
  const g = u.pathname.startsWith("/assets/") ? `assets ${u.pathname.split(".").pop()}` : u.pathname.startsWith("/_serverFn") ? "serverFn" : `/${u.pathname.split("/")[1]}`;
  const x = (groups[g] ??= { n: 0, kb: 0, firstMs: 1e9, lastMs: 0 });
  x.n++;
  x.kb += r.size / 1024;
  x.firstMs = Math.min(x.firstMs, Math.round((r.start - t0) * 1000));
  x.lastMs = Math.max(x.lastMs, Math.round((r.end - t0) * 1000));
}
console.log(path, "total", log.length, "req", kb(log.reduce((a, r) => a + r.size, 0)), "KB");
for (const [g, x] of Object.entries(groups).sort((a, b) => b[1].kb - a[1].kb)) console.log(`  ${g.padEnd(22)} ${String(x.n).padStart(4)} req ${String(Math.round(x.kb)).padStart(6)} KB  ${x.firstMs}–${x.lastMs} ms`);
const big = [...log].sort((a, b) => b.size - a.size).slice(0, 15);
for (const r of big) console.log(`    ${kb(r.size)} KB ${Math.round((r.start - t0) * 1000)}ms ${r.url.replace(ORIGIN, "").slice(0, 90)}`);
const fn = process.argv.find((a) => a.startsWith("--json="))?.slice(7);
if (fn) writeFileSync(fn, JSON.stringify(log.map((r) => ({ ...r, start: Math.round((r.start - t0) * 1000), end: Math.round((r.end - t0) * 1000) })), null, 0));
await s.ctx.close();
await closeBrowser();
