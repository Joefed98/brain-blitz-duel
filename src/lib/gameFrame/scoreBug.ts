/**
 * The score bug's rules (stage 2a PR 2, 29 Nov 2026; Joe's decisions of the same day). Pure and presentation only: nothing
 * here reads a sim, a grade or a score; the live figure is the one the arcade stage already publishes for the Cabinet
 * (src/lib/rated/liveScore.ts) and is only ever read.
 *
 * The bug is the score in the game header's right slot (the Cabinet's score card on a computer), with no box, background or
 * border (Joe's design "F without the bolt", 29 Nov 2026). It shows
 *
 *  - an arcade game's own live run score, a large gold number with a fine gold line under it that fills towards the
 *    score's ceiling (200) at the score's share; or
 *  - where the live figure would only repeat a number the game's own canvas HUD already draws, or the game does not
 *    publish one (and for every puzzle, which has no live score), the context in quiet text: "Best 132" in Practice, the
 *    room place ("2nd of 6") in a room, the place (else the Daily total) in the Daily; no gold and no line.
 *
 * With nothing to show (no best yet) it draws nothing at all.
 */
import type { PuzzleType } from "@/lib/duel/types";

/**
 * The games whose canvas HUD already draws the run's score (or points) on a phone, so the bug never shows it again. From
 * `bun scripts/shots/hud-score-probe.ts` (every arcade game's HUD items at 1366x768) and the renderers' sources:
 * Gemstone's "Score" pill, Roofbound's "SCORE" chip, Five Hands' "POINTS" chip and Pinball's points count (its main
 * count, no label). score-bug-check proves the list against the renderers and fails on a new score-like HUD label.
 */
export const HUD_SHOWS_SCORE: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["matchup", "flip", "fivehands", "pinball"]);

/**
 * The games that publish the run's live score: the stages built on ArcadeCanvasStage (which publishes `game.score(state)` once
 * a second while something asks) and the eleven that run their own frame loop (Breaker, Tempo, Hover, Rally, Meteor, Pinball,
 * Spacewalk, High Rise, Coral Pop, Gemstone, Ball Tracker), which call `useLiveScorePublisher` (stage 2a PR 2b). A game that
 * publishes nothing would show a permanent "0", so one is listed only once its stage publishes. score-bug-check proves this
 * list against src/puzzles.
 */
export const LIVE_SCORE_GAMES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "alleyroll",
  "balltrack",
  "bastion",
  "beat",
  "blockfall",
  "breaker",
  "bubble",
  "burst",
  "cross",
  "curling",
  "fivehands",
  "flip",
  "freecell",
  "freekick",
  "golfsol",
  "homerun",
  "hotfloor",
  "hover",
  "inkbridge",
  "junction",
  "mahjong",
  "matchup",
  "minesweeper",
  "minigolf",
  "muggins",
  "orbit",
  "pokersquares",
  "pinball",
  "pool",
  "pyramid",
  "racing",
  "rally",
  "ricochet",
  "rooftop",
  "skyline",
  "snake",
  "stroop",
  "swing",
  "tilt",
  "tripeaks",
  "wavefront",
  "wordfall",
] as PuzzleType[]);

export type ScoreMode = "practice" | "room" | "daily";

/** The round's mode from GameLayout's context label: "Practice", "Daily", or a room's "Round n of N". */
export function scoreModeOf(label: unknown): ScoreMode {
  return label === "Practice" ? "practice" : label === "Daily" ? "daily" : "room";
}

/** Whether the bug shows this game's own live run score (a publishing stage whose HUD doesn't already show it). */
export function showsLiveScore(type: PuzzleType | undefined, arcade: boolean): boolean {
  return Boolean(arcade && type && LIVE_SCORE_GAMES.has(type) && !HUD_SHOWS_SCORE.has(type));
}

export interface ScoreFace {
  /** The live run score (a gold number and its line), or the context in quiet text. */
  live: boolean;
  mode: ScoreMode;
}

export function scoreFace(o: { type: PuzzleType | undefined; arcade: boolean; mode: ScoreMode }): ScoreFace {
  return { live: showsLiveScore(o.type, o.arcade), mode: o.mode };
}

/**
 * The context line, from what the route hands in: Practice's best ("Best 132"), a room's place (the route's note: "2nd of 6", or
 * a one-on-one's opponent), else its total; the Daily's place, else its total. Null: nothing to show.
 */
export function contextLine(mode: ScoreMode, value: number | null, note: unknown): { source: "best" | "place" | "total" | "daily"; text: unknown } | null {
  if (mode === "practice") return value === null ? null : { source: "best", text: `Best ${value}` };
  if (note) return { source: "place", text: note };
  if (value === null) return null;
  return mode === "daily" ? { source: "daily", text: `Daily ${value}` } : { source: "total", text: `Total ${value}` };
}

/** The line's fill: the score's share of its ceiling, 0 to 1 (the ceiling is 200: lib/duel/roundMax.ts SCORE_CEILING). */
export function scoreShare(score: number, ceiling: number): number {
  if (!(ceiling > 0) || !Number.isFinite(score)) return 0;
  return Math.min(1, Math.max(0, score / ceiling));
}
