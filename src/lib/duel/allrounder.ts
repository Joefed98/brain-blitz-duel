/**
 * All-Rounder's round plumbing (rounderRev 1, 2 Jan 2027; docs/arcade-standard/allrounder.md): the phone sends where its thumb
 * went down, moved and came up; the server replays that on the STORED seed (one of the level's proved deals,
 * allrounderDeal.server.ts) at the stored level and keeps its own score (makeArcadeRun).
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import {
  AR_CHECKPOINT_INTERVAL, AR_CHECKPOINT_KEYS, AR_EVENTS, AR_EVENT_MAX, arEventPoints, ROUNDER_REV, rounderCheckpoint, rounderGameFor, rounderLevelOf, rounderStdParts, type ArCheckpoint, type ArState,
} from "@/lib/arcade/allrounder";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { AllrounderPuzzleData } from "./types";

export { ALLROUNDER_TIME_MS } from "./types";

/** A stored puzzle read as All-Rounder's, or null. */
export function rounderDealOf(puzzle: unknown): AllrounderPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "allrounder" || !Number.isInteger(p["seed"]) || p["rounderRev"] !== ROUNDER_REV) return null;
  const level = p["level"];
  if (level !== undefined && !(LEVELS as readonly unknown[]).includes(level)) return null;
  return p as unknown as AllrounderPuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<ArState, ArCheckpoint>>>();
function runFor(level?: unknown) {
  const lv = rounderLevelOf(level);
  let r = runs.get(lv);
  if (!r) {
    r = makeArcadeRun<ArState, ArCheckpoint>({ tag: "allrounder", game: rounderGameFor(lv), checkpoint: rounderCheckpoint, keys: AR_CHECKPOINT_KEYS, interval: AR_CHECKPOINT_INTERVAL });
    runs.set(lv, r);
  }
  return r;
}

export const encodeRounderRun = runFor("normal").encode;
export const decodeRounderRun = runFor("normal").decode;

export interface RounderResult extends FlatReplay<ArState, ArCheckpoint> {
  /** Every event played to its end, and how many were. */
  finished: boolean;
  events: number;
  /** Events with a mark, and events worth the whole 40. */
  marked: number;
  full: number;
  /** Each event's best mark by event id (1/100 s for the sprint, cm for the rest; -1 none). */
  marks: readonly number[];
  parts: StdPart[];
}

/** The single place an All-Rounder score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayRounderRun(seed: number, raw: string, level?: Level | null, observe?: (state: ArState) => void): RounderResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  const points = Array.from({ length: AR_EVENTS }, (_, ev) => arEventPoints(s, ev));
  return {
    ...r,
    finished: s.ended === 1,
    events: s.pts.filter((v) => v >= 0).length,
    marked: s.best.filter((v) => v >= 0).length,
    full: points.filter((v) => v >= AR_EVENT_MAX).length,
    marks: s.best,
    parts: rounderStdParts(s) ?? [],
  };
}
