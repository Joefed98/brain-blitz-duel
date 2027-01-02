/**
 * The scoring standard's numbers for Pattern and Logic, first half (docs/scoring-standard.md, "Pattern and Logic (first
 * half) decisions"): Gridlock, Tessellate, Skid, Topsy-Turvy, Gradient, Turntable, Lightbender, Chroma Lines, Pipeline
 * and Heave. The server's grader (pattern.server.ts) scores with them and the help and intro texts
 * (patternText.ts) quote them, so the two never drift. Shared, pure.
 */
import { paceFullByS } from "../levelPace";
import { paceFullByS } from "../levelPace";
import type { PuzzleType } from "../types";
import { blockLevelFullByS } from "../blockParty";
import { pushLevelFullByS } from "../pushLevels";
import { patternLevelFullByS } from "./plLevelSpeed";

export type PatternStdType = "unblock" | "blockparty" | "iceslide" | "gravity" | "tiles" | "rings" | "laser" | "flow" | "pipes" | "push";

export const PATTERN_STD_TYPES: readonly PatternStdType[] = ["unblock", "blockparty", "iceslide", "gravity", "tiles", "rings", "laser", "flow", "pipes", "push"];

export function isPatternStdType(type: PuzzleType | string): type is PatternStdType {
  return (PATTERN_STD_TYPES as readonly string[]).includes(type);
}

/** Gradient's stamp with full speed within 30 s (28 Oct 2026), and tilesRev 5's full-speed time. */
export const TILES_REV_FAST = 6;
export const TILES_REV5_FULL_BY_S = 80;

/**
 * Chroma Lines from flowRev 3 (the Pattern overhaul, levels, 16 Nov 2026): full speed by FLOW_REV3_FULL_BY_S on
 * Normal (a strong player's finish; flowRev 2 and older keep PATTERN_STD.flow's 20 s) and by each level's own
 * `fullByS` (flow.levels.ts) on Easy, Hard and Expert.
 */
export const FLOW_REV_LEVELS = 3;
export const FLOW_REV3_FULL_BY_S = 30;

export function flowFullByS(puzzle: { flowRev?: number; level?: unknown }): number {
  if ((puzzle.flowRev ?? 0) < FLOW_REV_LEVELS) return PATTERN_STD.flow.fullByS;
  // A level round: its stamped time (D4, 22 Nov 2026), else the time its level had when it was dealt (plLevelSpeed.ts).
  return patternLevelFullByS("flow", puzzle) ?? FLOW_REV3_FULL_BY_S;
}

/**
 * Lightbender from laserRev 4 (the Pattern overhaul, levels, 16 Nov 2026): full speed by LASER_REV4_FULL_BY_S on
 * Normal (a strong player's finish: the Near-perfect kit's 90th percentile is 28 s; laserRev 3 and older keep
 * PATTERN_STD.laser's 15 s) and by each level's own `fullByS` (laser.levels.ts) on Easy, Hard and Expert.
 */
export const LASER_REV_LEVELS = 4;
export const LASER_REV4_FULL_BY_S = 30;

export function laserFullByS(puzzle: { laserRev?: number; level?: unknown }): number {
  const pace = paceFullByS(puzzle);
  if (pace !== null) return pace;
  if ((puzzle.laserRev ?? 0) < LASER_REV_LEVELS) return PATTERN_STD.laser.fullByS;
  // A level round: its stamped time (D4, 22 Nov 2026), else the time its level had when it was dealt (plLevelSpeed.ts).
  return patternLevelFullByS("laser", puzzle) ?? LASER_REV4_FULL_BY_S;
}

/** The full-speed time a puzzle on the standard is graded with, by its stamp (Gradient's and Chroma Lines' moved). */
export function patternFullByS(type: PatternStdType, puzzle: { tilesRev?: number; blockRev?: number; flowRev?: number; laserRev?: number; level?: unknown }): number {
  // The level pace (paceRev 1, 2 Jan 2027): every level's own time rides on the deal, Normal's too.
  const pace = paceFullByS(puzzle);
  if (pace !== null) return pace;
  if (type === "tiles" && (puzzle.tilesRev ?? 0) < TILES_REV_FAST) return TILES_REV5_FULL_BY_S;
  if (type === "flow") return flowFullByS(puzzle);
  // Lightbender's levels (the Pattern overhaul, stage 3): laserRev 4's Normal 30 s and each level's own time.
  if (type === "laser") return laserFullByS(puzzle);
  // Gridlock's levels (the Pattern overhaul, stage 3): a board dealt at a level is full speed by its level's time
  // (unblock.levels.ts `speedFullByS`); Normal and every puzzle dealt before levels keep 40 s.
  // From D4 (22 Nov 2026) the level's time rides on the deal (`levelFullByS`); a level round dealt before keeps its
  // level's time then (plLevelSpeed.ts PRE_D4_LEVEL_FULL_BY_S).
  if (type === "unblock" && puzzle.level !== undefined) {
    const own = patternLevelFullByS("unblock", puzzle);
    if (own !== null) return own;
  }
  // Tessellate's levels (the Pattern overhaul, stage 3): a board dealt at a level is full speed by its level's time.
  if (type === "blockparty") {
    const own = blockLevelFullByS(puzzle);
    if (own !== null) return own;
  }
  // Pipeline's levels (Joe, 16 Nov 2026): a board dealt at a level is full speed by its level's `speedFullByS` where it
  // sets one (Expert 90 s); every other level, Normal and every board dealt before levels keep the game's 60 s.
  const fillByS = (puzzle as { fillByS?: number }).fillByS;
  if (type === "pipes" && fillByS) return fillByS;
  if (type === "pipes" && puzzle.level !== undefined) {
    const own = patternLevelFullByS("pipes", puzzle);
    if (own !== null) return own;
  }
  // Heave's levels (stage 3): a board dealt at a level is full speed by its level's time (Normal keeps 45 s).
  if (type === "push") {
    const own = pushLevelFullByS({ type, ...puzzle });
    if (own !== null) return own;
  }
  return PATTERN_STD[type].fullByS;
}

/** Unfinished credit by share (the "up to 120 by share … + up to 10 early" rows). */
export const SHARE_CREDIT = 120;
export const SHARE_EARLY = 10;

export interface PatternStdRules {
  /** Speed points, full when solved within `fullByS` seconds of play, then down to 0 at the buzzer. */
  speed: number;
  fullByS: number;
  /** Par bonus (moves, swaps, tilts, turns, pushes): full at par, 0 at twice par. */
  par?: number;
}

export const PATTERN_STD: Record<PatternStdType, PatternStdRules> = {
  unblock: { speed: 30, fullByS: 40, par: 20 },
  blockparty: { speed: 40, fullByS: 40 },
  iceslide: { speed: 30, fullByS: 60 },
  // The brief's 60 s of a 90 s clock, on Topsy-Turvy's real 120 s clock.
  gravity: { speed: 30, fullByS: 80, par: 5 },
  // Full speed within 30 s from tilesRev 6 (28 Oct 2026); tilesRev 5 (the brief's 40 s of a 60 s clock on Gradient's
  // real 120 s clock) keeps TILES_REV5_FULL_BY_S.
  tiles: { speed: 35, fullByS: 30, par: 15 },
  rings: { speed: 35, fullByS: 40, par: 15 },
  laser: { speed: 40, fullByS: 15 },
  flow: { speed: 40, fullByS: 20 },
  pipes: { speed: 40, fullByS: 60, par: 10 },
  push: { speed: 25, fullByS: 45, par: 15 },
};

/** Tessellate: per piece on its solution cells, its early extra, and the shared "right first time" bonus. */
export const BLOCK_STD = { perPiece: 13, earlyPerPiece: 1.4, firstTime: 10 } as const;
/** Skid: the ice gems' bonus, shared across the gems. */
export const ICE_STD = { gems: 20 } as const;
/** Topsy-Turvy: the stars' bonus, shared across the stars. */
export const TOPSY_STD = { stars: 15 } as const;
/** Lightbender: per gem lit, its early extra, fewer mirrors (full at the solution's count, 0 at twice) and a first-shot solve. */
export const LASER_STD = { perGem: 20, earlyPerGem: 1.5, mirrors: 5, firstShot: 5 } as const;
/** Lightbender on laserRev 5 (22 Dec 2026, trials): 30 for time, 20 for the fewest mirrors; the first-shot award is gone. */
export const LASER_GLASS_STD = { speed: 30, mirrors: 20, perGem: 20, earlyPerGem: 1.5 } as const;
/** Pipeline on pipesRev 6 (22 Dec 2026, trials): the fill time, and the fewest quarter turns. */
export const PIPES_VALVE_STD = { speed: 30, turns: 20 } as const;
/** Tessellate on blockRev 5 (22 Dec 2026, trials): 20 less 5 for each drop that makes a clash; unfinished, 100 for squares and 30 for joins. */
export const BLOCK_JOIN_STD = { speed: 30, clean: 20, perClash: 5, covered: 100, joins: 30 } as const;
/** Chroma Lines: no path redrawn, less this per redraw. */
export const FLOW_STD = { clean: 10, perRedraw: 2.5 } as const;
/** Chroma Lines on flowRev 5 (22 Dec 2026, trials): what each finished connection broken later costs, whatever broke it. */
export const FLOW_LANES_STD = { speed: 30, clean: 20, perBreak: 4 } as const;
/** flowRev 5: how long the finger holds on a finished line before it is cut, while the line shows what it is about to lose. */
export const FLOW_CUT_HOLD_MS = 250;
/** Heave: per crate on a marking, its early extra, and the gold crate on its gold mark. */
/** Heave on pushRev 5 (22 Dec 2026): no gold bonus; moves are worth 20. The unfinished numbers stay PUSH_STD's. */
export const PUSH_PLATE_STD = { speed: 30, moves: 20 } as const;
export const PUSH_STD = { perCrate: 24, earlyPerCrate: 2, gold: 10 } as const;
