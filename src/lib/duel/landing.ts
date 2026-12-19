/**
 * Landing Lights' round plumbing (landingRev 1, Dec 2026). The phone sends "seed|claimedScore|events|endTick|checkpoints"
 * (arcadeRun.ts); the server replays the drag log on the fixed 60-tick sim (lib/arcade/landing.ts) against the STORED
 * arrival schedule and keeps its own score. Paths, landings, close calls and touches are all the replay's findings.
 */
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import {
  LANDING_REV,
  LL_CHECKPOINT_INTERVAL,
  LL_CHECKPOINT_KEYS,
  LL_RUN_TICKS,
  landingCheckpoint,
  landingGameFor,
  landingLevelSpec,
  landingScoreParts,
  type LandingArrival,
  type LandingCheckpoint,
  type LandingLevel,
  type LandingState,
} from "@/lib/arcade/landing";

export interface LandingPuzzleData {
  type: "landing";
  /** 1: the first stamp (the arcade standard: Landings 120, Survive 50, Clean 30). */
  landingRev: number;
  /** The level (absent on a Normal deal, as every game's Normal deal). */
  level?: LandingLevel;
  /** The room-derived seed the schedule was dealt from (the run's seed field). */
  seed: number;
  /** The arrival schedule, dealt once on the server (lib/arcade/landingDeal.ts): the same planes for every player. */
  arrivals: LandingArrival[];
}

export const LANDING_TIME_MS = 78_000;

const runs = new Map<string, ReturnType<typeof makeArcadeRun<LandingState, LandingCheckpoint>>>();

function runFor(puzzle: Pick<LandingPuzzleData, "level" | "arrivals">) {
  return makeArcadeRun<LandingState, LandingCheckpoint>({
    tag: "landing",
    game: landingGameFor(puzzle.level ?? "normal", puzzle.arrivals),
    checkpoint: landingCheckpoint,
    keys: LL_CHECKPOINT_KEYS,
    interval: LL_CHECKPOINT_INTERVAL,
    rejectInvalidInputs: true,
  });
}

/** The run plumbing for a round (cached by its schedule's identity). */
export function landingRun(puzzle: Pick<LandingPuzzleData, "level" | "arrivals" | "seed">) {
  const key = `${puzzle.level ?? "normal"}:${puzzle.seed}:${puzzle.arrivals.length}`;
  let run = runs.get(key);
  if (!run) {
    if (runs.size > 32) runs.clear();
    run = runFor(puzzle);
    runs.set(key, run);
  }
  return run;
}

/** Encodes a run (the schedule does not enter the encoding). */
export const encodeLandingRun = runFor({ arrivals: [] }).encode;
export const decodeLandingRun = runFor({ arrivals: [] }).decode;

export interface LandingResult extends FlatReplay<LandingState, LandingCheckpoint> {
  landed: number;
  pts: number;
  goal: number;
  fuelLanded: number;
  close: number;
  diverted: number;
  crashed: boolean;
  /** Flew the whole 75 s without a touch. */
  survived: boolean;
  parts: { core: number; survive: number; clean: number };
}

/** The single place a Landing Lights score is worked out. */
export function replayLandingRun(puzzle: LandingPuzzleData, raw: string, observe?: (state: LandingState) => void): LandingResult {
  const r = landingRun(puzzle).replay(puzzle.seed, raw, observe);
  const s = r.state;
  const p = landingScoreParts(s);
  return {
    ...r,
    landed: s.landings.length,
    pts: s.pts,
    goal: landingLevelSpec(s.level).goal,
    fuelLanded: s.landings.filter((l) => l.fuel).length,
    close: s.close,
    diverted: s.diverts.length,
    crashed: s.crash !== null,
    survived: s.crash === null && s.tick >= LL_RUN_TICKS,
    parts: { core: p.core, survive: p.survive, clean: p.clean },
  };
}

export { LANDING_REV };
