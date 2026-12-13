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
import { stormCheckpoint, stormGameFor, stormLevelOf, stormStage, stormStdParts, stormSurvived, STORM_CELLS, STORM_CHECKPOINT_INTERVAL, STORM_CHECKPOINT_KEYS, STORM_REV, type StormCheckpoint, type StormState } from "@/lib/arcade/storm";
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

/** The single place a Storm score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayStormRun(seed: number, raw: string, level?: Level | null, observe?: (state: StormState) => void): StormResult {
  const r = runFor(level).replay(seed, raw, observe);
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

/* ============================ The reveal's run picture ============================ */

/** A moment on the run's map, in whole world px. */
export interface StormMark {
  tick: number;
  x: number;
  y: number;
}

/** The run as the reveal draws it (display only; the score is the replay's own). */
export interface StormRunSummary extends StormResult {
  /** The spark's path, a point every STORM_PATH_EVERY ticks (whole world px), from the start to the end. */
  path: StormMark[];
  /** Where each hit landed, in order (the last one ends a struck-down run). */
  hitMarks: StormMark[];
  /** Where each close call was. */
  closeMarks: StormMark[];
  /** Every gold cell that appeared before the run ended: where it was and whether it was taken. */
  cellMarks: (StormMark & { taken: boolean })[];
  /** The storm's stage when the run ended (1…5). */
  stage: number;
}

/** The path is sampled this often (ticks). */
export const STORM_PATH_EVERY = 6;

/**
 * The stored run replayed through the real sim for the reveal's picture: the path, the hits, the close calls and the
 * gold cells taken and missed. Never a grade: the score and parts are the replay's.
 */
export function stormRunSummary(seed: number, raw: string, level?: Level | null): StormRunSummary {
  const path: StormMark[] = [];
  const hitMarks: StormMark[] = [];
  const closeMarks: StormMark[] = [];
  let hits = 0;
  let closes = 0;
  let last: StormState | null = null;
  const r = replayStormRun(seed, raw, level, (s) => {
    if (s.tick === 1 || s.tick % STORM_PATH_EVERY === 0 || s.ended) path.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    if (s.hits > hits) hitMarks.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    if (s.closes > closes) closeMarks.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    hits = s.hits;
    closes = s.closes;
    last = s;
  });
  const end = (last as StormState | null) ?? r.state;
  const endTick = stormSurvived(end);
  const cellMarks = end.plan.cells
    .map((c, i) => ({ tick: c.t0, x: c.x >> 8, y: c.y >> 8, taken: (end.got & (1 << i)) !== 0 }))
    .filter((c) => c.taken || c.tick <= endTick);
  return {
    ...r,
    survived: stormSurvived(end),
    outlasted: end.ended === 1,
    hits: end.hits,
    cells: end.cells,
    cellsDealt: STORM_CELLS,
    closes: end.closes,
    parts: stormStdParts(end) ?? [],
    path,
    hitMarks,
    closeMarks,
    cellMarks,
    stage: stormStage(Math.max(0, endTick - 1)),
  };
}
