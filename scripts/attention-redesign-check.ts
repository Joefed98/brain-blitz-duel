/**
 * The Attention redesign (14 Dec 2026, attentionRedesign.ts): every older stamp deals and grades exactly as the base tree
 * did, and each game's new stamp keeps its rules.
 *
 *   1. Legacy (scripts/fixtures/attention-redesign-legacy.json.gz, recorded on the base by attention-redesign-record.ts):
 *      with the redesign pinned off, every seed and level deals the same puzzle; every recorded answer grades to the same
 *      score, verdict and stored extra.
 *   2. Live deals carry the new stamps at every level.
 *   3. Each game's rules on its new stamp (sections per game).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { PAIR_PREVIEW_MS, PAIR_REV_PREVIEW, pairPreviewMs, pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
import { joinPairGoldTime } from "../src/lib/duel/depth/matchmaker";
import { pairSweep } from "../src/lib/duel/pairSweep";
import { encodePairFlips } from "../src/lib/duel/pairmatch";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PairPuzzleData, PuzzleData, PuzzleType } from "../src/lib/duel/types";

const failures: string[] = [];
const fail = (m: string) => {
  failures.push(m);
  console.log(`FAIL ${m}`);
};
const norm = (v: unknown) => JSON.stringify(v ?? null);

interface Fixture {
  deals: { type: PuzzleType; level: string; seed: number; puzzle: PuzzleData }[];
  cases: { d: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[];
}
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/attention-redesign-legacy.json.gz")).toString()) as Fixture;
const dealAt = (type: PuzzleType, level: string, seed: number): PuzzleData =>
  withSeededRandom(seed, () => generatePuzzle(type, (level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level }) as never));

// 1. Legacy deals and grades.
const prev = pinPreAttentionRedesign(true);
let sameDeals = 0;
try {
  for (const d of fixture.deals) {
    const again = dealAt(d.type, d.level, d.seed);
    if (norm(again) !== norm(d.puzzle)) fail(`${d.type} ${d.level} seed ${d.seed}: the pinned deal differs from the base's`);
    else sameDeals++;
  }
} finally {
  pinPreAttentionRedesign(prev);
}
let sameGrades = 0;
for (const c of fixture.cases) {
  const d = fixture.deals[c.d]!;
  const g = gradeAnswer(d.puzzle, c.answer, c.msLeft);
  if (g.score !== c.score || g.isCorrect !== c.correct || norm(JSON.parse(norm(g.extra))) !== norm(c.extra))
    fail(`${d.type} ${d.level} seed ${d.seed} answer ${c.answer.slice(0, 40)} at ${c.msLeft}: ${g.score}/${g.isCorrect}, base ${c.score}/${c.correct}`);
  else sameGrades++;
}
console.log(`legacy: ${sameDeals}/${fixture.deals.length} deals and ${sameGrades}/${fixture.cases.length} grades as the base`);

// 2. Live deals carry the new stamps.
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
for (const level of LEVELS)
  for (const seed of [3, 41]) {
    const p = dealAt("pairmatch", level, seed) as PairPuzzleData;
    if (p.pairRev !== PAIR_REV_PREVIEW) fail(`pairmatch ${level} seed ${seed}: pairRev ${p.pairRev}, want ${PAIR_REV_PREVIEW}`);
    if (pairPreviewMs(p) !== PAIR_PREVIEW_MS) fail(`pairmatch ${level}: preview ${pairPreviewMs(p)}`);
  }

// 3a. Matchmaker pairRev 5: the clock runs through the preview, so the speed and the gold window are 3 s later.
for (const level of LEVELS) {
  const p = dealAt("pairmatch", level, 77) as PairPuzzleData;
  const old = { ...p, pairRev: PAIR_REV_PREVIEW - 1 } as PairPuzzleData;
  const limit = puzzleTimeLimitMs(p);
  const sweep = pairSweep(p.cards, p.gold);
  const flips = encodePairFlips(sweep.flips);
  // Never below the stamp before for the same answer at the same time, and above it between the two full-bys.
  let above = false;
  for (let left = 0; left <= limit; left += 2_500) {
    const answer = joinPairGoldTime(flips, sweep.goldMs !== null ? 31_000 : null);
    const a = gradeAnswer(p, answer, left).score;
    const b = gradeAnswer(old, answer, left).score;
    if (a < b) fail(`pairmatch ${level}: ${left} ms left scores ${a} on pairRev 5, ${b} on 4`);
    if (a > b) above = true;
  }
  if (!above) fail(`pairmatch ${level}: the preview never moved the speed or the gold window`);
  // The gold pair matched at 32 s: inside the window on pairRev 5 (30 s + 3 s), outside it on pairRev 4 (Normal).
  if (level === "normal" && p.gold) {
    const answer = joinPairGoldTime(flips, 32_000);
    const ga = gradeAnswer(p, answer, 20_000).extra as Record<string, unknown> | undefined;
    const gb = gradeAnswer(old, answer, 20_000).extra as Record<string, unknown> | undefined;
    if (!(Number(ga?.["goldPoints"]) > 0)) fail(`pairmatch normal: gold at 32 s should score on pairRev 5 (${norm(ga?.["goldPoints"])})`);
    if (Number(gb?.["goldPoints"]) > 0) fail(`pairmatch normal: gold at 32 s scored on pairRev 4`);
  }
}

if (failures.length) {
  console.log(`FAIL: ${failures.length} attention-redesign problem(s)`);
  process.exit(1);
}
console.log("PASS: attention-redesign: older stamps deal and grade as the base; Matchmaker pairRev 5's preview moves the speed and the gold window by 3 s");
