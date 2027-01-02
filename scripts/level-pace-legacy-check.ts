/**
 * level-pace-legacy-check: every older puzzle round deals and scores exactly as it did before the level pace (2 Jan 2027,
 * src/lib/duel/levelPace.ts). scripts/fixtures/level-pace-legacy.json.gz holds three deals at every level of every live
 * puzzle and about 12 answers each with their whole grade, recorded on the tree before (level-pace-legacy-record.ts).
 *   1. The stored puzzles and answers grade to the same whole result, byte for byte.
 *   2. With `preLevelPace` pinned, the same seed deals the same puzzle, byte for byte.
 *   3. With nothing pinned a game on the level pace deals `paceRev` 1, and no older deal carries it.
 * Run: bun scripts/level-pace-legacy-check.ts [game…] [--part=k/n]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { activeDealPins } from "../src/lib/duel/dealEra";
import { PACE_REV, paceOf, usesLevelPace } from "../src/lib/duel/levelPace";
import { LIVE_PUZZLES } from "./difficulty/measure";
import { dealAt } from "./level-tune";
import { LEGACY_CELLS, LEGACY_FIXTURE, LEGACY_SEEDS, dealBefore, gradeHash, type LegacyCase } from "./level-pace-legacy-lib";

const args = process.argv.slice(2);
const want = args.filter((a) => !a.startsWith("--"));
const [k, n] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const cases = JSON.parse(gunzipSync(readFileSync(LEGACY_FIXTURE)).toString("utf8")) as LegacyCase[];
let failed = 0;
const fail = (m: string) => { if (failed++ < 30) console.log(`FAIL ${m}`); };
if (cases.length !== LEGACY_CELLS.length * LEGACY_SEEDS.length) fail(`${cases.length} recorded deals, not ${LEGACY_CELLS.length * LEGACY_SEEDS.length}`);

// The simulated games' sims print a line when a log has no checkpoints; it says nothing about the grade.
console.warn = () => undefined;
for (const [i, type] of LIVE_PUZZLES.entries()) {
  if ((want.length && !want.includes(type)) || i % n !== k - 1) continue;
  const before = failed;
  const mine = cases.filter((c) => c.type === type);
  let answers = 0;
  for (const c of mine) {
    const at = `${type} ${c.level} deal ${c.n}`;
    for (const [j, a] of c.answers.entries()) {
      if (gradeHash(c.puzzle, a.answer, a.msLeft) !== a.grade) fail(`${at} answer ${j}: graded differently`);
      answers++;
    }
    if (JSON.stringify(dealBefore(type, c.level, c.n)) !== JSON.stringify(c.puzzle)) fail(`${at}: the pinned deal differs`);
    if (usesLevelPace(c.puzzle)) fail(`${at}: the recorded deal is on the level pace`);
    if (paceOf(type) && (dealAt(type, c.level, c.n) as { paceRev?: number }).paceRev !== PACE_REV) fail(`${at}: rooms deal no paceRev ${PACE_REV}`);
  }
  if (failed === before) console.log(`PASS ${type}: ${mine.length} pinned deals and ${answers} grades exactly as recorded${paceOf(type) ? `; rooms deal paceRev ${PACE_REV}` : ""}`);
}
if (activeDealPins().length) fail(`left pinned: ${activeDealPins().join(", ")}`);
console.log(failed ? `\nlevel-pace-legacy-check: FAIL (${failed})` : "\nlevel-pace-legacy-check: PASS");
process.exit(failed ? 1 : 0);
