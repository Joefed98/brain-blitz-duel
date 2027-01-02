/**
 * Hover's round plumbing for hoverRev 17 and 18 (docs/arcade-standard/hover.md "hoverRev 17"): the phone sends its input log; the server
 * replays it on the STORED seed, level and best run and keeps its own score (makeArcadeRun). hoverRev 16 is hoverRace.ts, 1 to 14
 * hover.ts, both unchanged.
 */
import type { Level } from "@/lib/levels/levels";
import {
  HK_BEST_DEFAULT, HK_CHECKPOINT_INTERVAL, HK_CHECKPOINT_KEYS, hoverSkimCheckpoint, hoverSkimFlown, hoverSkimGameFor, hoverSkimLength, hoverSkimLevelOf, hoverSkimStdParts,
  hoverSkimTicks, HOVER_REV_SKIM, type HoverSkimCheckpoint, type HoverSkimState,
} from "@/lib/arcade/hoverSkim";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<HoverSkimState, HoverSkimCheckpoint>>>();
function runFor(level?: Level | null, best?: number | null, rev: number = HOVER_REV_SKIM) {
  const key = `${rev}:${hoverSkimLevelOf(level)}:${best ?? HK_BEST_DEFAULT}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<HoverSkimState, HoverSkimCheckpoint>({ tag: "hover", game: hoverSkimGameFor(level, best, rev), checkpoint: hoverSkimCheckpoint, keys: HK_CHECKPOINT_KEYS, interval: HK_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeHoverSkimRun = runFor("normal").encode;
export const decodeHoverSkimRun = runFor("normal").decode;

export interface HoverSkimResult extends FlatReplay<HoverSkimState, HoverSkimCheckpoint> {
  finished: boolean;
  /** Race seconds to the line (one decimal), or the whole race when it wasn't reached. */
  raceSeconds: number;
  /** Per cent of the course flown. */
  flown: number;
  parts: StdPart[];
}

/** The single place a hoverRev 17 or 18 score is worked out. */
export function replayHoverSkimRun(seed: number, raw: string, level?: Level | null, best?: number | null, observe?: (state: HoverSkimState) => void, rev?: number | null): HoverSkimResult {
  const r = runFor(level, best, rev ?? HOVER_REV_SKIM).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    finished: s.ended === 1,
    raceSeconds: Math.round(hoverSkimTicks(s) / 6) / 10,
    flown: s.ended === 1 ? 100 : Math.min(99, Math.floor((100 * hoverSkimFlown(s)) / hoverSkimLength(s.course))),
    parts: hoverSkimStdParts(s) ?? [],
  };
}
