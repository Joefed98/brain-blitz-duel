/**
 * Puck Rush round plumbing (puckRev 1): the phone sends its shots with the sim tick each applied on; the server replays
 * them with the STORED seed and level (makeArcadeRun) and keeps its own score. The level is the stored puzzle's `level`
 * (puzzleLevel; none: Normal): its table plays in the sim, never the registry's.
 */
import {
  puckRushGameFor, puckRushStdParts, prCheckpoint, prLevelOf, PR_CHECKPOINT_INTERVAL, PR_CHECKPOINT_KEYS, PR_LEVELS,
  type PrCheckpoint, type PrLevel, type PrState,
} from "@/lib/arcade/puckrush";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<PrLevel, ReturnType<typeof makeArcadeRun<PrState, PrCheckpoint>>>();
function runFor(level: PrLevel) {
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<PrState, PrCheckpoint>({ tag: "puckrush", game: puckRushGameFor(level), checkpoint: prCheckpoint, keys: PR_CHECKPOINT_KEYS, interval: PR_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}

/** The wire format is the same at every level. */
export const encodePuckRushRun = runFor("normal").encode;
export const decodePuckRushRun = runFor("normal").decode;

export interface PuckRushResult extends FlatReplay<PrState, PrCheckpoint> {
  goals: number;
  /** Goals that beat the keeper's read (off a bank or a curl, in on the far side). */
  beats: number;
  shots: number;
  saves: number;
  target: number;
  /** The level's target reached before the buzzer. */
  finished: boolean;
  parts: StdPart[];
}

/** The single place a Puck Rush score is worked out (puckRev 1; `level` the stored puzzle's, none: Normal). */
export function replayPuckRushRun(seed: number, raw: string, _rev?: number | null, level?: unknown, observe?: (state: PrState) => void): PuckRushResult {
  const lv = prLevelOf(level);
  // `observe` (display only, the reveal's run summary): each state the replay steps to; it never changes the replay.
  const r = runFor(lv).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, goals: s.goals, beats: s.beats, shots: s.shots, saves: s.saves, target: PR_LEVELS[lv].target,
    finished: s.ended === 1, parts: puckRushStdParts(s) ?? [],
  };
}
