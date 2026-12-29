/**
 * Past Lives' round plumbing (pastRev 1, 27 Dec 2026; docs/arcade-standard/pastlives.md): the phone sends its target log; the
 * server replays it on the STORED seed (from the level's proved deal, pastlivesDeal.server.ts) at the stored level and keeps
 * its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { PAST_CHECKPOINT_INTERVAL, PAST_CHECKPOINT_KEYS, PAST_LEVELS, PAST_REV, pastCheckpoint, pastGameFor, pastLevelOf, pastStdParts, type PastCheckpoint, type PastState } from "@/lib/arcade/pastlives";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { PastLivesPuzzleData } from "./types";

export type { PastLivesPuzzleData } from "./types";
export { PASTLIVES_TIME_MS } from "./types";

/** A stored puzzle read as Past Lives', or null. */
export function pastDealOf(puzzle: unknown): PastLivesPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "pastlives" || !Number.isInteger(p["seed"]) || p["pastRev"] !== PAST_REV) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as PastLivesPuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<PastState, PastCheckpoint>>>();
function runFor(level?: Level | null) {
  const lv = pastLevelOf(level);
  let r = runs.get(lv);
  if (!r) {
    r = makeArcadeRun<PastState, PastCheckpoint>({ tag: "pastlives", game: pastGameFor(lv), checkpoint: pastCheckpoint, keys: PAST_CHECKPOINT_KEYS, interval: PAST_CHECKPOINT_INTERVAL });
    runs.set(lv, r);
  }
  return r;
}

export const encodePastRun = runFor("normal").encode;
export const decodePastRun = runFor("normal").decode;

export interface PastResult extends FlatReplay<PastState, PastCheckpoint> {
  finished: boolean;
  /** Lives finished, of how many. */
  livesDone: number;
  lives: number;
  cells: number;
  cellsDealt: number;
  shields: number;
  shieldsDealt: number;
  parts: StdPart[];
}

/** The single place a Past Lives score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayPastRun(seed: number, raw: string, level?: Level | null, observe?: (state: PastState) => void): PastResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    finished: s.ended === 1,
    livesDone: s.ended === 1 ? s.plan.lives.length : s.life,
    lives: s.plan.lives.length,
    cells: s.count,
    cellsDealt: s.plan.total,
    shields: s.shields,
    shieldsDealt: PAST_LEVELS[s.level].shields,
    parts: pastStdParts(s) ?? [],
  };
}
