/**
 * minefield-blast-check (2 Jan 2027, docs/ranked-review-jan2): Minefield on the blast (minesRev 12 Easy, 13 Normal, 14 Hard,
 * 15 Expert), where a mine locks the board for 3 s and takes 15 points with no floor.
 *
 *  1. The rule: taps inside the lock do nothing, the first tap after it counts, each mine costs 15 cleared or not.
 *  2. Every dealt board is cleared by logic from its opening, and that play scores 200 through the server.
 *  3. Tapping doesn't pay: the player who opens every hidden square at 2, 5 and 10 taps a second, mines and all, scores far
 *     below a beginner who reads the numbers, at every level, graded by the server.
 *  4. Reading pays: beginner, good and master (the skill-band bot under the human limits, which sees only the board) step apart.
 *  5. Older rounds: with `preLevelPace` pinned rooms deal minesRev 8–11, whose mines still cost 5 and never lock.
 *
 *   bun scripts/minefield-blast-check.ts [deals=40]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { minesBoard, minesCleared, minesGeoFor, minesLockLeft, minesParts, minesSolve, minesweeperGameFor, MINES_BLAST_COST, MINES_HIDDEN, MINES_INPUT_TAP, MINES_LOCK_TICKS, MINES_MODE_REVEAL, type MinesState } from "../src/lib/arcade/minesweeper";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { MinesweeperPuzzleData, PuzzleData } from "../src/lib/duel/types";
import { LEVELS } from "../src/lib/levels/levels";
import { driveEvents } from "./arcade-skill-bands/bot";
import { bot } from "./arcade-skill-bands/bots/minesweeper";
import { Human } from "./arcade-skill-bands/human";
import { encodeOracle } from "./cards-board-oracles";
import { dealAt } from "./level-tune";
import { LIMITS } from "./pattern-logic-human";
import { makeRng } from "./puzzle-fairness/kit";

const DEALS = Number(process.argv[2] ?? 100);
let passed = 0;
let failed = 0;
const ok = (good: unknown, what: string) => {
  if (good) passed++;
  else {
    failed++;
    console.error(`FAIL ${what}`);
  }
};
const REV = { easy: 12, normal: 13, hard: 14, expert: 15 } as const;
type Dealt = MinesweeperPuzzleData & { minesRev: number };
const tap = (t: number, a: number): ArcadeInputEvent => ({ t, k: MINES_INPUT_TAP, a, b: MINES_MODE_REVEAL, c: 0, d: 0 });
const grade = (p: Dealt, events: ArcadeInputEvent[]) => gradeAnswer(p as unknown as PuzzleData, encodeOracle(p.seed, events, "minesweeper", p.minesRev), 0);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/* 1. */
{
  const game = minesweeperGameFor(REV.normal);
  const start = game.init(4242);
  const mines = start.mines.flatMap((m, c) => (m ? [c] : []));
  const safe = start.open.flatMap((v, c) => (v === MINES_HIDDEN && !start.mines[c] ? [c] : []));
  let s: MinesState = start;
  const hit = 10;
  for (let t = 1; t <= hit + MINES_LOCK_TICKS + 2; t++) {
    const before = s;
    s = game.step(s, t === hit ? tap(t, mines[0]!) : t > hit ? tap(t, safe[0]!) : null);
    if (t > hit && t < hit + MINES_LOCK_TICKS) ok(s.open === before.open && minesLockLeft(s, t) > 0, `tick ${t}: a tap inside the lock changes nothing`);
  }
  ok(s.hits === 1 && s.open[safe[0]!] !== MINES_HIDDEN && s.lastOpenTick === hit + MINES_LOCK_TICKS, "the first tap 3 s after the mine opens its square");
  const live = { ...start, acted: 1 };
  for (const hits of [0, 1, 2, 5, 16]) {
    const cleared = minesParts({ ...live, revealed: 144, clearedTick: 60, hits });
    ok(cleared.total === 200 - MINES_BLAST_COST * hits, `a clear at full speed with ${hits} hits: ${cleared.total}`);
    const open = minesParts({ ...live, revealed: 100, hits });
    ok(open.total === minesParts({ ...live, revealed: 100 }).total - MINES_BLAST_COST * hits, `uncleared with ${hits} hits: ${open.total}`);
  }
}

for (const level of LEVELS) {
  const rev = REV[level];
  const game = minesweeperGameFor(rev);
  const g = minesGeoFor(rev);
  const deals = Array.from({ length: DEALS }, (_, n) => dealAt("minesweeper", level, n) as unknown as Dealt);
  const scores: Record<string, number[]> = {};
  const note = (who: string, score: number) => void (scores[who] ??= []).push(score);
  deals.forEach((p, n) => {
    /* 2. */
    ok(p.minesRev === rev && puzzleTimeLimitMs(p as unknown as PuzzleData) === (g.runTicks / 60) * 1000 + 3000, `${level} ${n}: minesRev ${rev} on its own clock`);
    const board = minesBoard(p.seed, rev);
    const proof = minesSolve(board.mines, board.start, g.count, g);
    const route = proof.steps.slice(1).map((s) => s[0]!);
    const clean = grade(p, route.map((c, i) => tap(Math.max(i + 1, Math.floor((g.speedFullTicks * (i + 1)) / route.length)), c)));
    ok(proof.solved && clean.score === 200 && clean.isCorrect, `${level} ${n}: cleared by logic for 200 (${clean.score})`);
    /* 3. */
    for (const gap of [30, 12, 6]) {
      const rng = makeRng(n * 31 + gap);
      let next = 30;
      const { events } = driveEvents<MinesState>(game, (s, t) => {
        if (t < next) return null;
        next = t + gap;
        const hidden = s.open.flatMap((v, c) => (v === MINES_HIDDEN ? [c] : []));
        return hidden.length ? tap(t, hidden[rng.int(0, hidden.length - 1)]!) : null;
      }, game.init(p.seed));
      note(`taps${60 / gap}`, grade(p, events).score);
    }
    /* 4. */
    for (const [who, skill] of [["beginner", "average"], ["good", "good"], ["master", "near"]] as const) {
      const { events } = bot({ game, seed: p.seed, rev, human: new Human("minesweeper", p.seed, skill, LIMITS), fixes: true });
      note(who, grade(p, (events ?? []).filter((e) => e.t <= g.runTicks)).score);
    }
  });
  const m = Object.fromEntries(Object.entries(scores).map(([who, xs]) => [who, mean(xs)]));
  const taps = ["taps2", "taps5", "taps10"];
  console.log(`${level.padEnd(7)} ${Object.entries(m).map(([who, x]) => `${who} ${x.toFixed(0)} (most ${Math.max(...scores[who]!)})`).join("  ")}`);
  for (const t of taps) {
    ok(m[t]! <= m["beginner"]! - 60, `${level}: ${t} scores ${m[t]!.toFixed(0)}, at least 60 under a beginner who reads (${m["beginner"]!.toFixed(0)})`);
    const lucky = scores[t]!.filter((x) => x >= 150).length;
    ok(lucky <= DEALS * 0.03, `${level}: ${t} reaches a finish's 150 by luck on at most 3 deals in 100 (${lucky} of ${DEALS})`);
  }
  ok(m["good"]! >= m["beginner"]! + 8 && m["master"]! >= m["good"]! + 8, `${level}: beginner, good, master step apart (${["beginner", "good", "master"].map((w) => m[w]!.toFixed(0)).join(", ")})`);

  /* 5. */
  withDealOptions({ pins: ["preLevelPace"] }, () => {
    const old = dealAt("minesweeper", level, 1) as unknown as Dealt;
    ok(old.minesRev === rev - 4, `${level}: pinned to the older era, rooms deal minesRev ${rev - 4}`);
    const was = minesweeperGameFor(old.minesRev);
    let s = was.init(old.seed);
    const mines = s.mines.flatMap((v, c) => (v ? [c] : []));
    for (let t = 1; t <= 4; t++) s = was.step(s, tap(t, mines[t - 1]!));
    ok(s.hits === 4 && minesLockLeft(s, s.tick) === 0 && minesParts({ ...s, revealed: minesGeoFor(old.minesRev).cells - minesGeoFor(old.minesRev).count, clearedTick: 60 }).total === 180 && !minesCleared(s), `${level}: an older round's mines never lock and cost 5`);
  });
}
console.log(`minefield-blast-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
