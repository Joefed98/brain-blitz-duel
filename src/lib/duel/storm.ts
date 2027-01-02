/**
 * The Storm's round plumbing (stormRev 1 to 4, Joulz, Dec 2026; docs/arcade-standard/storm.md): the phone sends its target
 * log; the server replays it on the STORED seed (a seed from the level's proved deal, stormDeal.server.ts) at the
 * stored level and keeps its own score (makeArcadeRun).
 *
 * Registered in the second half (18 Dec 2026): the puzzle shape is in types.ts's PuzzleData union; `stormDealOf` reads a
 * stored puzzle defensively (the stage and reveal accept any puzzle).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { stormCheckpoint, stormGameFor, stormCellsDealt, stormIsOut, stormLevelOf, stormStage, stormStdParts, stormSurvived, stormThreeOf, STORM_CHECKPOINT_INTERVAL, STORM_CHECKPOINT_KEYS, STORM_REV, STORM_REV_KINDER, STORM_REV_SURVIVAL, STORM_REV_THREE, STORM_RUN_TICKS, STORM_THREE_TICKS, stormRevOf, type StormCheckpoint, type StormState } from "@/lib/arcade/storm";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { StormPuzzleData } from "./types";
import type { StormPuzzleData } from "./types";

/** The round's clock: the 90 s run + 3 s, as the other arcade games (kept in types.ts with the other clocks). */
export { STORM_TIME_MS } from "./types";

/** A stored puzzle read as The Storm's, or null (an unregistered stage reads its puzzle through this). */
export function stormDealOf(puzzle: unknown): StormPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "storm" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["stormRev"] !== STORM_REV && p["stormRev"] !== STORM_REV_SURVIVAL && p["stormRev"] !== STORM_REV_THREE && p["stormRev"] !== STORM_REV_KINDER)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as StormPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<StormState, StormCheckpoint>>>();
function runFor(level?: Level | null, rev?: number | null) {
  const lv = stormLevelOf(level);
  const sim = stormRevOf(rev);
  const key = `${lv}/${sim}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<StormState, StormCheckpoint>({ tag: "storm", game: stormGameFor(lv, sim), checkpoint: stormCheckpoint, keys: STORM_CHECKPOINT_KEYS, interval: STORM_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeStormRun = runFor("normal").encode;
export const decodeStormRun = runFor("normal").decode;

export interface StormResult extends FlatReplay<StormState, StormCheckpoint> {
  /** Ticks survived (5,400 once outlasted; stormRev 3: over the three storms). */
  survived: number;
  /** stormRev 3: how many of the three storms the spark was still in at the end of. */
  storms?: number;
  outlasted: boolean;
  hits: number;
  cells: number;
  cellsDealt: number;
  closes: number;
  parts: StdPart[];
}

/** The whole 90 s lasted: still in at the end, and (stormRev 3) never out of any of the three storms. */
const allLasted = (s: StormState): boolean => s.ended === 1 && stormSurvived(s) >= STORM_RUN_TICKS;

/**
 * The single place a Storm score is worked out. `observe` (display only) sees every state the replay steps to; `rev` is the
 * stored puzzle's stormRev (absent: 1).
 */
export function replayStormRun(seed: number, raw: string, level?: Level | null, observe?: (state: StormState) => void, rev?: number | null): StormResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    survived: stormSurvived(s),
    outlasted: allLasted(s),
    ...(s.lived ? { storms: s.lived.filter((n) => n >= STORM_THREE_TICKS).length } : {}),
    hits: s.hits,
    cells: s.cells,
    cellsDealt: stormCellsDealt(s.rev),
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
  /** The spark's path, a point every STORM_PATH_EVERY ticks (whole world px), from the start to the end (none while it was out). */
  path: StormMark[];
  /** Where each hit landed, in order (the last one ends a struck-down run). */
  hitMarks: StormMark[];
  /** Where each close call was. */
  closeMarks: StormMark[];
  /** Every gold cell that appeared before the run ended: where it was and whether it was taken. */
  cellMarks: (StormMark & { taken: boolean })[];
  /** The storm's stage when the run ended (1…5; stormRev 3: which of the three storms). */
  stage: number;
}

/** The path is sampled this often (ticks). */
export const STORM_PATH_EVERY = 6;

/**
 * The stored run replayed through the real sim for the reveal's picture: the path, the hits, the close calls and the
 * gold cells taken and missed. Never a grade: the score and parts are the replay's.
 */
export function stormRunSummary(seed: number, raw: string, level?: Level | null, rev?: number | null): StormRunSummary {
  const path: StormMark[] = [];
  const hitMarks: StormMark[] = [];
  const closeMarks: StormMark[] = [];
  let hits = 0;
  let closes = 0;
  let last: StormState | null = null;
  const r = replayStormRun(seed, raw, level, (s) => {
    if (!(stormIsOut(s) && s.out !== s.tick) && (s.tick === 1 || s.tick % STORM_PATH_EVERY === 0 || s.ended || s.out)) path.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    if (s.hits > hits) hitMarks.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    if (s.closes > closes) closeMarks.push({ tick: s.tick, x: s.px >> 8, y: s.py >> 8 });
    hits = s.hits;
    closes = s.closes;
    last = s;
  }, rev);
  const end = (last as StormState | null) ?? r.state;
  // stormRev 3: the cells go on appearing while the spark is out, so they are read to the last tick played.
  const endTick = end.lived ? end.tick : stormSurvived(end);
  const cellMarks = end.plan.cells
    .map((c, i) => ({ tick: c.t0, x: c.x >> 8, y: c.y >> 8, taken: (end.got & (1 << i)) !== 0 }))
    .filter((c) => c.taken || c.tick <= endTick);
  return {
    ...r,
    survived: stormSurvived(end),
    outlasted: allLasted(end),
    hits: end.hits,
    cells: end.cells,
    cellsDealt: stormCellsDealt(end.rev),
    closes: end.closes,
    parts: stormStdParts(end) ?? [],
    path,
    hitMarks,
    closeMarks,
    cellMarks,
    stage: end.lived ? 1 + stormThreeOf(Math.max(1, end.tick)) : stormStage(Math.max(0, endTick - 1)),
  };
}
