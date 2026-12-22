/**
 * Gold Rush's round plumbing for goldrushRev 2 (docs/arcade-standard/goldrush.md "goldrushRev 2"): the phone sends its
 * move log; the server replays it on the STORED seed and level and keeps its own score (makeArcadeRun). goldrushRev 1's
 * is src/lib/duel/goldrush.ts, unchanged.
 */
import type { Level } from "@/lib/levels/levels";
import { goldrush2Checkpoint, goldrush2GameFor, goldrush2LevelOf, goldrush2StdParts, GR2_CHECKPOINT_INTERVAL, GR2_CHECKPOINT_KEYS, type Goldrush2Checkpoint, type Goldrush2State } from "@/lib/arcade/goldrush2";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<Goldrush2State, Goldrush2Checkpoint>>>();
function runFor(level?: Level | null) {
  const key = goldrush2LevelOf(level);
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<Goldrush2State, Goldrush2Checkpoint>({ tag: "goldrush", game: goldrush2GameFor(key), checkpoint: goldrush2Checkpoint, keys: GR2_CHECKPOINT_KEYS, interval: GR2_CHECKPOINT_INTERVAL });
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

/** The single place a goldrushRev 2 score is worked out. */
export function replayGoldrush2Run(seed: number, raw: string, level?: Level | null, observe?: (state: Goldrush2State) => void): Goldrush2Result {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, complete: s.ended === 1, banked: s.banked, trips: s.trips, gems: s.gems, aboard: s.load, lostValue: s.lostValue, lost: s.lost,
    recoveries: s.recoveries, blasts: s.blasts, deepest: s.deepest, parts: goldrush2StdParts(s) ?? [],
  };
}
