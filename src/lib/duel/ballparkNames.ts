/**
 * Ballpark `ballparkRev 3` (26 Dec 2026, "Game changes, Puzzles A"): the same three lines of five marks, but the steps
 * take turns: place a number, then name one that is already marked, from four choices. A right name is worth a perfect
 * mark and stays on the ruler with its value, a landmark for the numbers still to place on that line; a wrong one earns
 * nothing and leaves none. The round is 70 s. Scoring keeps ballparkRev 2's shape (ballparkLines.ts). The choices are
 * public and where the mark stands is on screen; the value itself stays with the server's `values`. Pure, shared.
 */
import type { Level } from "../levels/levels";
import { BALLPARK_LINES_LEVELS } from "./ballparkLines";
import { numlineShare, NUMLINE_ITEMS, NUMLINE_SCALE, NUMLINE_STAGES } from "./numline";
import type { NumlineLevelSettings } from "./numlineLevels.server";
import type { NumlineName, NumlineStageData } from "./types";

export const BALLPARK_REV_NAMES = 3;

/* All Trial. */
export const BALLPARK_NAMES_CLOCK_S = 70;
export const BALLPARK_NAMES_FULL_BY_S = 45;
export const BALLPARK_NAMES_EXPERT = { clockS: 65, fullByS: 42 } as const;
export const BALLPARK_NAME_CHOICES = 4;
/** How far apart the four choices sit, as a share of the line: always wider than the level's full-credit band. */
export const BALLPARK_NAME_GAP: Readonly<Record<Level, number>> = { easy: 0.08, normal: 0.05, hard: 0.07, expert: 0.09 };
/** A mark to name keeps this far from the line's ends, its dashes and the line's other marks. */
export const BALLPARK_NAME_END = 0.06;
export const BALLPARK_NAME_CLEAR = 0.015;
export const BALLPARK_NAME_APART = 0.05;

/** The level's lines and dashes as before, on the shorter clock. */
export function ballparkNamesLevel(level: Level): NumlineLevelSettings {
  const clock = level === "expert" ? BALLPARK_NAMES_EXPERT : { clockS: BALLPARK_NAMES_CLOCK_S, fullByS: BALLPARK_NAMES_FULL_BY_S };
  return { ...BALLPARK_LINES_LEVELS[level], ...clock };
}

/** Whether step `i` of line `s` names a mark: the two kinds take turns through the whole round, a placement first. */
export const ballparkNames = (s: number, i: number): boolean => (s * NUMLINE_ITEMS + i) % 2 === 1;
/** Seven marks to name, eight numbers to place. */
export const BALLPARK_NAMES_TOTAL = Math.floor((NUMLINE_STAGES * NUMLINE_ITEMS) / 2);

/** True on a stored Ballpark whose steps take turns. */
export function ballparkNamesDealt(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; ballparkRev?: number } | null;
  return !!p && p.type === "numline" && (p.ballparkRev ?? 0) >= BALLPARK_REV_NAMES;
}

/** The step's mark to name, or null where a number is placed. */
export const nameAt = (stage: Pick<NumlineStageData, "names">, i: number): NumlineName | null => stage.names?.[i] ?? null;

/** What a choice is sent as: its own spot on the line, 0 to 10,000, as a placement is. */
export const nameSpot = (stage: Pick<NumlineStageData, "lo" | "hi">, value: number): number => Math.round(numlineShare(stage, value) * NUMLINE_SCALE);

/** The step a line's values are rounded to (0.01 on 0 to 1, 0.1 to 10, whole to 100 and across zero, then 10 and 100). */
export function nameStep(stage: Pick<NumlineStageData, "lo" | "hi">): number {
  const span = stage.hi - stage.lo;
  return span <= 1 ? 0.01 : span <= 10 ? 0.1 : span <= 200 ? 1 : span <= 1000 ? 10 : 100;
}

/** A value as the game writes it: "0.37", "−45", "3,400". */
export function nameText(value: number): string {
  const r = Math.round(Math.abs(value) * 1000) / 1000;
  return `${value < 0 ? "−" : ""}${r >= 1000 ? r.toLocaleString("en-GB") : r}`;
}

/** The value a mark to name stands at, as the game writes it: the choice whose own spot is the mark. */
export function nameValueText(stage: Pick<NumlineStageData, "lo" | "hi">, name: NumlineName): string {
  const value = name.choices.find((c) => nameSpot(stage, c) === name.at);
  return value === undefined ? "" : nameText(value);
}
