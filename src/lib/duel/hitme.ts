/**
 * Hit Me's round plumbing (hitRev 1, 27 Dec 2026; hitRev 2, 30 Dec 2026; hitRev 3, 2 Jan 2027; docs/arcade-standard/hitme.md): the phone sends which gun each card went to
 * and which gun was fired; the server replays that on the STORED seed (one of the level's proved deals, hitmeDeal.server.ts)
 * at the stored level and keeps its own score (makeArcadeRun).
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import { HIT_REV, HIT_REV_COUNT, HIT_REV_QUEUE, HM_CHECKPOINT_INTERVAL, HM_CHECKPOINT_KEYS, hitmeCheckpoint, hitmeGameFor, hitmeLevelOf, hitmeStdParts, type HmCheckpoint, type HmState } from "@/lib/arcade/hitme";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { HitmePuzzleData } from "./types";

export { HITME_TIME_MS } from "./types";

/** A stored puzzle read as Hit Me's, or null. */
export function hitmeDealOf(puzzle: unknown): HitmePuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "hitme" || !Number.isInteger(p["seed"]) || (p["hitRev"] !== HIT_REV && p["hitRev"] !== HIT_REV_QUEUE && p["hitRev"] !== HIT_REV_COUNT)) return null;
  const level = p["level"];
  if (level !== undefined && !(LEVELS as readonly unknown[]).includes(level)) return null;
  return p as unknown as HitmePuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<HmState, HmCheckpoint>>>();
function runFor(level?: unknown, rev: number = HIT_REV) {
  const lv = hitmeLevelOf(level);
  const key = `${rev}:${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<HmState, HmCheckpoint>({ tag: "hitme", game: hitmeGameFor(lv, rev), checkpoint: hitmeCheckpoint, keys: HM_CHECKPOINT_KEYS, interval: HM_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeHitmeRun = runFor("normal").encode;
export const decodeHitmeRun = runFor("normal").decode;

export interface HitmeResult extends FlatReplay<HmState, HmCheckpoint> {
  /** Every ship dealt with, with a life left. */
  cleared: boolean;
  killed: number;
  total: number;
  /** Twenty-ones that shot down a ship; hands lost over 21. */
  goals: number;
  /** Ships shot down by them. */
  by21: number;
  busts: number;
  lives: number;
  parts: StdPart[];
}

/** The single place a Hit Me score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayHitmeRun(seed: number, raw: string, level?: Level | null, observe?: (state: HmState) => void, rev: number = HIT_REV): HitmeResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, cleared: s.ended === 1, killed: s.killed, total: s.ships.length, goals: s.goals, by21: s.by21, busts: s.busts, lives: Math.max(0, s.lives), parts: hitmeStdParts(s) ?? [] };
}
