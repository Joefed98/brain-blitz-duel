/**
 * Speed audit (Dec 2026), report only: what each route's first load fetches before its first screen, from the
 * production build's TanStack Start manifest (the minified form perf-budget.ts no longer reads). Static imports
 * followed through the chunks; dynamic import() not followed. Raw from stat, gzip level 9.
 *   bun scripts/audit-dec-2026/speed-budget.ts [route…] [--json]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const OUT = ".output";
const src = readFileSync(join(OUT, "server", readdirSync(join(OUT, "server")).find((f) => f.startsWith("_tanstack-start-manifest"))!), "utf8");
const routes = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const json = process.argv.includes("--json");

function block(id: string): string {
  const key = /^[A-Za-z_]+$/.test(id) ? `${id}:{` : `"${id}":{`;
  let at = src.indexOf(key);
  if (at < 0) at = src.indexOf(`\`${id}\`:{`);
  if (at < 0) throw new Error(`no route ${id}`);
  let depth = 0;
  for (let i = src.indexOf("{", at); i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return src.slice(at, i + 1);
  }
  return src.slice(at);
}
const assets = (b: string) => [...b.matchAll(/\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)/g)].map((m) => m[0]);
function load(ids: string[]) {
  const wanted = new Set<string>();
  for (const id of ids) for (const a of assets(block(id))) wanted.add(a);
  const queue = [...wanted];
  while (queue.length) {
    const a = queue.pop()!;
    if (!a.endsWith(".js")) continue;
    const s = readFileSync(join(OUT, "public", a), "utf8");
    for (const m of s.matchAll(/(?:\bfrom|\bimport)\s*["'`](\.\/[^"'`]+\.js)["'`]/g)) {
      const d = `/assets/${m[1]!.slice(2)}`;
      if (!wanted.has(d)) { wanted.add(d); queue.push(d); }
    }
  }
  let raw = 0, gz = 0;
  const rows: [string, number, number][] = [];
  for (const a of wanted) {
    const buf = readFileSync(join(OUT, "public", a));
    const g = gzipSync(buf, { level: 9 }).length;
    raw += buf.length; gz += g; rows.push([a, buf.length, g]);
  }
  rows.sort((x, y) => y[2] - x[2]);
  return { files: wanted.size, raw, gz, rows };
}
const list = routes.length ? routes : ["/", "/practice", "/duel/$code", "/daily", "/more", "/shop", "/profile", "/tournaments", "/leaderboards", "/challenges"];
const out: Record<string, unknown> = {};
for (const r of list) {
  const l = load(["__root__", r]);
  out[r] = { files: l.files, rawKB: Math.round(l.raw / 1024), gzipKB: Math.round(l.gz / 1024), largest: l.rows.slice(0, 12).map(([a, r1, g]) => [a, Math.round(r1 / 1024), Math.round(g / 1024)]) };
}
const rootOnly = load(["__root__"]);
out.__rootOnly = { files: rootOnly.files, rawKB: Math.round(rootOnly.raw / 1024), gzipKB: Math.round(rootOnly.gz / 1024), largest: rootOnly.rows.slice(0, 25).map(([a, r1, g]) => [a, Math.round(r1 / 1024), Math.round(g / 1024)]) };
let allRaw = 0, allGz = 0, n = 0;
for (const f of readdirSync(join(OUT, "public", "assets"))) {
  if (!/\.(js|css)$/.test(f)) continue;
  const b = readFileSync(join(OUT, "public", "assets", f)); allRaw += b.length; allGz += gzipSync(b, { level: 9 }).length; n++;
}
out.__allClient = { files: n, rawKB: Math.round(allRaw / 1024), gzipKB: Math.round(allGz / 1024) };
if (json) console.log(JSON.stringify(out, null, 1));
else for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v));
void statSync;
