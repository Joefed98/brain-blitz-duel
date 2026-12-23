/**
 * Hover's round plumbing for hoverRev 16 (docs/arcade-standard/hover.md "hoverRev 16"): the phone sends its input log; the
 * server replays it on the STORED seed and level and keeps its own score (makeArcadeRun). hoverRev 1 to 14's is
 * src/lib/duel/hover.ts, unchanged.
 */
import type { Level } from "@/lib/levels/levels";
import {
  hoverRaceCheckpoint, hoverRaceGameFor, hoverRaceLevelOf, hoverRaceStdParts, hoverRaceTicks, HR_CHECKPOINT_INTERVAL, HR_CHECKPOINT_KEYS,
  type HoverRaceCheckpoint, type HoverRaceState,
} from "@/lib/arcade/hoverRace";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<HoverRaceState, HoverRaceCheckpoint>>>();
function runFor(level?: Level | null) {
  const key = hoverRaceLevelOf(level);
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<HoverRaceState, HoverRaceCheckpoint>({ tag: "hover", game: hoverRaceGameFor(key), checkpoint: hoverRaceCheckpoint, keys: HR_CHECKPOINT_KEYS, interval: HR_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeHoverRaceRun = runFor("normal").encode;
export const decodeHoverRaceRun = runFor("normal").decode;

export interface HoverRaceResult extends FlatReplay<HoverRaceState, HoverRaceCheckpoint> {
  finished: boolean;
  /** Race seconds to the line (one decimal), or the whole race when it wasn't reached. */
  raceSeconds: number;
  /** Per cent of the course flown. */
  flown: number;
  parts: StdPart[];
}

/** The single place a hoverRev 16 score is worked out. */
export function replayHoverRaceRun(seed: number, raw: string, level?: Level | null, observe?: (state: HoverRaceState) => void): HoverRaceResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    finished: s.ended === 1,
    raceSeconds: Math.round(hoverRaceTicks(s) / 6) / 10,
    flown: Math.min(100, Math.floor((100 * s.distance) / s.course.len)),
    parts: hoverRaceStdParts(s) ?? [],
  };
}
