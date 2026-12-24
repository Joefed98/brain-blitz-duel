/**
 * The scenes looks-logic-c.ts pictures: each game's signed board (read off its signed sheet, so ours lies beside the same
 * position), one dealt board at every level, the win and each loss at the moments the sheet draws, and the box.
 */
import type { Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";

export interface Scene {
  name: string;
  mount: { puzzle: PuzzleData; state?: Record<string, unknown>; left?: number; total?: number; locked?: boolean; reveal?: { answer: string; correct: boolean; score: number }; intro?: boolean };
  wait?: number;
  act?: (page: Page) => Promise<void>;
  end?: Record<string, unknown>;
  /** ms into the finish that is drawn. */
  at?: number;
  box?: Record<string, unknown>;
  boxAt?: number;
}

export type Level = "easy" | "normal" | "hard" | "expert";
export const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];
export const deal = (type: PuzzleType, level: Level, seed = 41): PuzzleData => withSeededRandom(seed, () => generatePuzzle(type, { level } as never));

/** The performance box's values for a picture: a possible stored score, its stored parts and the reveal's own line. */
export function boxOf(win: boolean, value: number, parts: [string, number, number | null][], line: string, shown = 1) {
  return {
    outcome: win ? { result: "win" } : { result: "loss", cause: "clock" },
    score: { shown: Math.round(value * shown), value, max: 200, text: String(Math.round(value * shown)), pending: false },
    parts: parts.map(([name, v, max]) => ({ name, shown: Math.round(v * shown), value: v, max })),
    line,
    still: false,
  };
}

export const WIN = { outcome: { result: "win" } };
export const LOSS = { outcome: { result: "loss", cause: "clock" } };

import { shikakuScenes } from "./looks-logic-c/shikaku";
import { sudokuScenes } from "./looks-logic-c/sudoku";
import { tentsScenes } from "./looks-logic-c/tents";
import { towerScenes } from "./looks-logic-c/tower";
import { trailScenes } from "./looks-logic-c/trail";

export const SCENES: Record<string, Scene[]> = { shikaku: shikakuScenes(), sudoku: sudokuScenes(), tents: tentsScenes(), tower: towerScenes(), trail: trailScenes() };
