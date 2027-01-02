/**
 * Tenfall tenRev 9's deal (the agreed gameplay, 22 Dec 2026, docs/gameplay/games/tendrop.md). From the deal's own seed,
 * the first seed whose targets and tiles have a proved route (tenDropRoute.ts) inside the level's full-speed time; the
 * route's tiles are the efficiency par. The stages, with each target's par, are stored whole on the puzzle, so a later
 * change to a level or to the route never moves a stored round. No draw is taken from the room's stream.
 */
import { tdLevelStages, tenDropInit, TD_NORMAL_STREAM_STAGES, TEN_DROP_LANE_REV, TEN_DROP_STREAM_REV, type TenDropStage } from "@/lib/arcade/tenDrop";
import { NORMAL, type Level } from "@/lib/levels/levels";
import { TENFALL_AGREED, TENFALL_LEVELS, TENFALL_PACE_FULL_BY_S, TENFALL_PACE_LEVELS, TENFALL_ROUTE_SPARE_S } from "@/lib/levels/speedLevels";
import { levelPaceLive } from "./levelPace";
import { speedPreAgreedPinned } from "./speedGameplay";
import { tdRoute } from "./tenDropRoute";
import type { PuzzleData, TenDropPuzzleData } from "./types";

/** Seeds tried before the level's own proved one is dealt (about one in two passes at the hardest level). */
const TRIES = 60;
export const TENFALL_PROVED_SEED: Readonly<Record<Level, number>> = { easy: 1000, normal: 1000, hard: 1000, expert: 1000 };
/** The same on the level pace's stages (2 Jan 2027). */
export const TENFALL_PACE_PROVED_SEED: Readonly<Record<Level, number>> = { ...TENFALL_PROVED_SEED, easy: 1005 };

export function tenfallAgreedStages(level: Level): TenDropStage[] {
  const base = level === NORMAL ? TD_NORMAL_STREAM_STAGES : tdLevelStages((levelPaceLive() ? TENFALL_PACE_LEVELS : TENFALL_LEVELS)[level as "easy" | "hard" | "expert"]);
  const { mix } = TENFALL_AGREED[level as keyof typeof TENFALL_AGREED];
  const { fullByS } = levelPaceLive() ? { fullByS: TENFALL_PACE_FULL_BY_S[level as keyof typeof TENFALL_PACE_FULL_BY_S] } : TENFALL_AGREED[level as keyof typeof TENFALL_AGREED];
  const each = Math.floor((fullByS * 60) / base.length);
  return base.map((stage, i) => ({
    ...stage,
    ...mix,
    parTicks: i === base.length - 1 ? fullByS * 60 - each * (base.length - 1) : each,
  }));
}

/** The stages with each target's par on them, or null when the seed has no route in time. */
export function proveTenfall(seed: number, stages: readonly TenDropStage[]): TenDropStage[] | null {
  const plan = tenDropInit(seed, TEN_DROP_STREAM_REV, stages).plan;
  const route = tdRoute(plan, stages);
  const fullBy = stages.reduce((sum, s) => sum + (s.parTicks ?? 0), 0);
  if (!route || route.endTick > fullBy - TENFALL_ROUTE_SPARE_S * 60) return null;
  return stages.map((stage, i) => ({ ...stage, parTiles: route.taps[i]!.length }));
}

const nextSeed = (seed: number) => (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b) & 0x7fffffff;

export function dealTenfallAgreed(puzzle: PuzzleData, level: Level = NORMAL): PuzzleData {
  if (puzzle.type !== "tendrop" || puzzle.tenRev !== TEN_DROP_LANE_REV || speedPreAgreedPinned()) return puzzle;
  const stages = tenfallAgreedStages(level);
  let seed = puzzle.seed;
  for (let i = 0; i <= TRIES; i++) {
    if (i === TRIES) seed = (levelPaceLive() ? TENFALL_PACE_PROVED_SEED : TENFALL_PROVED_SEED)[level];
    const proved = proveTenfall(seed, stages);
    if (proved) return { ...puzzle, seed, tenRev: TEN_DROP_STREAM_REV, ...(level === "normal" ? { tenStages: proved } : { tenLevel: { stages: proved } }) } satisfies TenDropPuzzleData;
    seed = nextSeed(seed);
  }
  throw new Error("No proved Tenfall deal");
}
