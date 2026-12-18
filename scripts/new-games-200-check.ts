/**
 * Crowns (queens) and Common Ground (commonground), 17 Dec 2026: every deal reaches 200 through the server's own
 * path, at every level. Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level,
 * the stored puzzle); its public half (secrets.ts `splitPuzzle`) is what the phone gets; the answer a flawless player
 * sends is built from that public half and the clock, never from the stored solution (Crowns: the one board meeting
 * every rule, found by the check's own solver from the public half), and the grade is `gradeAnswer` (the server's single
 * entry). A miss or a wrong tap then proves the score falls short of 200.
 *
 *   bun scripts/new-games-200-check.ts            40 room seeds a level (~10 s)
 *   CHECKS_FULL=1 bun scripts/new-games-200-check.ts   200 room seeds a level
 */
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { QUEENS_EMPTY, QUEENS_LEVELS, QUEENS_QUEEN, encodeQueens, type QueensPuzzleData } from "../src/lib/duel/queens";
import { queensSolutions } from "../src/lib/duel/queens.server";
import { encodeTimeline, type TimedDraft } from "../src/lib/duel/standard/timeline";
import {
  COMMON_GROUND_FASTEST_MS,
  COMMON_GROUND_LEVELS,
  commonSymbol,
  encodeCommonGroundTaps,
  type CommonGroundPuzzleData,
  type CommonGroundTap,
} from "../src/lib/duel/commonGround";
import type { PuzzleData } from "../src/lib/duel/types";

const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? 200 : 40;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const ROOM_SEEDS = Array.from({ length: SEEDS }, (_, i) => 0x51ed + i * 7919);

/* Crowns ---------------------------------------------------------------------- */
function crownsAnswer(p: QueensPuzzleData, crowns: readonly number[], gapMs: number): { answer: string; endMs: number } {
  const states = new Array<number>(p.size * p.size).fill(QUEENS_EMPTY);
  const drafts: TimedDraft[] = [];
  crowns.forEach((q, i) => {
    states[q] = QUEENS_QUEEN;
    drafts.push({ t: (i + 1) * gapMs, draft: encodeQueens(states) });
  });
  return { answer: drafts[drafts.length - 1]!.draft + encodeTimeline(drafts), endMs: crowns.length * gapMs };
}

for (const level of QUEENS_LEVELS) {
  let at200 = 0;
  let missBelow = 0;
  for (const seed of ROOM_SEEDS) {
    const stored = generatePuzzle("queens", { bankSeed: seed, level }) as QueensPuzzleData;
    const pub = splitPuzzle(stored as PuzzleData).pub as QueensPuzzleData;
    ok(stored.type === "queens" && (stored.level ?? "normal") === level, `queens ${level} seed ${seed}: dealt at its level`);
    ok(!("solution" in pub) || pub.solution === undefined, `queens ${level} seed ${seed}: the phone's half holds no solution`);
    // The flawless player's board: the one meeting every rule, from the public half alone.
    const sols = queensSolutions(pub.size, pub.perLine, pub.regions, 2);
    ok(sols.length === 1, `queens ${level} seed ${seed}: exactly one board meets the rules (${sols.length})`);
    const sol = sols[0] ?? [];
    // One crown a second: inside every level's full-speed time (Easy 5 crowns by 20 s … Expert 20 by 90 s).
    const run = crownsAnswer(pub, sol, 1000);
    const g = gradeAnswer(stored as PuzzleData, run.answer, stored.timeLimitMs - run.endMs);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `queens ${level} seed ${seed}: a flawless run scores 200 (got ${g.score})`);
    // One crown short: below 200.
    const short = crownsAnswer(pub, sol.slice(0, -1), 1000);
    const gs = gradeAnswer(stored as PuzzleData, short.answer, stored.timeLimitMs - short.endMs);
    if (gs.score < 200 && !gs.isCorrect) missBelow++;
    else ok(false, `queens ${level} seed ${seed}: one crown short scores below 200 (got ${gs.score})`);
  }
  ok(at200 === SEEDS, `queens ${level}: ${at200}/${SEEDS} room deals reach 200`);
  ok(missBelow === SEEDS, `queens ${level}: ${missBelow}/${SEEDS} one crown short stay below 200`);
  console.log(`  queens ${level}: ${at200}/${SEEDS} deals reach 200 through gradeAnswer`);
}

/* Common Ground ---------------------------------------------------------------- */
/** A flawless log: the shared picture of each pair, `gapMs` after the pair appears, `pairs` times. */
function groundLog(p: CommonGroundPuzzleData, pairs: number, gapMs: number, wrongAt = -1): CommonGroundTap[] {
  const taps: CommonGroundTap[] = [];
  let t = 0;
  for (let i = 0; i < pairs; i++) {
    t += gapMs;
    const a = p.cards[i]!;
    const b = p.cards[i + 1]!;
    if (i === wrongAt) {
      const wrong = a.find((s) => !b.includes(s))!;
      taps.push({ s: wrong, t });
      t += 900; // past the 0.8 s lock
    }
    taps.push({ s: commonSymbol(a, b), t });
  }
  return taps;
}

for (const level of COMMON_GROUND_LEVELS) {
  let at200 = 0;
  for (const seed of ROOM_SEEDS) {
    const stored = generatePuzzle("commonground", { bankSeed: seed, level }) as CommonGroundPuzzleData;
    const pub = splitPuzzle(stored as PuzzleData).pub as CommonGroundPuzzleData;
    ok(stored.type === "commonground" && (stored.level ?? "normal") === level, `commonground ${level} seed ${seed}: dealt at its level`);
    ok(JSON.stringify(pub.cards) === JSON.stringify(stored.cards), `commonground ${level} seed ${seed}: the phone holds the stored sequence`);
    // Flawless to the full count, a pair every 1.2 s (well inside 60 s at every level; above the 150 ms floor).
    const gap = Math.max(COMMON_GROUND_FASTEST_MS + 50, 1200);
    const log = groundLog(pub, pub.fullAt, gap);
    const end = log[log.length - 1]!.t;
    const answer = encodeCommonGroundTaps(log);
    const g = gradeAnswer(stored as PuzzleData, answer, stored.timeLimitMs - end, undefined, stored.timeLimitMs - end - 200);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `commonground ${level} seed ${seed}: a flawless run to ${pub.fullAt} pairs scores 200 (got ${g.score})`);
    // One pair short, and one wrong tap on the way: both below 200.
    const short = encodeCommonGroundTaps(groundLog(pub, pub.fullAt - 1, gap));
    const gs = gradeAnswer(stored as PuzzleData, short, 1000, undefined, 1000).score;
    ok(gs < 200 && gs <= 130, `commonground ${level} seed ${seed}: one pair short is below 200 and at most 130 (got ${gs})`);
    const slip = groundLog(pub, pub.fullAt, gap, 3);
    const gw = gradeAnswer(stored as PuzzleData, encodeCommonGroundTaps(slip), 1000, undefined, 1000);
    ok(gw.score < 200, `commonground ${level} seed ${seed}: one wrong tap is below 200 (got ${gw.score})`);
    // A log sent before its taps happened is cut at the receipt: the server never credits a tap from the future.
    const early = gradeAnswer(stored as PuzzleData, answer, stored.timeLimitMs - 5000, undefined, stored.timeLimitMs - 5000);
    ok(early.score < 200, `commonground ${level} seed ${seed}: taps after the receipt (plus 1.5 s) are not counted`);
  }
  ok(at200 === SEEDS, `commonground ${level}: ${at200}/${SEEDS} room deals reach 200`);
  console.log(`  commonground ${level}: ${at200}/${SEEDS} deals reach 200 through gradeAnswer`);
}

console.log(`\nnew-games-200-check: ${passed} passed, ${failed} failed`);
if (failed) {
  console.log("FAIL");
  process.exit(1);
}
