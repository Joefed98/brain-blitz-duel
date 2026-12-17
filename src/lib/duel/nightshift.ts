/**
 * Night Shift round plumbing (shiftRev 1, Dec 2026, first half; docs/arcade-standard/nightshift.md): the phone sends its
 * input log; the server replays it on the STORED seed (a seed from the level's proved deal, nightshiftDeal.server.ts) and
 * keeps its own score (makeArcadeRun). Not registered yet: the stage reads a stored puzzle through `nightshiftDealOf`.
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import {
  NS_CHECKPOINT_INTERVAL, NS_CHECKPOINT_KEYS, NS_LEVELS, SHIFT_REV, nightshiftGameFor, nightshiftStdParts, nsCheckpoint, nsLevelOf,
  type NsCheckpoint, type NsState,
} from "@/lib/arcade/nightshift";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export interface NightshiftPuzzleData {
  type: "nightshift";
  seed: number;
  shiftRev: 1;
  /** Absent at Normal (every Normal deal carries no level). */
  level?: Level;
}

/** The round's clock at a level: the run plus 3 s, as the other arcade games. */
export function nightshiftTimeMs(level?: Level | null): number {
  return (NS_LEVELS[nsLevelOf(level)].runTicks / 60) * 1000 + 3_000;
}

/** A stored puzzle read as Night Shift's, or null (the stage's guard while the type is not in PuzzleData). */
export function nightshiftDealOf(puzzle: unknown): NightshiftPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "nightshift" || p["shiftRev"] !== SHIFT_REV) return null;
  const seed = p["seed"];
  if (typeof seed !== "number" || !Number.isInteger(seed)) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  return { type: "nightshift", seed, shiftRev: SHIFT_REV, ...(level ? { level } : {}) };
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<NsState, NsCheckpoint>>>();
function runFor(level?: Level | null) {
  const name = nsLevelOf(level);
  let r = runs.get(name);
  if (!r) {
    r = makeArcadeRun<NsState, NsCheckpoint>({
      tag: "nightshift", game: nightshiftGameFor(name), checkpoint: nsCheckpoint, keys: NS_CHECKPOINT_KEYS, interval: NS_CHECKPOINT_INTERVAL,
    });
    runs.set(name, r);
  }
  return r;
}

/** The wire format is the same at every level. */
export const encodeNightshiftRun = runFor("normal").encode;
export const decodeNightshiftRun = runFor("normal").decode;

export interface NightshiftResult extends FlatReplay<NsState, NsCheckpoint> {
  floors: number;
  seen: number;
  unseenFloors: number;
  finishTick: number;
  parTicks: number;
  parts: StdPart[];
}

/** The single place a Night Shift score is worked out. */
export function replayNightshiftRun(seed: number, raw: string, level?: Level | null, observe?: (state: NsState) => void): NightshiftResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, floors: Math.min(s.fi, 3), seen: s.seen, unseenFloors: s.unseenFloors, finishTick: s.finishTick, parTicks: s.parTicks, parts: nightshiftStdParts(s) };
}
