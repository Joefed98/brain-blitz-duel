/**
 * Matchmaker `pairRev 6` (docs/gameplay/games/pairmatch.md): the whole board shows for a level's memorising time, then
 * turns face down and the 90 s of play begin. No gold pair and no streak points: a finish is 150 + speed (measured from
 * the end of the preview) + memory accuracy, less 2 for each memory mistake (attentionLevels.ts `pairMemoryMisses`: the
 * first card's partner had been turned over in play and was still on the board). A mismatch with an unknown partner costs
 * time only. The answer is the flip list alone, so nothing of the preview can enter the recall history.
 * Shared by phone and server, pure.
 */
import type { Level } from "@/lib/levels/levels";
import { levelPaceLive } from "../levelPace";
import { puzzleScoreList } from "../scoreList";
import { PAIR_SHAPES_PLAY, type PairPuzzleData } from "../types";

export const PAIR_REV_PLAY = 6;

/** What a stored round is played and graded on. */
export interface PairPlayRules {
  /** How long the board shows face up before the play clock starts (part of the round clock, never of the speed). */
  previewMs: number;
  /** Speed is full when finished this many seconds after the preview. */
  fullByS: number;
}

export interface PairPlayLevel extends PairPlayRules {
  pairs: number;
  /** The play clock, after the preview. */
  playMs: number;
  /** How many of the ten card pictures a board draws from (each in up to five colours). */
  shapes: number;
}

/**
 * Agreed: the pairs, previews and 90 s of play. Trial: the full-speed times (each leaves a perfect memory about 0.7 s a
 * flip or more) and how many pictures a board mixes (fewer: more cards share a picture and differ only in colour).
 */
export const PAIR_PLAY_LEVELS: Readonly<Record<Level, PairPlayLevel>> = {
  easy: { pairs: 8, previewMs: 4_000, playMs: 90_000, fullByS: 35, shapes: 8 },
  normal: { pairs: 15, previewMs: 6_000, playMs: 90_000, fullByS: 50, shapes: 8 },
  hard: { pairs: 21, previewMs: 8_000, playMs: 90_000, fullByS: 65, shapes: 8 },
  expert: { pairs: 28, previewMs: 10_000, playMs: 90_000, fullByS: 80, shapes: PAIR_SHAPES_PLAY.length },
};

export const PAIR_PLAY_STD = {
  speed: 30,
  accuracy: 20,
  /** Off the accuracy points for each memory mistake (at most one a mismatched turn). */
  perMistake: 2,
  /** Unfinished: this many points times the share of pairs matched (the shared default). */
  share: 130,
} as const;

/** The stored rules of a pairRev 6 round, or null for every older stamp. */
export function pairPlay(p: unknown): PairPlayRules | null {
  const s = p as Partial<PairPuzzleData> | null | undefined;
  return s && s.type === "pairmatch" && (s.pairRev ?? 0) >= PAIR_REV_PLAY && s.play ? s.play : null;
}

const lv = (l: Level) => `${PAIR_PLAY_LEVELS[l].pairs} pairs, ${PAIR_PLAY_LEVELS[l].previewMs / 1000} s to look`;
const PAIR_WORDS: Readonly<Record<number, string>> = { 15: "fifteen" };

/** The help at a level; `total` is the caller's (the shared texts fill their own mark in). */
export function pairPlayHelp(level: Level, total: number, levelsLine: boolean) {
  const row = PAIR_PLAY_LEVELS[level];
  const look = row.previewMs / 1000;
  return {
    goal: `Find all ${PAIR_WORDS[row.pairs] ?? row.pairs} pairs.`,
    how: [
      { action: "Learn the cards,", detail: "then turn over two that match." },
      { action: `Look for ${look} seconds,`, detail: levelPaceLive() ? "then the cards turn over and play begins." : `then the cards turn over and ${row.playMs / 1000} s of play begin.` },
      { action: "Tap two cards", detail: "to turn them over." },
      { action: "A match stays up;", detail: "a miss flips back (tap another card to skip the wait)." },
      { action: "Memory mistake:", detail: "missing a pair when you had already turned its other card over in play.", helpOnly: true },
      { action: "An unknown partner", detail: "costs time only. The opening look never counts against you.", helpOnly: true },
      ...(levelsLine ? [{ action: "Levels:", detail: `Easy ${lv("easy")}; Hard ${lv("hard")}; Expert ${lv("expert")}.`, helpOnly: true }] : []),
    ],
    score: puzzleScoreList({
      finish: `match all ${row.pairs} pairs`,
      speed: { max: PAIR_PLAY_STD.speed, fullByS: row.fullByS, note: "counted from when the cards turn over" },
      bonuses: [{ label: "Memory", how: `less ${PAIR_PLAY_STD.perMistake} for each memory mistake`, max: PAIR_PLAY_STD.accuracy }],
      unfinished: "the share of pairs matched",
      total,
    }),
  };
}

export const PAIR_PLAY_INTRO = "Match every pair; bonuses for speed and few memory mistakes. Up to {max}.";
