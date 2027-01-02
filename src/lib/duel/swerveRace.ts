/**
 * Swerve's round plumbing for swerveRev 6, the race (docs/arcade-standard/swerve.md "swerveRev 6"): the phone sends the seed it
 * flew, its two thumbs on the tick each applied, the tick it reached, the score it believes and a checksum every
 * SVR_CHECKPOINT_INTERVAL ticks; the server replays the STORED seed, level and proved best and keeps its own score
 * (makeArcadeRun). swerveRev 2 to 5's is src/lib/duel/swerve2.ts and the five-lane runner's src/lib/duel/swerve.ts, unchanged.
 */
import {
  SVR_CHECKPOINT_INTERVAL,
  SVR_RUN_TICKS,
  svrCheckpoint,
  svrCoursePoints,
  svrTimePoints,
  swerveRaceGame,
  type SvrCheckpoint,
  type SvrState,
} from "@/lib/arcade/swerveRace";
import { svrCourse, svrLevelOf, svrRevOf } from "@/lib/arcade/swerveRaceCourse";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<SvrState, SvrCheckpoint>>>();
function runFor(level: string | null | undefined, best: number | null | undefined, stamp: number) {
  const lv = svrLevelOf(level),
    rev = svrRevOf(stamp),
    ticks = best && best > 0 && best < SVR_RUN_TICKS ? Math.round(best) : SVR_RUN_TICKS - 1,
    key = `${rev}:${lv}:${ticks}`;
  let r = runs.get(key);
  if (!r) {
    if (runs.size > 40) runs.delete(runs.keys().next().value!);
    r = makeArcadeRun<SvrState, SvrCheckpoint>({
      tag: "swerve",
      game: swerveRaceGame(lv, ticks, rev),
      checkpoint: svrCheckpoint,
      keys: ["tick", "checksum"],
      interval: SVR_CHECKPOINT_INTERVAL,
    });
    runs.set(key, r);
  }
  return r;
}
export const encodeSwerveRaceRun = runFor("normal", 1, 6).encode;
export const decodeSwerveRaceRun = runFor("normal", 1, 6).decode;

export interface SwerveRaceResult extends FlatReplay<SvrState, SvrCheckpoint> {
  finished: boolean;
  /** Seconds to the line (one decimal), or the whole clock when it wasn't reached. */
  raceSeconds: number;
  /** Per cent of the way flown, rounded down. */
  flown: number;
  coursePts: number;
  timePts: number;
}
/** The single place a swerveRev 6 score is worked out. */
export function replaySwerveRaceRun(
  seed: number,
  raw: string,
  level: string | null | undefined,
  best: number | null | undefined,
  stamp: number,
  observe?: (state: SvrState) => void,
): SwerveRaceResult {
  const r = runFor(level, best, stamp).replay(seed, raw, observe),
    s = r.state;
  return {
    ...r,
    finished: s.done > 0,
    raceSeconds: Math.round((s.done || s.tick) / 6) / 10,
    flown: s.done
      ? 100
      : Math.min(99, Math.floor((100 * s.far) / svrCourse(s.seed, s.level, s.svr).len)),
    coursePts: svrCoursePoints(s),
    timePts: svrTimePoints(s),
  };
}
