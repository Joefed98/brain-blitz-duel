/**
 * Grappler's round plumbing for swingRev 24, the race through the forest (docs/arcade-standard/swing.md "swingRev 24"): the phone sends
 * the seed it ran, its thumb on the tick each change applied, the tick it reached, the score it believes and a checksum every
 * GR_CHECKPOINT_INTERVAL ticks; the server replays the STORED seed, level and proved best and keeps its own score (makeArcadeRun).
 * swingRev 1 to 23's is src/lib/duel/swing.ts, unchanged.
 */
import { GR_CHECKPOINT_INTERVAL, GR_RUN_TICKS, grapplerRaceGame, grCheckpoint, grCoursePoints, grShare, grTimePoints, type GrCheckpoint, type GrState } from "@/lib/arcade/grapplerRace";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<GrState, GrCheckpoint>>>();
function runFor(level: unknown, best: number | null | undefined) {
  const lv = grLevelOf(level), ticks = best && best > 0 && best < GR_RUN_TICKS ? Math.round(best) : GR_RUN_TICKS - 1, key = `${lv}:${ticks}`;
  let r = runs.get(key);
  if (!r) {
    if (runs.size > 40) runs.delete(runs.keys().next().value!);
    r = makeArcadeRun<GrState, GrCheckpoint>({ tag: "swing", game: grapplerRaceGame(lv, ticks), checkpoint: grCheckpoint, keys: ["tick", "checksum"], interval: GR_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}
export const encodeGrapplerRun = runFor("normal", 1).encode;
export const decodeGrapplerRun = runFor("normal", 1).decode;

export interface GrapplerResult extends FlatReplay<GrState, GrCheckpoint> {
  finished: boolean;
  /** Seconds to the flag (one decimal), or the whole clock when it wasn't reached. */
  raceSeconds: number;
  /** Per cent of the forest covered, rounded down. */
  share: number;
  coursePts: number;
  timePts: number;
  /** The most vines caught in a row without a fall. */
  bestStreak: number;
}
/** The single place a swingRev 24 score is worked out. */
export function replayGrapplerRun(seed: number, raw: string, level?: unknown, best?: number | null, observe?: (state: GrState) => void): GrapplerResult {
  let bestStreak = 0, from = 0, falls = 0;
  const r = runFor(level, best).replay(seed, raw, (q) => {
    if (q.falls > falls) [falls, from] = [q.falls, q.catches];
    bestStreak = Math.max(bestStreak, q.catches - from);
    observe?.(q);
  }), s = r.state;
  return { ...r, finished: s.done > 0, raceSeconds: Math.round((s.done || s.tick) / 6) / 10, share: grShare(s), coursePts: grCoursePoints(s), timePts: grTimePoints(s), bestStreak };
}
