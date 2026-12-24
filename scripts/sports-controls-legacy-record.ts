/**
 * Records sports-controls-legacy-check's runs (23 Dec 2026, the new controls for Puck Rush, Home Run, Crazy Golf and Cue
 * Ball). Run on the gameplay batch (3d55db2c8) BEFORE their new stamps: fresh deals at every level on the stamps the batch
 * dealt then (puckRev 2, homerunRev 8, golfRev 6, poolRev 8), each played untouched, by seeded wild inputs and by the
 * game's own proved run, with the grade the batch gave it. The check regrades every case. The older stamps are held by
 * sports-six-legacy-check.
 *
 *   bun scripts/sports-controls-legacy-record.ts [out=scripts/fixtures/sports-controls-dec-2026-legacy.json.gz]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { inputAt, recordInput, type ArcadeGame, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeSportsRun, SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { homerunCheckpoint, homerunGameFor } from "../src/lib/arcade/homerun";
import { encodeHomerunRun } from "../src/lib/duel/homerun";
import { minigolfCheckpoint, minigolfGameFor } from "../src/lib/arcade/minigolf";
import { encodeMinigolfRun, minigolfGameForPuzzle } from "../src/lib/duel/minigolf";
import { poolCheckpoint, poolGameForPuzzle, POOL_AIM, type PoolState } from "../src/lib/arcade/pool";
import { encodePoolRun } from "../src/lib/duel/pool";
import { prCheckpoint, puckRushGameFor, PR_CHECKPOINT_INTERVAL } from "../src/lib/arcade/puckrush";
import { encodePuckRushRun } from "../src/lib/duel/puckrush";
import { partsOf, type SportsSixCase } from "./sports-six-legacy-record";

export const SPORTS_CONTROLS = ["puckrush", "homerun", "minigolf", "pool"] as const satisfies readonly PuzzleType[];
/** The stamp field and the revision each game was dealt on when the runs were recorded. */
export const RECORDED: Record<(typeof SPORTS_CONTROLS)[number], { field: string; rev: number }> = {
  puckrush: { field: "puckRev", rev: 2 }, homerun: { field: "homerunRev", rev: 8 }, minigolf: { field: "golfRev", rev: 6 }, pool: { field: "poolRev", rev: 8 },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kit = { game: ArcadeGame<any, ArcadeInputEvent | null>; checkpoint: (s: any) => any; interval: number; encode: (r: any) => string };
function kitOf(p: any): Kit {
  switch (p.type) {
    case "homerun":
      return { game: homerunGameFor(p.homerunRev, p.level), checkpoint: homerunCheckpoint, interval: 60, encode: encodeHomerunRun };
    case "minigolf":
      return { game: minigolfGameForPuzzle(p), checkpoint: minigolfCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: encodeMinigolfRun };
    case "pool":
      return { game: poolGameForPuzzle(p), checkpoint: poolCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: encodePoolRun };
    default:
      return { game: puckRushGameFor(p.level, p.puckRev), checkpoint: prCheckpoint, interval: PR_CHECKPOINT_INTERVAL, encode: encodePuckRushRun };
  }
}
function rng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
function play(puzzle: any, next: (s: any, t: number) => ArcadeInputEvent | null): string {
  const k = kitOf(puzzle);
  let s = k.game.init(puzzle.seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  while (!k.game.isOver(s) && s.tick < k.game.runTicks + 600) {
    const t = s.tick + 1;
    const e = next(s, t);
    if (e) recordInput(events, e, k.game.inputRanges!);
    s = k.game.step(s, inputAt(events, t));
    if (s.tick % k.interval === 0) checkpoints.push(k.checkpoint(s));
  }
  return k.encode({ seed: puzzle.seed, claimedScore: k.game.score(s), events, endTick: s.tick, checkpoints });
}
/** Seeded inputs inside the game's ranges, every 10–90 ticks. */
function wild(puzzle: any, seed: number): string {
  const r = rng(seed);
  const ranges = kitOf(puzzle).game.inputRanges!;
  let at = 60 + r(60);
  return play(puzzle, (s, t) => {
    if (t < at) return null;
    if (puzzle.type === "pool" && (s as PoolState).phase !== POOL_AIM) return null;
    at = t + 10 + r(80);
    const g = ranges[r(ranges.length)]!;
    const pick = (b: readonly [number, number]) => b[0] + r(b[1] - b[0] + 1);
    return { t, k: g.k, a: pick(g.a), b: pick(g.b), c: pick(g.c), d: pick(g.d) };
  });
}
/** The game's own proved run of a dealt puzzle (its stored score 200). */
async function proved(puzzle: any): Promise<string> {
  const level = puzzle.level ?? "normal";
  switch (puzzle.type) {
    case "puckrush":
      return (await import("./puckrush-oracle")).puckRushOracleRun(puzzle.seed, level, puzzle.puckRev).raw;
    case "homerun": {
      const { oracleRunV8 } = await import("./homerun-v8-oracle");
      const { rawV8 } = await import("./homerun-v8-deal");
      return rawV8(puzzle.seed, oracleRunV8(puzzle.seed, level, puzzle.seed % 2 ? "power" : "contact").events, level);
    }
    case "minigolf": {
      const { playCourseV6, WITNESS_FILE_V6 } = await import("./minigolf-holes-bank-v6");
      const run = playCourseV6(puzzle.holes, puzzle.pars, level, JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")));
      return encodeSportsRun({ seed: puzzle.seed, claimedScore: minigolfGameFor(puzzle.pars, 6, { holes: puzzle.holes, level }).score(run.state), events: run.events, endTick: run.state.tick, checkpoints: run.checkpoints });
    }
    default: {
      const { playV8, POOL_WITNESS_V8 } = await import("./pool-bank-v8");
      const shots = (JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>)[`${level}:${puzzle.seed}`]!;
      return playV8(puzzle.seed, shots.map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! })), level).raw;
    }
  }
}

if (import.meta.main) {
  const out = process.argv[2] ?? "scripts/fixtures/sports-controls-dec-2026-legacy.json.gz";
  const cases: SportsSixCase[] = [];
  const add = (source: string, puzzle: PuzzleData, answer: string) => {
    const g = gradeAnswer(puzzle, answer, 0);
    cases.push({ type: puzzle.type, source, puzzle, answer, ms: 0, score: g.score, isCorrect: g.isCorrect, parts: partsOf(g.extra) });
  };
  for (const type of SPORTS_CONTROLS) {
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      for (let s = 0; s < 4; s++) {
        const seed = 23120 + s * 37 + level.length;
        const puzzle = withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, level })) as any;
        if (puzzle[RECORDED[type].field] !== RECORDED[type].rev) throw new Error(`${type} is not dealt on ${RECORDED[type].field} ${RECORDED[type].rev}`);
        if (s === 0) add(`deal:${level}`, puzzle, "");
        add(`wild:${level}`, puzzle, wild(puzzle, seed * 7));
        if (s < 3) add(`proved:${level}`, puzzle, await proved(puzzle));
      }
    }
    const mine = cases.filter((c) => c.type === type);
    console.log(type, mine.length, "cases; scores over 0:", mine.filter((c) => c.score > 0).length, "200s:", mine.filter((c) => c.score === 200).length);
  }
  writeFileSync(out, gzipSync(JSON.stringify(cases)));
  console.log(`${cases.length} cases → ${out}`);
}
