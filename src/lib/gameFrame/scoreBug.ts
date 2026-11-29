/**
 * The score bug's rules (stage 2a PR 2, 29 Nov 2026; Joe's decisions of the same day). Pure and presentation only: nothing
 * here reads a sim, a grade or a score; the live figure is the one the arcade stage already publishes for the Cabinet
 * (src/lib/rated/liveScore.ts) and is only ever read.
 *
 * The bug is the compact panel in the game header's right slot (the Cabinet's score card on a computer). It shows
 *
 *  - an arcade game's own live run score ("Score" over 87), with the place (room, Daily) or the best (Practice) under it; or
 *  - where the live figure would only repeat a number the game's own canvas HUD already draws, or the game does not
 *    publish one, the context instead: the total in a room or the Daily with the place as its label ("2nd of 6" over 412;
 *    "Total" or "Daily" where there is no place), "Best" over the best in Practice. Puzzles have no live score, so they always
 *    show the context. With nothing to show (no best yet) the block draws nothing at all (Joe, 29 Nov 2026).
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
 * The games that publish the run's live score: the stages built on ArcadeCanvasStage (which publishes `game.score(state)`
 * once a second while something asks). The stages that run their own frame loop (Breaker, Tempo, Hover, Rally, Meteor,
 * Pinball, Spacewalk, High Rise, Coral Pop, Gemstone, Ball Tracker) publish nothing yet, so their bug shows the context
 * (never a permanent "0"). score-bug-check proves this list against src/puzzles.
 */
export const LIVE_SCORE_GAMES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "alleyroll",
  "bastion",
  "blockfall",
  "burst",
  "curling",
  "fivehands",
  "flip",
  "freecell",
  "freekick",
  "golfsol",
  "homerun",
  "hotfloor",
  "inkbridge",
  "junction",
  "mahjong",
  "minesweeper",
  "minigolf",
  "muggins",
  "orbit",
  "pokersquares",
  "pool",
  "pyramid",
  "racing",
  "ricochet",
  "rooftop",
  "stroop",
  "swing",
  "tilt",
  "tripeaks",
  "wavefront",
  "wordfall",
] as PuzzleType[]);

export type ScoreMode = "practice" | "room" | "daily";
export type ScoreSource = "run" | "total" | "best" | "daily";

/** The round's mode from GameLayout's context label: "Practice", "Daily", or a room's "Round n of N". */
export function scoreModeOf(label: unknown): ScoreMode {
  return label === "Practice" ? "practice" : label === "Daily" ? "daily" : "room";
}

/** Whether the bug shows this game's own live run score (a publishing stage whose HUD doesn't already show it). */
export function showsLiveScore(type: PuzzleType | undefined, arcade: boolean): boolean {
  return Boolean(arcade && type && LIVE_SCORE_GAMES.has(type) && !HUD_SHOWS_SCORE.has(type));
}

export interface ScoreFace {
  source: ScoreSource;
  /** The small label over the number. */
  label: string;
  /** The number is the run's live score (read from the stage), not the figure the route handed in. */
  live: boolean;
  /**
   * What goes under the number: the route's own note (a room's place, an opponent), a "Best n" line from the route's
   * figure, or nothing.
   */
  note: "given" | "best" | "none";
  /** The route's note, where it has one, is the label (the place over the total) and nothing is drawn under the number. */
  placeAsLabel: boolean;
}

export function scoreFace(o: { type: PuzzleType | undefined; arcade: boolean; mode: ScoreMode }): ScoreFace {
  if (showsLiveScore(o.type, o.arcade)) {
    return { source: "run", label: "Score", live: true, note: o.mode === "practice" ? "best" : "given", placeAsLabel: false };
  }
  if (o.mode === "practice") return { source: "best", label: "Best", live: false, note: "none", placeAsLabel: false };
  if (o.mode === "daily") return { source: "daily", label: "Daily", live: false, note: "none", placeAsLabel: true };
  return { source: "total", label: "Total", live: false, note: "none", placeAsLabel: true };
}
