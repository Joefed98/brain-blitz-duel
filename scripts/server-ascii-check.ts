/**
 * server-ascii-check (24 Dec 2026, docs/build-dec-2026/server-cost-size.md): the build writes the server's modules with
 * no character past U+00FF, so V8 holds the Worker's code one byte a character (src/lib/build/asciiServerOutput.ts).
 *   1. the escaped program means the same: strings, templates, tagged templates, regular expressions (with and without
 *      the u flag), names and object keys evaluate to the same values;
 *   2. a source the escape could change (String.raw, a wide character after a backslash) is left alone;
 *   3. vite.config.ts runs it on the server output, after the prune;
 *   4. where a build is there (.output/server), no module in it is two bytes wide except the ones in 2.
 *
 *   bun scripts/server-ascii-check.ts
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { escapeWide } from "../src/lib/build/asciiServerOutput";

let passed = 0;
const failed: string[] = [];
const ok = (value: boolean, what: string) => {
  if (value) passed += 1;
  else failed.push(what);
};

const programs: [string, string][] = [
  ["a string", `"it’s 5 – 3 … “ok” 🎯 é £ ×"`],
  ["a single-quoted string with escapes", `'a\\n’\\u2019\\\\ ’'`],
  ["a template with a value in it", "(() => { const n = 3; return `${n} → ${`“${n}”`} 🟥`; })()"],
  ["a tagged template's cooked text", "((s, ...v) => [...s].join('|') + v)`a’${1}🎯`"],
  ["a regular expression", `"x’y–z".replace(/[’–]/g, "-")`],
  ["a u-flag regular expression with an emoji", `"a🎯b🟥".match(/[🎯🟥]/gu).length + "🎯".replace(/^🎯$/u, "hit")`],
  ["a name and a key", `(() => { const π = 3, o = { "→": π, ключ: 4 }; return o["→"] + o.ключ; })()`],
  ["both line separators in a string", `"a\u2028b\u2029c".length`],
];
for (const [what, source] of programs) {
  const escaped = escapeWide(source);
  ok(escaped !== null && !/[\u0100-\uffff]/.test(escaped), `${what}: nothing past U+00FF is left`);
  const run = (code: string) => JSON.stringify((0, eval)(code));
  ok(escaped !== null && run(escaped) === run(source), `${what}: the same value`);
}
ok(escapeWide(`"plain é £"`) === null, "a one-byte source is not touched");
ok(escapeWide("String.raw`’`") === null, "String.raw is left alone");
ok(escapeWide(`"\\’"`) === null, "a wide character after a backslash is left alone");

const vite = readFileSync("vite.config.ts", "utf8");
ok(vite.indexOf("asciiServerOutput(nitro.options.output.serverDir)") > vite.indexOf("pruneServerOutput(nitro.options.output.serverDir)"), "vite.config.ts escapes the server output, after the prune");

let built = 0;
const walk = (dir: string) => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, f.name);
    if (f.isDirectory()) walk(path);
    else if (/\.m?js$/.test(f.name)) {
      built += 1;
      ok(escapeWide(readFileSync(path, "utf8")) === null, `${path} is built one byte a character`);
    }
  }
};
if (existsSync(".output/server/index.mjs")) walk(".output/server");
else console.log("no build here: step 4 skipped (bun run build first)");

for (const f of failed.slice(0, 20)) console.log(`FAIL ${f}`);
console.log(`${failed.length ? "FAIL" : "PASS"} server-ascii-check: ${passed} passed, ${failed.length} failed (${built} built modules read)`);
if (failed.length) process.exit(1);
