/**
 * The puzzles' level pace (`paceRev` 1, 2 Jan 2027; docs/design/difficulty/puzzle-levels-jan-2027.md): every live puzzle's
 * clock and full-speed time at every level, set from how long a beginner, a good player and a master take on that level's
 * own deals (scripts/difficulty/). It is the last layer of the deal (generate.server.ts): the board and the rules are the
 * game's own, the clock and the par are this table's.
 *
 * - The deal carries `paceRev`, its clock (`timeLimitMs`) and its full-speed second (`levelFullByS`, and the game's own
 *   field for it where the deal has one), so a retune never moves a stored round.
 * - A round without `paceRev` keeps its own clock and par, and grades exactly as before (level-pace-legacy-check).
 * - With any older era pinned (dealEra.ts) nothing here applies; `preLevelPace` pins exactly the deal before this change.
 *
 * Every number is Trial: Joe tunes them. Shared and pure (the deal, the graders and the help texts read it).
 */
import type { Level } from "@/lib/levels/levels";
import { activeDealPins, setDealPin } from "./dealEra";
import { LEVEL_PACE, LEVEL_PACE_1, LEVEL_PACE_2, LEVEL_PACE_SETTINGS, LEVEL_PACE_SETTINGS_2, type Pace } from "./levelPace.data";
import type { PuzzleType } from "./types";

export const PACE_REV = 1;
/** The second lap (2 Jan 2027): the games retuned after the first was measured (LEVEL_PACE_2, LEVEL_PACE_SETTINGS_2). The rest stay on 1. */
export const PACE_REV_2 = 2;
const LAP_2_PIN = "preLevelPace2";

/** Checks written for the stamps before the level pace deal them; returns the previous setting. */
export function pinPreLevelPace(on: boolean): boolean {
  return setDealPin("preLevelPace", on);
}

/** Ball Tracker's old arcade run, which the arcade checks deal beside today's games (as logicDec22/live.ts). */
const MARBLE_PIN = "balltrackPreLogic";

/** True while new deals carry the level pace: no era is pinned (the help and intro texts follow it). */
export function levelPaceLive(): boolean {
  return activeDealPins().every((pin) => pin === MARBLE_PIN || pin === LAP_2_PIN);
}

/** True while new deals carry the second lap (off under `preLevelPace2`, which deals the first exactly). */
export function levelPace2Live(): boolean {
  return levelPaceLive() && !activeDealPins().includes(LAP_2_PIN);
}

/** The stamp a game's new deals carry. */
export function paceRevOf(type: string): number {
  return levelPace2Live() && (type in LEVEL_PACE_2 || LEVEL_PACE_SETTINGS_2.has(type as PuzzleType)) ? PACE_REV_2 : PACE_REV;
}

/** A game's pace at each level, or null for a game this change leaves alone. */
export function paceOf(type: string): Readonly<Record<Level, Pace>> | null {
  return ((levelPace2Live() || !levelPaceLive() ? LEVEL_PACE : LEVEL_PACE_1) as Partial<Record<string, Readonly<Record<Level, Pace>>>>)[type] ?? null;
}

/** True for a stored puzzle dealt on the level pace. */
export function usesLevelPace(puzzle: unknown): boolean {
  const v = (puzzle as { paceRev?: unknown } | null | undefined)?.paceRev;
  return typeof v === "number" && v >= PACE_REV;
}

/** The second by which a level-pace round's speed points are full, or null for every round before it. */
export function paceFullByS(puzzle: unknown): number | null {
  if (!usesLevelPace(puzzle)) return null;
  const v = (puzzle as { levelFullByS?: unknown }).levelFullByS;
  return typeof v === "number" && v > 0 ? v : null;
}

/** Full-speed times some games' deals already carry under their own names, as milliseconds or seconds. */
const OWN_MS = ["fullByMs"] as const;
const OWN_S = ["fullByS", "speedFullByS", "killerFullByS", "fillByS"] as const;

/** A dealt puzzle on its level's pace (unchanged when an era is pinned or the game has none). */
export function dealLevelPace<T extends object>(puzzle: T, level: Level): T {
  const p = puzzle as T & Record<string, unknown>;
  const marble = p["type"] === "balltrack" && activeDealPins().includes(MARBLE_PIN);
  if (levelPaceLive() && LEVEL_PACE_SETTINGS.has(p["type"] as PuzzleType)) return { ...p, paceRev: paceRevOf(String(p["type"])) } as T;
  const pace = levelPaceLive() && !marble ? paceOf(String(p["type"]))?.[level] : undefined;
  if (!pace) return puzzle;
  const out: Record<string, unknown> = { ...p, paceRev: paceRevOf(String(p["type"])), timeLimitMs: pace.timeS * 1000, levelFullByS: pace.fullByS };
  for (const k of OWN_MS) if (typeof p[k] === "number") out[k] = pace.fullByS * 1000;
  for (const k of OWN_S) if (typeof p[k] === "number") out[k] = pace.fullByS;
  // The Attention games keep the numbers a round is graded on together (attentionPlay/, `play`).
  const play = p["play"] as Record<string, unknown> | undefined;
  if (play && typeof play["fullByS"] === "number") out["play"] = { ...play, fullByS: pace.fullByS };
  return out as T;
}
