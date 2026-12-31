/**
 * Landing Lights' round plumbing (landingRev 1, Dec 2026; landingRev 2, 22 Dec 2026; landingRev 3, 30 Dec 2026). The phone sends "seed|claimedScore|events|endTick|checkpoints"
 * (arcadeRun.ts); the server replays the drag log on the fixed 60-tick sim (lib/arcade/landing.ts) against the STORED
 * arrival schedule and keeps its own score. Paths, landings, close calls and touches are all the replay's findings.
 */
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import {
  LANDING_REV,
  LANDING_REV_FIRST,
  landingPeaks,
  LL_CHECKPOINT_INTERVAL,
  LL_CHECKPOINT_KEYS,
  LL_FUEL_UNITS,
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
  /** 1: the first stamp (the arcade standard: Landings 120, Survive 50, Clean 30). 2: the Attention gameplay build (Expert's
   * traffic peaks, contacts before landings, a touched run at most 199, no landing 0). 3: finite arrivals, direct approach and drag endpoint. */
  landingRev: number;
  /** From rev 3. One low-fuel arrival is worth this many landing units. */
  fuelUnits?: typeof LL_FUEL_UNITS;
  /** The level (absent on a Normal deal, as every game's Normal deal). */
  level?: LandingLevel;
  /** The room-derived seed the schedule was dealt from (the run's seed field). */
  seed: number;
  /** The arrival schedule, dealt once on the server (lib/arcade/landingDeal.ts): the same planes for every player. */
  arrivals: LandingArrival[];
}

export const LANDING_TIME_MS = 78_000;

const runs = new Map<string, ReturnType<typeof makeArcadeRun<LandingState, LandingCheckpoint>>>();

type LandingRound = Pick<LandingPuzzleData, "level" | "arrivals" | "fuelUnits"> & { landingRev?: number };

function runFor(puzzle: LandingRound) {
  return makeArcadeRun<LandingState, LandingCheckpoint>({
    tag: "landing",
    game: landingGameFor(puzzle.level ?? "normal", puzzle.arrivals, puzzle.landingRev ?? LANDING_REV_FIRST, puzzle.fuelUnits),
    checkpoint: landingCheckpoint,
    keys: LL_CHECKPOINT_KEYS,
    interval: LL_CHECKPOINT_INTERVAL,
    rejectInvalidInputs: true,
  });
}

/** The run plumbing for a round (cached by its schedule's identity). */
export function landingRun(puzzle: LandingRound & { seed: number }) {
  const key = `${puzzle.landingRev ?? LANDING_REV_FIRST}:${puzzle.level ?? "normal"}:${puzzle.seed}:${puzzle.fuelUnits ?? 2}:${JSON.stringify(puzzle.arrivals)}`;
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
  /** landingRev 2 on: the most planes in the air at once, the seconds with seven or more, the separate peaks, and near
   * misses (every time two planes came inside the warning distance). */
  traffic?: { fuelTotal?: number; peak: number; busySeconds: number; peaks: number; near: { a: number; b: number; atSeconds: number; seconds: number; px: number; counted: boolean }[] };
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
    ...(s.rec
      ? {
          traffic: {
            // A tank can still be airborne at time. Zero diversions alone does not mean every one landed.
            ...(s.armed !== undefined ? { fuelTotal: s.arrivals.reduce((n, a) => n + a[7], 0) } : {}),
            peak: s.rec.peak,
            busySeconds: Math.round(s.rec.busy / 6) / 10,
            peaks: landingPeaks(s.rec.spells),
            near: s.rec.near.map((m) => ({ a: m.a, b: m.b, atSeconds: Math.round(m.from / 6) / 10, seconds: Math.round(m.ticks / 6) / 10, px: m.px, counted: m.counted === 1 })),
          },
        }
      : {}),
  };
}

export { LANDING_REV };
