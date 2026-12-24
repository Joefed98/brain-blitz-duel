/**
 * Speed audit (Dec 2026), report only: each game's own code, what a game costs on top of the Games route
 * (/practice) once that route is loaded: its dynamic chunk and everything it imports statically that the route
 * did not already load. Raw from the build, gzip level 9.
 *   bun scripts/audit-dec-2026/speed-game-chunks.ts [--json]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const A = ".output/public/assets";
const files = readdirSync(A).filter((f) => f.endsWith(".js"));
const deps = new Map<string, string[]>();
for (const f of files) deps.set(f, [...readFileSync(join(A, f), "utf8").matchAll(/(?:\bfrom|\bimport)\s*["'`]\.\/([^"'`]+\.js)["'`]/g)].map((m) => m[1]!));
const closure = (start: string[]) => {
  const seen = new Set(start);
  const q = [...start];
  while (q.length) for (const d of deps.get(q.pop()!) ?? []) if (!seen.has(d)) { seen.add(d); q.push(d); }
  return seen;
};
const manifest = readFileSync(join(".output/server", readdirSync(".output/server").find((f) => f.startsWith("_tanstack-start-manifest"))!), "utf8");
const routeAssets = (id: string) => {
  const at = manifest.indexOf(id);
  const end = manifest.indexOf("filePath", at + 20);
  return [...manifest.slice(at, end).matchAll(/\/assets\/([A-Za-z0-9_.-]+\.js)/g)].map((m) => m[1]!);
};
const base = closure([...routeAssets("__root__:"), ...routeAssets('"/practice":')]);
const gp = files.find((f) => f.startsWith("GameParts-"))!;
const entries = [...readFileSync(join(A, gp), "utf8").matchAll(/([a-z0-9]+):\(\)=>[a-zA-Z_$]+\(\(\)=>import\(`\.\/([^`]+)`\)/g)].map((m) => [m[1]!, m[2]!] as const);
const gz = (f: string) => gzipSync(readFileSync(join(A, f)), { level: 9 }).length;
const rows = entries.map(([game, entry]) => {
  const extra = [...closure([entry])].filter((f) => !base.has(f));
  return { game, files: extra.length, rawKB: Math.round(extra.reduce((a, f) => a + readFileSync(join(A, f)).length, 0) / 1024), gzipKB: Math.round(extra.reduce((a, f) => a + gz(f), 0) / 1024) };
});
rows.sort((a, b) => b.gzipKB - a.gzipKB);
if (process.argv.includes("--json")) console.log(JSON.stringify(rows));
else for (const r of rows) console.log(r.game.padEnd(14), r.files, r.rawKB, r.gzipKB);
console.log("base (root + /practice) files", base.size);
