/**
 * Roofbound's round plumbing for flipRev 19, the lava sprint (docs/arcade-standard/flip.md "flipRev 19"): the phone sends the seed it ran,
 * its one finger on the tick each touch applied, the tick it reached, the score it believes and a checksum every FR_CHECKPOINT_INTERVAL
 * ticks; the server replays the STORED seed, level and proved best and keeps its own score (makeArcadeRun). Every earlier cave's is
 * src/lib/duel/flip.ts, unchanged.
 */
import { FR_CHECKPOINT_INTERVAL, FR_RUN_TICKS, flipRaceGame, frCheckpoint, frCoursePoints, frPercent, frTimePoints, type FrCheckpoint, type FrState } from "@/lib/arcade/flipRace";
import { frLevelOf } from "@/lib/arcade/flipRaceLevels";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<FrState, FrCheckpoint>>>();
function runFor(level: string | null | undefined, best: number | null | undefined) {
  const lv = frLevelOf(level),
    ticks = best && best > 0 && best < FR_RUN_TICKS ? Math.round(best) : FR_RUN_TICKS - 1,
    key = `${lv}:${ticks}`;
  let r = runs.get(key);
  if (!r) {
    if (runs.size > 40) runs.delete(runs.keys().next().value!);
    r = makeArcadeRun<FrState, FrCheckpoint>({ tag: "flip", game: flipRaceGame(lv, ticks), checkpoint: frCheckpoint, keys: ["tick", "checksum"], interval: FR_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}
export const encodeFlipRaceRun = runFor("normal", 1).encode;
export const decodeFlipRaceRun = runFor("normal", 1).decode;

export interface FlipRaceResult extends FlatReplay<FrState, FrCheckpoint> {
  finished: boolean;
  /** Seconds to the way out (one decimal), or the whole clock when it wasn't reached. */
  raceSeconds: number;
  /** Per cent of the way run, rounded down. */
  way: number;
  coursePts: number;
  timePts: number;
}
/** The single place a flipRev 19 score is worked out. */
export function replayFlipRaceRun(seed: number, raw: string, level?: string | null, best?: number | null, observe?: (state: FrState) => void): FlipRaceResult {
  const r = runFor(level, best).replay(seed, raw, observe),
    s = r.state;
  return { ...r, finished: s.done > 0, raceSeconds: Math.round((s.done || s.tick) / 6) / 10, way: frPercent(s), coursePts: frCoursePoints(s), timePts: frTimePoints(s) };
}
