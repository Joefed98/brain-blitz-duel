/**
 * puzzles-b-legacy-check: older rounds of Blueprint, Heave, Pipeline, Turntable, Codebreaker and Trail deal and score
 * exactly as they did before Puzzles B (26 Dec 2026, src/lib/duel/puzzlesB.ts). scripts/fixtures/puzzles-b-legacy.json.gz
 * holds 16 deals a game (four seeds at each level) and the whole grade of about 11 answers each, recorded on the tree
 * before (puzzles-b-legacy-record.ts).
 *   1. The stored puzzles and answers grade to the same whole result, byte for byte.
 *   2. With `prePuzzlesB` pinned, the same seed deals the same puzzle, byte for byte.
 *   3. With nothing pinned each game deals its new stamp, one above the recorded one.
 * Run: bun scripts/puzzles-b-legacy-check.ts [game…]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { activeDealPins } from "../src/lib/duel/dealEra";
import { PUZZLES_B_STAMPS } from "../src/lib/duel/puzzlesB";
import { LEGACY_FIXTURE, LEGACY_LEVELS, LEGACY_SEEDS, LEGACY_TYPES, beforePuzzlesB, dealAt, type LegacyCase } from "./puzzles-b-legacy-lib";

const want = process.argv.slice(2).filter((a) => (LEGACY_TYPES as readonly string[]).includes(a));
const cases = JSON.parse(gunzipSync(readFileSync(LEGACY_FIXTURE)).toString("utf8")) as LegacyCase[];
let failed = 0;
const fail = (m: string) => { if (failed++ < 30) console.log(`FAIL ${m}`); };
if (cases.length !== LEGACY_TYPES.length * LEGACY_LEVELS.length * LEGACY_SEEDS.length) fail(`${cases.length} recorded deals`);

for (const type of LEGACY_TYPES) {
  if (want.length && !want.includes(type)) continue;
  const before = failed;
  const { key, from, rev } = PUZZLES_B_STAMPS[type];
  const mine = cases.filter((c) => c.type === type);
  let answers = 0;
  for (const c of mine) {
    const at = `${type} ${c.level} seed ${c.seed}`;
    const stamp = (p: unknown) => (p as Record<string, unknown>)[key];
    for (const a of c.answers) {
      const g = gradeAnswer(c.puzzle, a.answer, a.msLeft);
      if (JSON.stringify(g) !== JSON.stringify(a.graded)) fail(`${at} ${a.label}: graded differently (${g.score} against ${(a.graded as { score: number }).score})`);
      answers++;
    }
    if (JSON.stringify(beforePuzzlesB(() => dealAt(type, c.level, c.seed))) !== JSON.stringify(c.puzzle)) fail(`${at}: the pinned deal differs`);
    if (stamp(c.puzzle) !== from) fail(`${at}: recorded on ${key} ${String(stamp(c.puzzle))}`);
    if (stamp(dealAt(type, c.level, c.seed)) !== rev) fail(`${at}: rooms deal ${key} ${String(stamp(dealAt(type, c.level, c.seed)))}, not ${rev}`);
  }
  if (failed === before) console.log(`PASS ${type}: ${mine.length} pinned deals and ${answers} grades exactly as recorded on ${key} ${from}; rooms deal ${key} ${rev}`);
}
if (activeDealPins().length) fail(`left pinned: ${activeDealPins().join(", ")}`);
console.log(failed ? `\npuzzles-b-legacy-check: FAIL (${failed})` : "\npuzzles-b-legacy-check: PASS");
process.exit(failed ? 1 : 0);
