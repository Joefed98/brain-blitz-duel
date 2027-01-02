/**
 * One Bolt's round plumbing (boltRev 1, 27 Dec 2026, 2, 30 Dec 2026, and 3, 2 Jan 2027; docs/arcade-standard/onebolt.md): the phone sends where its thumb asked
 * the bolt to go; the server replays that on the STORED seed (one of the level's proved deals, oneboltDeal.server.ts) at the
 * stored level and keeps its own score (makeArcadeRun).
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import {
  BOLT_REV, BOLT_REV_DRAW, BOLT_REV_LONG, OB_CHECKPOINT_INTERVAL, OB_CHECKPOINT_KEYS, oneboltCheckpoint, oneboltGameFor, oneboltLevelOf, oneboltRobots, oneboltStdParts, type ObCheckpoint, type ObState,
} from "@/lib/arcade/onebolt";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { OneboltPuzzleData } from "./types";

export { ONEBOLT_TIME_MS } from "./types";

/** A stored puzzle read as One Bolt's, or null. */
export function oneboltDealOf(puzzle: unknown): OneboltPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "onebolt" || !Number.isInteger(p["seed"]) || (p["boltRev"] !== BOLT_REV && p["boltRev"] !== BOLT_REV_DRAW && p["boltRev"] !== BOLT_REV_LONG)) return null;
  const level = p["level"];
  if (level !== undefined && !(LEVELS as readonly unknown[]).includes(level)) return null;
  return p as unknown as OneboltPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<ObState, ObCheckpoint>>>();
function runFor(level?: unknown, rev: number = BOLT_REV) {
  const lv = oneboltLevelOf(level);
  const key = `${rev}:${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<ObState, ObCheckpoint>({ tag: "onebolt", game: oneboltGameFor(lv, rev), checkpoint: oneboltCheckpoint, keys: OB_CHECKPOINT_KEYS, interval: OB_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeOneboltRun = runFor("normal").encode;
export const decodeOneboltRun = runFor("normal").decode;

export interface OneboltResult extends FlatReplay<ObState, ObCheckpoint> {
  /** Every hall cleared. */
  cleared: boolean;
  robots: number;
  total: number;
  /** Halls cleared, and those cleared with their first bolt. */
  halls: number;
  hallCount: number;
  first: number;
  parts: StdPart[];
}

/** The single place a One Bolt score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayOneboltRun(seed: number, raw: string, level?: Level | null, observe?: (state: ObState) => void, rev: number = BOLT_REV): OneboltResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, cleared: s.ended === 1, robots: oneboltRobots(s), total: s.total, halls: Math.min(s.hall, s.halls.length), hallCount: s.halls.length, first: s.first, parts: oneboltStdParts(s) ?? [] };
}
