/**
 * Records the legacy fixture for attention-play-check (the Attention gameplay build, 22 Dec 2026): the seven
 * Attention games as rooms and practice dealt them before the build (every level), dealt and graded by the base tree.
 * Run it in a checkout of the base (it only uses APIs the base has):
 *
 *   bun scripts/attention-play-record.ts --out=<path>/scripts/fixtures/attention-play-legacy.json.gz
 *
 * Each deal is stored with its seed and level, so the check can prove that, with the build pinned off
 * (`pinPreAttentionPlay(true)`), the same seed deals the same puzzle; each case is a real answer as a phone sends it
 * graded at three times left. The answers: kit play and spam (Double Take, Labyrinth, Bomb Defusal, Matchmaker), seeded
 * tap logs (Common Ground), kit pick logs (Three Cups) and the planner's drag log whole and cut short (Landing Lights).
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { withSeededRandom } from "../src/lib/duel/random";
import { seededRng } from "../src/lib/duel/seededRng";
import { commonSymbol, encodeCommonGroundTaps, type CommonGroundPuzzleData, type CommonGroundTap } from "../src/lib/duel/commonGround";
import type { CupsPuzzleData } from "../src/lib/duel/cups";
import type { LandingPuzzleData } from "../src/lib/duel/landing";
import { dealLanding } from "../src/lib/arcade/landingDeal";
import { LL_RUN_TICKS } from "../src/lib/arcade/landing";
import { CUPS_KIT_LEVELS, cupsKitLog, cupsPerfectPicks } from "./cups-kits";
import { encodeCupsLog } from "../src/lib/duel/cups";
import { landingPhoneRun } from "./landing-run";
import { KITS } from "./puzzle-fairness/kits";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { sentAnswer } from "./standard-lib";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/attention-play-legacy.json.gz";
const GAMES: PuzzleType[] = ["spotdiff", "pairmatch", "maze", "bomb", "commonground", "cups", "landing"];
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const SEEDS = [22_001, 22_029, 22_057];

function groundLog(p: CommonGroundPuzzleData, seed: number, paceMs: number, wrongIn: number): string {
  const rng = seededRng(seed);
  const taps: CommonGroundTap[] = [];
  let t = 0;
  for (let i = 0; i + 1 < p.cards.length; i++) {
    t += Math.round(paceMs * (0.6 + 0.8 * rng.next()));
    const right = commonSymbol(p.cards[i]!, p.cards[i + 1]!);
    if (wrongIn && rng.below(wrongIn) === 0) {
      taps.push({ s: p.cards[i]!.find((s) => s !== right)!, t });
      // One tap inside the lock, then on.
      taps.push({ s: right, t: t + 300 });
      t += 900;
    }
    if (t > p.timeLimitMs) break;
    taps.push({ s: right, t });
  }
  return encodeCommonGroundTaps(taps);
}

function answersFor(type: PuzzleType, level: string, seed: number, puzzle: PuzzleData): string[] {
  if (type === "commonground") {
    const p = puzzle as unknown as CommonGroundPuzzleData;
    return [groundLog(p, seed, 1_200, 0), groundLog(p, seed, 2_000, 9), groundLog(p, seed, 3_200, 4), groundLog(p, seed, 7_000, 2)];
  }
  if (type === "cups") {
    const p = puzzle as unknown as CupsPuzzleData;
    return [...CUPS_KIT_LEVELS.map((k) => cupsKitLog(p, k, seed)), encodeCupsLog(cupsPerfectPicks(p, 300))];
  }
  if (type === "landing") {
    const p = puzzle as unknown as LandingPuzzleData;
    const events = dealLanding(p.seed, (p.level ?? "normal") as never).events;
    return [landingPhoneRun(p, events).answer, landingPhoneRun(p, events, { stopAt: LL_RUN_TICKS / 2 }).answer, landingPhoneRun(p, events, { stopAt: LL_RUN_TICKS / 5 }).answer, landingPhoneRun(p, []).answer];
  }
  const kit = KITS[type]!;
  const limit = puzzleTimeLimitMs(puzzle);
  const answers: string[] = [];
  for (const skill of ["average", "good", "near"] as const) {
    const steps = kit.play(puzzle, makeRng(hashText(`attn-g:${type}:${level}:${seed}:${skill}`)), SKILLS[skill], limit).steps.map((s) => ({ answer: s.answer, atMs: s.atMs }));
    const stride = Math.max(1, Math.floor(steps.length / 4));
    for (let i = stride; i <= steps.length; i += stride) answers.push(sentAnswer(puzzle, steps.slice(0, i)));
    if (steps.length) answers.push(sentAnswer(puzzle, steps));
  }
  answers.push(...kit.spam(puzzle, makeRng(hashText(`attn-g:${type}:${level}:${seed}:spam`)), limit).map((s) => s.answer));
  return answers;
}

interface Deal { type: PuzzleType; level: string; seed: number; puzzle: PuzzleData }
const deals: Deal[] = [];
const cases: { d: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[] = [];
for (const type of GAMES) {
  for (const level of LEVELS) {
    for (const seed of SEEDS) {
      const ctx = level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level };
      const puzzle = withSeededRandom(seed, () => generatePuzzle(type, ctx as never));
      const index = deals.push({ type, level, seed, puzzle }) - 1;
      const limit = puzzleTimeLimitMs(puzzle);
      for (const answer of new Set([...answersFor(type, level, seed, puzzle), ""])) {
        for (const msLeft of [0, Math.round(limit * 0.4), limit - 8_000]) {
          const g = gradeAnswer(puzzle, answer, msLeft);
          cases.push({ d: index, answer, msLeft, score: g.score, correct: g.isCorrect, extra: g.extra ?? null });
        }
      }
    }
  }
  console.log(`${type}: ${cases.filter((c) => deals[c.d]!.type === type).length} cases, scores ${Math.min(...cases.filter((c) => deals[c.d]!.type === type).map((c) => c.score))}–${Math.max(...cases.filter((c) => deals[c.d]!.type === type).map((c) => c.score))}`);
}
writeFileSync(out, gzipSync(JSON.stringify({ deals, cases })));
console.log(`${deals.length} deals, ${cases.length} cases → ${out}`);
