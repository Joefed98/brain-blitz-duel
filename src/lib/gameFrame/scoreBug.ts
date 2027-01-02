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
 *    publish one (and for every puzzle, which has no live score), the context in quiet text (see `contextLine`: Practice's best, a
 *    room puzzle's place); no gold and no line.
 *
 * With nothing to show (no best yet) it draws nothing at all.
 */
import type { PuzzleType } from "@/lib/duel/types";

/**
 * The games whose canvas HUD already draws the run's score (or points) on a phone, so the bug never shows it again. From
 * `bun scripts/shots/hud-score-probe.ts` (every arcade game's HUD items at 1366x768) and the renderers' sources:
 * Roofbound's "SCORE" chip and Five Hands' "POINTS" chip. Pinball left the list with pinRev 11
 * (22 Dec 2026): its HUD shows the eight objectives, not its points. Gemstone left with its December 2026 look, whose signed header carries the score. score-bug-check proves the list against the renderers and fails on a new score-like HUD label.
 */
export const HUD_SHOWS_SCORE: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["flip", "fivehands"]);

/**
 * The games that publish the run's live score: the stages built on ArcadeCanvasStage (which publishes `game.score(state)` once
 * a second while something asks) and the fourteen that run their own frame loop (Breaker, Tempo, Hover, Rally, Meteor, Pinball,
 * Spacewalk, High Rise, Coral Pop, Gemstone, Ball Tracker, Bonk, Tenfall, Pull!), which call `useLiveScorePublisher` (stage 2a PR 2b). A game that
 * publishes nothing would show a permanent "0", so one is listed only once its stage publishes. score-bug-check proves this
 * list against src/puzzles. Changed with Joe's approval, 1 Dec 2026: Bonk, Tenfall and Pull! publish (stage 3 PR 2).
 */
export const LIVE_SCORE_GAMES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "alleyroll",
  "puckrush",
  "touchdown",
  "bringdown",
  "pastlives",
  "sender",
  "swallow",
  "flail",
  "balltrack",
  "downhill",
  "slipstream",
  "stampede",
  "goldrush",
  "bastion",
  "beat",
  "bintoss",
  "blockfall",
  "breaker",
  "bubble",
  "bullseye",
  "burst",
  "clayshoot",
  "cross",
  "curling",
  "fivehands",
  "flip",
  "freecell",
  "freekick",
  "golfsol",
  "nightshift",
  "homerun",
  "hotfloor",
  "hover",
  "inkbridge",
  "junction",
  "landing",
  "fragile",
  "onematch",
  "tightfit",
  "mahjong",
  "matchup",
  "minesweeper",
  "minigolf",
  "muggins",
  "orbit",
  "vertigo",
  "outpost",
  "pokersquares",
  "pinball",
  "pool",
  "pyramid",
  "racing",
  "rummy",
  "reactor",
  "rally",
  "ricochet",
  "rooftop",
  "skyline",
  "snake",
  "stroop",
  "swerve",
  "swing",
  "tendrop",
  "tilt",
  "tripeaks",
  "wavefront",
  "whack",
  "wordfall",
  // The Storm (Joulz, 18 Dec 2026): an ArcadeCanvasStage whose HUD shows no score.
  "storm",
  // Charge & Bank (Joulz, 18 Dec 2026): an ArcadeCanvasStage whose HUD shows no score.
  "chargebank",
  // Circuit Duel (Joulz, 18 Dec 2026): an ArcadeCanvasStage whose HUD shows no score.
  "circuit",
  // The Divide (Joulz, 19 Dec 2026): an ArcadeCanvasStage whose HUD shows no score.
  "divide",
  // One Bolt and Hit Me (27 Dec 2026): ArcadeCanvasStages whose HUDs show no score.
  "onebolt",
  "hitme",
  "allrounder",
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
 * The context line (the header build, 30 Nov 2026; Joe's choice of version B): quiet text where the bug has no live number to carry
 * the figure. Practice says your best ("Best 132") for a puzzle, or a game whose canvas HUD already draws the run's score; a
 * room puzzle says the room place (the route's note, "2nd of 6"); nothing else says anything: a room's arcade round has its race
 * strip, the Daily has no context, and a live number has nothing under it. In arcade Practice a live number marks your best with a
 * cyan tick on its fine line instead (ScoreBug). Null: nothing to show.
 */
export function contextLine(mode: ScoreMode, value: number | null, note: unknown, arcade = false): { source: "best" | "place"; text: unknown } | null {
  if (mode === "practice") return value === null ? null : { source: "best", text: `Best ${value}` };
  if (mode === "room" && !arcade && note) return { source: "place", text: note };
  return null;
}

/** Overcharge's sub-line (lane C's window, 8 s): "Double points · 6s", counting down in whole seconds (the second it is in). */
export function overchargeLine(msLeft: number): string {
  return `Double points · ${Math.max(1, Math.ceil(msLeft / 1000))}s`;
}

/** The line's fill: the score's share of its ceiling, 0 to 1 (the ceiling is 200: lib/duel/roundMax.ts SCORE_CEILING). */
export function scoreShare(score: number, ceiling: number): number {
  if (!(ceiling > 0) || !Number.isFinite(score)) return 0;
  return Math.min(1, Math.max(0, score / ceiling));
}
