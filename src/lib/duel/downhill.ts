/**
 * Downhill's round plumbing (downhillRev 1, Sports, Dec 2026; docs/arcade-standard/downhill.md): the phone sends its
 * lean log; the server replays it on the STORED seed (a seed from the level's proved deal, downhillDeal.server.ts) at
 * the stored level and keeps its own score (makeArcadeRun).
 *
 * Registered (the second half, Dec 2026): the puzzle shape is types.ts's DownhillPuzzleData; `downhillDealOf` reads a
 * stored puzzle and refuses anything that is not a Downhill deal on downhillRev 1, 2 (22 Dec 2026: the race), 3 (23 Dec 2026: the long mountain),
 * 4 (26 Dec 2026: the clean run), 5 (31 Dec 2026: the race, which carries its par) or 6 (2 Jan 2027: its levels made steps).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  downhillCheckpoint, downhillGameFor, downhillLevelOf, downhillStdParts, DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DOWNHILL_REV, DOWNHILL_REV_V1, DOWNHILL_REV_V2, DOWNHILL_REV_V3, DOWNHILL_REV_V4, DOWNHILL_REV_V5, downhillClean, downhillGateCount, downhillTime,
  type DownhillCheckpoint, type DownhillState,
} from "@/lib/arcade/downhill";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { DownhillPuzzleData } from "./types";
import type { DownhillPuzzleData } from "./types";

/** The round's clock (types.ts): the 60 s run + 3 s, as the other arcade games. */
export { DOWNHILL3_TIME_MS, DOWNHILL4_TIME_MS, DOWNHILL5_TIME_MS, DOWNHILL_TIME_MS } from "./types";

/** A stored puzzle read as Downhill's, or null (an unregistered stage reads its puzzle through this). */
export function downhillDealOf(puzzle: unknown): DownhillPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "downhill" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["downhillRev"] !== DOWNHILL_REV && p["downhillRev"] !== DOWNHILL_REV_V5 && p["downhillRev"] !== DOWNHILL_REV_V4 && p["downhillRev"] !== DOWNHILL_REV_V3 && p["downhillRev"] !== DOWNHILL_REV_V2 && p["downhillRev"] !== DOWNHILL_REV_V1)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  const parAt = p["parAt"];
  if (parAt !== undefined && !(Array.isArray(parAt) && parAt.every(Number.isInteger))) return null;
  return p as unknown as DownhillPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<DownhillState, DownhillCheckpoint>>>();
const runOf = (level: Level | null | undefined, rev: number, parAt?: readonly number[]) =>
  makeArcadeRun<DownhillState, DownhillCheckpoint>({ tag: "downhill", game: downhillGameFor(level, rev, parAt), checkpoint: downhillCheckpoint, keys: DH_CHECKPOINT_KEYS, interval: DH_CHECKPOINT_INTERVAL });
function runFor(level?: Level | null, rev: number = DOWNHILL_REV_V1, parAt?: readonly number[]) {
  // The race's par is its own deal's.
  if (parAt && rev >= DOWNHILL_REV_V5) return runOf(level, rev, parAt);
  const key = `${downhillLevelOf(level)}:${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = runOf(level, rev);
    runs.set(key, r);
  }
  return r;
}

export const encodeDownhillRun = runFor("normal").encode;
export const decodeDownhillRun = runFor("normal").decode;

export interface DownhillResult extends FlatReplay<DownhillState, DownhillCheckpoint> {
  finished: boolean;
  /** The finish tick (0 when not finished). */
  time: number;
  par: number;
  gates: number;
  gatesDealt: number;
  gold: number;
  goldDealt: number;
  poles: number;
  /** downhillRev 2: the gates missed, the adjusted time (0 when not finished) and its two splits (ticks). */
  missed: number;
  /** Gates taken without touching a pole (downhillRev 4 pays for them). */
  clean: number;
  raceTime: number;
  splits: readonly number[];
  /** Pole pushes: full and half. */
  pushes: number;
  halfPushes: number;
  /** downhillRev 5: falls, skids and lips soaked up. */
  falls: number;
  skids: number;
  lows: number;
  parts: StdPart[];
}

/** The single place a Downhill score is worked out. */
export function replayDownhillRun(seed: number, raw: string, level?: Level | null, rev?: number, parAt?: readonly number[]): DownhillResult {
  const r = runFor(level, rev, parAt).replay(seed, raw);
  const s = r.state;
  return {
    ...r,
    finished: s.ended === 1,
    time: s.ended === 1 ? s.endTick : 0,
    par: s.plan.par,
    gates: s.passed,
    gatesDealt: downhillGateCount(s),
    gold: s.gold,
    goldDealt: s.plan.gold.length,
    poles: s.poles,
    missed: s.missed,
    clean: downhillClean(s),
    raceTime: s.ended === 1 ? downhillTime(s) : 0,
    splits: s.splits ?? [],
    pushes: s.pushes,
    halfPushes: s.halfPushes,
    falls: s.ski?.falls ?? 0,
    skids: s.ski?.skids ?? 0,
    lows: s.ski?.lows ?? 0,
    parts: downhillStdParts(s) ?? [],
  };
}
