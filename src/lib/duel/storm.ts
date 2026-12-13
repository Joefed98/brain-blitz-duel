/**
 * The Storm's round plumbing (stormRev 1, Joulz, Dec 2026; docs/arcade-standard/storm.md): the phone sends its target
 * log; the server replays it on the STORED seed (a seed from the level's proved deal, stormDeal.server.ts) at the
 * stored level and keeps its own score (makeArcadeRun).
 *
 * Unregistered (the first half): nothing in the app deals or grades a Storm round yet. The puzzle shape lives here, not
 * in types.ts's PuzzleData union, so `stormDealOf` reads a stored puzzle without widening the shared types.
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { stormCheckpoint, stormGameFor, stormLevelOf, stormStdParts, stormSurvived, STORM_CELLS, STORM_CHECKPOINT_INTERVAL, STORM_CHECKPOINT_KEYS, STORM_REV, type StormCheckpoint, type StormState } from "@/lib/arcade/storm";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export interface StormPuzzleData {
  type: "storm";
  seed: number;
  stormRev: 1;
  /** Absent = Normal. */
  level?: Level;
}

/** The round's clock: the 90 s run + 3 s, as the other arcade games. */
export const STORM_TIME_MS = 93_000;

/** A stored puzzle read as The Storm's, or null (an unregistered stage reads its puzzle through this). */
export function stormDealOf(puzzle: unknown): StormPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "storm" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || p["stormRev"] !== STORM_REV) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as StormPuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<StormState, StormCheckpoint>>>();
function runFor(level?: Level | null) {
  const key = stormLevelOf(level);
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<StormState, StormCheckpoint>({ tag: "storm", game: stormGameFor(key), checkpoint: stormCheckpoint, keys: STORM_CHECKPOINT_KEYS, interval: STORM_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeStormRun = runFor("normal").encode;
export const decodeStormRun = runFor("normal").decode;

export interface StormResult extends FlatReplay<StormState, StormCheckpoint> {
  /** Ticks survived (5,400 once outlasted). */
  survived: number;
  outlasted: boolean;
  hits: number;
  cells: number;
  cellsDealt: number;
  closes: number;
  parts: StdPart[];
}

/** The single place a Storm score is worked out. */
export function replayStormRun(seed: number, raw: string, level?: Level | null): StormResult {
  const r = runFor(level).replay(seed, raw);
  const s = r.state;
  return {
    ...r,
    survived: stormSurvived(s),
    outlasted: s.ended === 1,
    hits: s.hits,
    cells: s.cells,
    cellsDealt: STORM_CELLS,
    closes: s.closes,
    parts: stormStdParts(s) ?? [],
  };
}
