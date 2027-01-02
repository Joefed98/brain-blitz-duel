/**
 * Older rounds of the nine Logic games of the agreed build's second half (22 Dec 2026) deal and score exactly as they
 * did on main 73e2e2bc: scripts/fixtures/logic-agreed-b-legacy.json.gz holds 16 deals a game (four seeds at each level)
 * and every grade of ~15 answers each, recorded before any rule changed (logic-agreed-b-legacy-record.ts).
 *   1. The stored puzzles and answers grade to the same whole result, byte for byte.
 *   2. With the game's own pin set, the same seed deals the same puzzle, byte for byte.
 *   3. A game with an agreed stamp deals it now, one above the recorded one, and nothing stays pinned.
 * Run: bun scripts/logic-agreed-b-legacy-check.ts [game…]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { LEGACY_FIXTURE, LEGACY_TYPES, legacyDeal, legacyGrade, type LegacyDeal, type LegacyType } from "./logic-agreed-b-legacy-lib";
import { AGREED_PINS } from "../src/lib/duel/agreed/deals";
import { setDealPin, activeDealPins, type DealPin } from "../src/lib/duel/dealEra";
import type { PuzzleData } from "../src/lib/duel/types";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const STAMP: Record<LegacyType, string> = {
  tubes: "tubesRev", fillomino: "fillominoRev", fences: "fencesRev", tower: "towerRev", flood: "floodRev",
  queens: "queensRev", roundtrip: "roundTripRev", codebreaker: "codebreakerRev", balltrack: "btRev",
};
const want = process.argv.slice(2).filter((a) => (LEGACY_TYPES as readonly string[]).includes(a));
const deals = JSON.parse(gunzipSync(readFileSync(LEGACY_FIXTURE)).toString()) as LegacyDeal[];
let failed = 0;
const fail = (m: string) => (failed++ < 30 ? console.log(`  FAIL ${m}`) : undefined);
if (deals.length !== LEGACY_TYPES.length * 16) fail(`${deals.length} recorded deals`);

for (const type of LEGACY_TYPES) {
  if (want.length && !want.includes(type)) continue;
  const pin = (AGREED_PINS as Partial<Record<LegacyType, DealPin>>)[type];
  const mine = deals.filter((d) => d.type === type);
  let answers = 0;
  for (const d of mine) {
    const at = `${type} ${d.level} seed ${d.seed}`;
    for (const [i, a] of d.answers.entries()) {
      const g = legacyGrade(d.puzzle as PuzzleData, a);
      if (g.graded !== a.graded) fail(`${at} answer ${i}: scores ${g.score}, recorded ${a.score} (or its facts differ)`);
      answers++;
    }
    if (JSON.stringify(legacyDeal(type, d.level, d.seed, pin ? [pin] : [])) !== JSON.stringify(d.puzzle)) fail(`${at}: the old deal differs`);
    const was = (d.puzzle as Record<string, number>)[STAMP[type]]!;
    const now = (legacyDeal(type, d.level, d.seed, type === "codebreaker" ? ["prePuzzlesB"] : []) as unknown as Record<string, number>)[STAMP[type]];
    if (now !== was + (pin ? 1 : 0)) fail(`${at}: deals ${STAMP[type]} ${String(now)}, recorded ${was}`);
  }
  console.log(`  ${type}: ${mine.length} deals and ${answers} grades as recorded; deals ${STAMP[type]} ${pin ? "one up" : "unchanged"}`);
}
setDealPin("preLevelPace", false);
if (activeDealPins().length) fail(`left pinned: ${activeDealPins().join(", ")}`);
if (failed) {
  console.log(`FAIL logic-agreed-b-legacy: ${failed}`);
  process.exit(1);
}
console.log("PASS logic-agreed-b-legacy");
