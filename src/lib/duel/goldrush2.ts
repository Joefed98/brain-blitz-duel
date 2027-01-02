/**
 * Gold Rush's round plumbing for goldrushRev 2 (docs/arcade-standard/goldrush.md "goldrushRev 2"): the phone sends its
 * move log; the server replays it on the STORED seed and level and keeps its own score (makeArcadeRun). goldrushRev 1's
 * is src/lib/duel/goldrush.ts, unchanged. goldrushRev 3 (the deep dig) is the same plumbing on its own rules.
 */
import type { Level } from "@/lib/levels/levels";
import { goldrush2Checkpoint, goldrush2GameFor, goldrush2LevelOf, goldrush2StdParts, goldrushIsDeep, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT, GOLDRUSH_REV_SIZE, GR2_CHECKPOINT_INTERVAL, GR2_CHECKPOINT_KEYS, type Goldrush2Checkpoint, type Goldrush2State, type GoldrushDepotRev } from "@/lib/arcade/goldrush2";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<Goldrush2State, Goldrush2Checkpoint>>>();
function runFor(level?: Level | null, rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT) {
  const lv = goldrush2LevelOf(level);
  const key = `${rev}/${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<Goldrush2State, Goldrush2Checkpoint>({ tag: "goldrush", game: goldrush2GameFor(lv, rev), checkpoint: goldrush2Checkpoint, keys: GR2_CHECKPOINT_KEYS, interval: GR2_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeGoldrush2Run = runFor("normal").encode;
export const decodeGoldrush2Run = runFor("normal").decode;

export interface Goldrush2Result extends FlatReplay<Goldrush2State, Goldrush2Checkpoint> {
  /** 200 banked before the buzzer. */
  complete: boolean;
  banked: number;
  trips: number;
  gems: number;
  /** The load still aboard at the end. */
  aboard: number;
  /** Value lost on the way (destroyed or recovered). */
  lostValue: number;
  lost: number;
  recoveries: number;
  blasts: number;
  deepest: number;
  parts: StdPart[];
}

/** The single place a goldrushRev 2 (or 3 or 4) score is worked out. */
export function replayGoldrush2Run(seed: number, raw: string, level?: Level | null, observe?: (state: Goldrush2State) => void, rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT): Goldrush2Result {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, complete: s.ended === 1, banked: s.banked, trips: s.trips, gems: s.gems, aboard: s.load, lostValue: s.lostValue, lost: s.lost,
    recoveries: s.recoveries, blasts: s.blasts, deepest: s.deepest, parts: goldrush2StdParts(s) ?? [],
  };
}

/** A goldrushRev 3 run (the deep dig), on its own rules. */
export function replayGoldrush3Run(seed: number, raw: string, level?: Level | null, observe?: (state: Goldrush2State) => void): Goldrush2Result {
  return replayGoldrush2Run(seed, raw, level, observe, GOLDRUSH_REV_DEEP);
}

/** A run on goldrushRev 4 (the signed size). */
export function replayGoldrush4Run(seed: number, raw: string, level?: Level | null, observe?: (state: Goldrush2State) => void): Goldrush2Result {
  return replayGoldrush2Run(seed, raw, level, observe, GOLDRUSH_REV_SIZE);
}

/** The replay a stored round's stamp asks for (goldrushRev 2 and on). */
export function goldrushDepotReplay(rev: number): typeof replayGoldrush4Run {
  return rev === GOLDRUSH_REV_SIZE ? replayGoldrush4Run : goldrushIsDeep(rev) ? replayGoldrush3Run : (seed, raw, level, observe) => replayGoldrush2Run(seed, raw, level, observe);
}
