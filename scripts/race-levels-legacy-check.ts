/**
 * race-levels-legacy-check: the races whose levels were made real on 2 Jan 2027 left every older round alone. Every round recorded
 * before a game's new stamp (scripts/fixtures/race-levels-legacy-<type>.json.gz, race-levels-legacy-record.ts: proved runs,
 * computer players of three strengths and wild thumbs, every level) grades to the identical result, whole.
 *
 *   bun scripts/race-levels-legacy-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeHash, type LegacyRun } from "./arcade-difficulty/legacy";

const dir = new URL("./fixtures/", import.meta.url);
const files = readdirSync(dir).filter((f) => /^race-levels-legacy-\w+\.json\.gz$/.test(f)).sort();
console.error = console.warn = () => {};
let fails = 0;
for (const f of files) {
  const runs = JSON.parse(gunzipSync(readFileSync(new URL(f, dir))).toString()) as LegacyRun[];
  const wrong = runs.filter((r) => gradeHash(r.puzzle, r.raw).hash !== r.hash);
  if (runs.length !== 80) console.log(`FAIL ${f}: ${runs.length} recorded rounds (expected 80)`);
  for (const r of wrong.slice(0, 10)) console.log(`FAIL ${r.type} ${r.level}: a stored round of ${r.score} now grades ${gradeHash(r.puzzle, r.raw).score}`);
  fails += wrong.length + (runs.length === 80 ? 0 : 1);
  console.log(`  ${f}: ${runs.length - wrong.length} of ${runs.length} rounds grade exactly as before`);
}
if (!files.length) fails++;
console.log(`${fails ? "FAIL" : "PASS"} race-levels-legacy-check: ${files.length} games`);
if (fails) process.exit(1);
