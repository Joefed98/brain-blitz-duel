/**
 * Tight Fit's round plumbing (tightFitRev 2, Dec 2026). The phone sends "seed|claimedScore|events|endTick|checkpoints" (arcadeRun.ts);
 * the server replays the log on the fixed 60-tick sim (lib/arcade/tightfit.ts) against the STORED walls and keeps its own score.
 */
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import {
  TF_CHECKPOINT_INTERVAL,
  TF_CHECKPOINT_KEYS,
  TIGHT_FIT_REV,
  tightFitCheckpoint,
  tightFitGameFor,
  tightFitScoreParts,
  tightFitWon,
  type TightFitCheckpoint,
  type TightFitDone,
  type TightFitLevel,
  type TightFitState,
  type TightFitWall,
} from "@/lib/arcade/tightfit";

export interface TightFitPuzzleData {
  type: "tightfit";
  /** 1: fixed speed threshold. 2: course pace and separate charge control. */
  tightFitRev: number;
  /** The level (absent on a Normal deal, as every game's Normal deal). */
  level?: TightFitLevel;
  /** The room-derived seed the round was dealt from (the run's seed field). */
  seed: number;
  /** The walls, dealt once on the server (lib/arcade/tightfitDeal.ts): the same crystals and holes for every player. */
  walls: TightFitWall[];
}

export const TIGHTFIT_TIME_MS = 79_000;

const runs = new Map<string, ReturnType<typeof runFor>>();

type TightFitRound = Pick<TightFitPuzzleData, "level" | "walls"> & { tightFitRev?: number };

function runFor(puzzle: TightFitRound) {
  return makeArcadeRun<TightFitState, TightFitCheckpoint>({
    tag: "tightfit",
    game: tightFitGameFor(puzzle.level ?? "normal", puzzle.walls, puzzle.tightFitRev),
    checkpoint: tightFitCheckpoint,
    keys: TF_CHECKPOINT_KEYS,
    interval: TF_CHECKPOINT_INTERVAL,
    rejectInvalidInputs: true,
  });
}

/** The run plumbing for a round (cached by what was dealt, not by its seed: a stored round is never dealt again). */
export function tightFitRun(puzzle: TightFitRound) {
  const key = `${puzzle.tightFitRev ?? 1}:${puzzle.level ?? "normal"}:${JSON.stringify(puzzle.walls)}`;
  let run = runs.get(key);
  if (!run) {
    if (runs.size > 32) runs.clear();
    run = runFor(puzzle);
    runs.set(key, run);
  }
  return run;
}

/** Encodes a run (what was dealt does not enter the encoding). */
export const encodeTightFitRun = runFor({ walls: [] }).encode;
export const decodeTightFitRun = runFor({ walls: [] }).decode;

export interface TightFitResult extends FlatReplay<TightFitState, TightFitCheckpoint> {
  passed: number;
  /** Walls passed in their par. */
  neat: number;
  wallCount: number;
  shields: number;
  /** Reached the end of the tunnel with a shield left. */
  won: boolean;
  /** Each wall met: passed or not, the turns made, the way round it met the wall, the tick. */
  met: readonly TightFitDone[];
  parts: { core: number; neat: number; speed: number };
}

/** The single place a Tight Fit score is worked out. */
export function replayTightFitRun(puzzle: TightFitPuzzleData, raw: string, observe?: (state: TightFitState) => void): TightFitResult {
  const r = tightFitRun(puzzle).replay(puzzle.seed, raw, observe);
  const s = r.state;
  const p = tightFitScoreParts(s);
  return { ...r, passed: s.passed, neat: s.neat, wallCount: puzzle.walls.length, shields: s.shields, won: tightFitWon(s), met: s.done, parts: { core: p.core, neat: p.neat, speed: p.speed } };
}

export { TIGHT_FIT_REV };
