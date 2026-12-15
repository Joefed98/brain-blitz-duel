/**
 * Load and safety audit (Dec 2026), a tool: lists every createServerFn in src/ with
 *   auth     require / optional / none (its middleware)
 *   input    validate (src/lib/validate.ts helpers) / hand (an inputValidator written by hand) / none
 *   limit    a rate limit seen in the handler or the server function it calls first (name match, so a hint)
 * The rate-limit column follows one level of calls into *.server.ts files by function name, so it is a
 * hint for review, never proof. bun scripts/audit-dec-2026/load-server-fns.ts [--csv]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const files = walk("src");
const text = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const LIMIT = /RateLimit|rateLimit|take_rate_limit|_LIMIT\b|withinIp|withinUser|takeLimit|limitHit/;
// function name -> body, for one level of follow-through into server modules
const bodies = new Map<string, string>();
for (const [f, src] of text) {
  if (!/\.server\.tsx?$/.test(f)) continue;
  const re = /export (?:async )?function (\w+)[^{]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) bodies.set(m[1], src.slice(m.index, m.index + 6000));
}
const rows: string[][] = [];
for (const [f, src] of text) {
  const re = /export const (\w+)\s*=\s*createServerFn/g;
  let m: RegExpExecArray | null;
  const starts: [string, number][] = [];
  while ((m = re.exec(src))) starts.push([m[1], m.index]);
  starts.forEach(([name, at], i) => {
    const block = src.slice(at, i + 1 < starts.length ? starts[i + 1][1] : src.length);
    const auth = /requireSupabaseAuth/.test(block) ? "require" : /optionalSupabaseAuth/.test(block) ? "optional" : "none";
    const validator = block.match(/\.(?:inputValidator|validator)\(([\s\S]{0,400})/);
    const input = !validator ? "none" : /\b(uuid|text|whole|oneOf|listOf|optional|record)\(/.test(validator[1]) || /validate/.test(validator[1]) ? "validate" : "hand";
    let limit = LIMIT.test(block) ? "yes" : "";
    if (!limit) {
      const handler = block.slice(block.indexOf(".handler"));
      for (const call of handler.matchAll(/\b(\w+)\(/g)) {
        const body = bodies.get(call[1]);
        if (body && LIMIT.test(body)) {
          limit = `via ${call[1]}`;
          break;
        }
      }
    }
    rows.push([f.replace(/^src\//, ""), name, auth, input, limit || "no"]);
  });
}
rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
if (process.argv.includes("--csv")) for (const r of rows) console.log(r.join(","));
const count = (i: number, v: string) => rows.filter((r) => (v === "*" ? true : r[i] === v)).length;
console.log(`\n${rows.length} server functions; auth require ${count(2, "require")}, optional ${count(2, "optional")}, none ${count(2, "none")}`);
console.log(`input: validate ${count(3, "validate")}, hand ${count(3, "hand")}, none ${count(3, "none")}`);
console.log(`limit seen: ${rows.filter((r) => r[4] !== "no").length}, none seen: ${count(4, "no")}`);
