/**
 * Colour Flood on its agreed rules (floodRev 4, 22 Dec 2026; docs/gameplay/games/flood.md, the version to test): two
 * fronts with a colour row each (agreed/floodFronts.ts), the other front's colour locked from Normal, a matching join
 * on Expert, par + 6 moves. Pure; shared.
 */
import { FLOOD_WIDE_COLS } from "../floodWide";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { FloodPuzzleData } from "../types";
import { replayFloodFronts, type FloodFrontReplay, type FloodFrontRules } from "./floodFronts";

export const FLOOD_REV_AGREED = 4;

export type FloodAgreedLevel = "easy" | "normal" | "hard" | "expert";

export interface FloodLevelRules extends FloodFrontRules {
  rows: number;
  colours: number;
  /** Smoothing passes when painting (fewer = more, smaller patches). */
  smooth: number;
  stones: number;
  /** The exact par's band. */
  par: readonly [number, number];
  /** The least share of touching patches that meet along one square edge only (Hard's narrow connections). */
  narrow: number;
  timeLimitMs: number;
  fullByS: number;
}

/** Trial values, for Joe's tuning. The boards are built to them by scripts/flood-agreed-bank.ts. */
export const FLOOD_AGREED = {
  cols: FLOOD_WIDE_COLS,
  speed: 30,
  par: 20,
  /** Moves over par: the limit, and where the par bonus reaches 0. */
  spare: 6,
  /** Unfinished: up to this for the share captured × the share of useful paints, */
  share: 120,
  /** and up to this for how early it was captured. */
  early: 10,
  /** No round of the colours, repeated blindly on one front, may flood a board within par + this (Normal and up). */
  cycleSpare: 2,
  levels: {
    easy: { rows: 10, colours: 4, smooth: 2, stones: 0, lock: false, match: false, par: [6, 8], narrow: 0, timeLimitMs: 60_000, fullByS: 30 },
    normal: { rows: 14, colours: 5, smooth: 2, stones: 0, lock: true, match: false, par: [9, 11], narrow: 0, timeLimitMs: 60_000, fullByS: 30 },
    hard: { rows: 17, colours: 6, smooth: 1, stones: 0, lock: true, match: false, par: [13, 15], narrow: 0.7, timeLimitMs: 60_000, fullByS: 30 },
    expert: { rows: 24, colours: 6, smooth: 2, stones: 10, lock: true, match: true, par: [14, 17], narrow: 0, timeLimitMs: 75_000, fullByS: 40 },
  } satisfies Record<FloodAgreedLevel, FloodLevelRules> as Record<FloodAgreedLevel, FloodLevelRules>,
} as const;

export function usesFloodAgreed(p: { type?: string; floodRev?: number } | null | undefined): boolean {
  return p?.type === "flood" && (p.floodRev ?? 0) >= FLOOD_REV_AGREED;
}

export const floodRulesOf = (p: FloodPuzzleData): FloodFrontRules => p.fronts ?? { lock: true, match: false };

/** A sent move list: colours 0–5 on the top-left front (and once joined), 10–15 on the bottom-right one. */
export function decodeFloodFronts(raw: string): number[] {
  return String(raw ?? "").split(",").filter((t) => /^1?[0-9]$/.test(t)).map(Number);
}

export function floodFrontsPlayed(p: FloodPuzzleData, moves: readonly number[]): FloodFrontReplay {
  return replayFloodFronts(p.grid, p.cols ?? FLOOD_AGREED.cols, floodRulesOf(p), moves, p.moveLimit ?? null);
}

export const FLOOD_AGREED_INTRO = "Join both corners and flood the board; bonuses for speed and few moves. Up to 200.";

export function floodAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = FLOOD_AGREED.levels;
  const size = (l: FloodLevelRules) => `${FLOOD_AGREED.cols} × ${l.rows} in ${["four", "five", "six"][l.colours - 4]}`;
  const s = (l: FloodLevelRules) => `${l.timeLimitMs / 1000} seconds`;
  return {
    goal: "Flood the whole board from two corners.",
    how: [
      { action: "Tap a colour", detail: "in row A for the top left corner or row B for the bottom right. It takes in touching patches of that colour." },
      { action: "The colour the other corner holds", detail: "is locked. Change that corner to free it." },
      { action: "When the corners touch,", detail: "they join, and one row paints the whole flood." },
      { action: "Moves are limited:", detail: `par + ${FLOOD_AGREED.spare}. A colour you already hold or a locked one spends no move.`, helpOnly: true },
      { action: "Par", detail: "is the fewest moves that flood the board from both corners.", helpOnly: true },
      { action: "Expert’s join:", detail: "touching is not enough. It opens the other corner’s colour, marked Join; pick it to join the two.", helpOnly: true },
      { action: "Levels:", detail: `Easy is ${size(easy)} colours with nothing locked, ${s(easy)}; Normal ${size(normal)}, ${s(normal)}; Hard ${size(hard)} with narrow links, ${s(hard)}; Expert ${size(expert)} with stones the paint never covers and the matching join, ${s(expert)}.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "join the corners and flood the board",
      speed: { max: FLOOD_AGREED.speed, fullByS: normal.fullByS, note: `Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Moves", how: `all at par or under, none at ${FLOOD_AGREED.spare} over`, max: FLOOD_AGREED.par }],
      unfinished: "for the share flooded, how many moves took a patch, and how early",
      total: 200,
    }),
  };
}
