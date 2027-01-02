/**
 * One Match's round plumbing (oneMatchRev 1 and 2, Dec 2026). The phone sends "seed|claimedScore|events|endTick|checkpoints" (arcadeRun.ts);
 * the server replays the log on the fixed 60-tick sim (lib/arcade/onematch.ts) against the STORED boards and keeps its own score.
 */
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import {
  OM_CHECKPOINT_INTERVAL,
  OM_CHECKPOINT_KEYS,
  ONE_MATCH_REV,
  ONE_MATCH_REV_FIRST,
  oneMatchRevOf,
  oneMatchCheckpoint,
  oneMatchGameFor,
  oneMatchScoreParts,
  type OneMatchBoard,
  type OneMatchCheckpoint,
  type OneMatchDone,
  type OneMatchLevel,
  type OneMatchState,
} from "@/lib/arcade/onematch";

export interface OneMatchPuzzleData {
  type: "onematch";
  /** 1: born on the arcade standard; 2 (30 Dec 2026): the flame catches, slips are forgiven (docs/arcade-standard/onematch.md). */
  oneMatchRev: number;
  /** The level (absent on a Normal deal, as every game's Normal deal). */
  level?: OneMatchLevel;
  /** The room-derived seed the round was dealt from (the run's seed field). */
  seed: number;
  /** The five boards, dealt once on the server (lib/arcade/onematchDeal.ts): the same bombs for every player. */
  boards: OneMatchBoard[];
}

export const ONEMATCH_TIME_MS = 117_000;

const runs = new Map<string, ReturnType<typeof runFor>>();

function runFor(puzzle: Pick<OneMatchPuzzleData, "level" | "boards"> & { oneMatchRev?: number }) {
  return makeArcadeRun<OneMatchState, OneMatchCheckpoint>({
    tag: "onematch",
    game: oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards, oneMatchRevOf(puzzle)),
    checkpoint: oneMatchCheckpoint,
    keys: OM_CHECKPOINT_KEYS,
    interval: OM_CHECKPOINT_INTERVAL,
    rejectInvalidInputs: true,
  });
}

/** The run plumbing for a round (cached by what was dealt, not by its seed: a stored round is never dealt again). */
export function oneMatchRun(puzzle: Pick<OneMatchPuzzleData, "level" | "boards"> & { oneMatchRev?: number }) {
  const key = `${puzzle.oneMatchRev ?? ONE_MATCH_REV_FIRST}:${puzzle.level ?? "normal"}:${JSON.stringify(puzzle.boards)}`;
  let run = runs.get(key);
  if (!run) {
    if (runs.size > 32) runs.clear();
    run = runFor(puzzle);
    runs.set(key, run);
  }
  return run;
}

/** Encodes a run (what was dealt does not enter the encoding). */
export const encodeOneMatchRun = runFor({ boards: [] }).encode;
export const decodeOneMatchRun = runFor({ boards: [] }).decode;

export interface OneMatchResult extends FlatReplay<OneMatchState, OneMatchCheckpoint> {
  blown: number;
  of: number;
  /** Boards with nothing left standing. */
  sweeps: number;
  boardCount: number;
  /** What happened on each board: bombs blown of how many, ticks of match left, the bomb lit (-1: none), the loose bomb's turns. */
  board: readonly OneMatchDone[];
  parts: { core: number; clean: number; left: number };
}

/** The single place a One Match score is worked out. */
export function replayOneMatchRun(puzzle: OneMatchPuzzleData, raw: string, observe?: (state: OneMatchState) => void): OneMatchResult {
  const r = oneMatchRun(puzzle).replay(puzzle.seed, raw, observe);
  const p = oneMatchScoreParts(r.state);
  return { ...r, blown: p.blown, of: p.of, sweeps: p.sweeps, boardCount: puzzle.boards.length, board: r.state.done, parts: { core: p.core, clean: p.clean, left: p.left } };
}

export { ONE_MATCH_REV };
