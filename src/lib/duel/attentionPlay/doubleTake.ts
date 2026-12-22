/**
 * Double Take `spotRev 6` (docs/gameplay/games/spotdiff.md): two different painted scenes, both panels facing the same
 * way, every difference in the visible count (no hidden one, no mirror). The first scene moves on by itself when its last
 * difference is found; the second ends the run on its last. Taps, replay and answer are spotRev 5's ("cells|cells").
 * Shared by phone and server, pure.
 */
import type { Level } from "@/lib/levels/levels";
import { puzzleScoreList } from "../scoreList";
import type { SpotPuzzleData } from "../types";

export const SPOT_REV_PLAY = 6;

/** What a stored round is played and graded on. */
export interface SpotPlayRules {
  /** Differences in each scene. */
  differences: number;
  /** Wrong taps each scene may hold and still finish. */
  misses: number;
  /** Speed is full when finished by this many seconds. */
  fullByS: number;
}

export interface SpotPlayLevel extends SpotPlayRules {
  timeLimitMs: number;
  /** Which of a scene's changes are dealt first: the larger ones, any, or the smaller, subtler ones. */
  lean: "large" | "any" | "small";
}

/** Agreed: the counts, clocks and misses. Trial: every full-speed time. */
export const SPOT_PLAY_LEVELS: Readonly<Record<Level, SpotPlayLevel>> = {
  easy: { differences: 4, misses: 8, timeLimitMs: 60_000, fullByS: 25, lean: "large" },
  normal: { differences: 6, misses: 5, timeLimitMs: 60_000, fullByS: 40, lean: "any" },
  hard: { differences: 8, misses: 3, timeLimitMs: 75_000, fullByS: 60, lean: "small" },
  expert: { differences: 9, misses: 2, timeLimitMs: 90_000, fullByS: 80, lean: "small" },
};

export const SPOT_PLAY_STD = {
  speed: 30,
  accuracy: 20,
  /** Off the accuracy points for each wrong tap across both scenes. */
  perWrong: 5,
  /**
   * Unfinished (Trial): 10 a difference and up to 0.8 for finding it early over Normal's twelve, less 4 a wrong tap. The
   * other levels share the same 120 and 9.6 over their own count, so no level reaches the 130 cap before its last find.
   */
  share: 120,
  early: 9.6,
  wrongCost: 4,
} as const;

/** The stored rules of a spotRev 6 round, or null for every older stamp. */
export function spotPlay(p: unknown): SpotPlayRules | null {
  const s = p as Partial<SpotPuzzleData> | null | undefined;
  return s && s.type === "spotdiff" && (s.spotRev ?? 0) >= SPOT_REV_PLAY && s.play ? s.play : null;
}

const N = SPOT_PLAY_LEVELS.normal;
const lv = (l: Level) => `${SPOT_PLAY_LEVELS[l].differences} a picture, ${SPOT_PLAY_LEVELS[l].misses} misses, ${SPOT_PLAY_LEVELS[l].timeLimitMs / 1000} s`;

export const spotPlayInstructions = () => ({
  goal: "Find six differences in each of two pictures.",
  how: [
    { action: "Compare", detail: "the two panels." },
    { action: "Tap a difference", detail: "in either panel, in any order." },
    { action: "Find all six", detail: "and the second picture opens by itself. One clock runs for both." },
    { action: `${N.misses} misses allowed`, detail: "in each picture; one more and the run can’t count as finished.", helpOnly: true },
    { action: "Next picture", detail: "moves on early; you can’t go back.", helpOnly: true },
    { action: "Levels:", detail: `Easy ${lv("easy")}; Hard ${lv("hard")}, subtler changes; Expert ${lv("expert")}, subtler changes.`, helpOnly: true },
  ],
  score: puzzleScoreList({
    finish: `find all ${2 * N.differences} differences, with at most ${N.misses} wrong taps in each picture`,
    speed: { max: SPOT_PLAY_STD.speed, fullByS: N.fullByS },
    bonuses: [{ label: "Accuracy", how: `less ${SPOT_PLAY_STD.perWrong} for each wrong tap across both pictures`, max: SPOT_PLAY_STD.accuracy }],
    unfinished: `${SPOT_PLAY_STD.share / (2 * N.differences)} for each difference found, more for finding it early`,
    penalties: [`When not finished, each wrong tap costs ${SPOT_PLAY_STD.wrongCost}`],
    total: "{max}" as unknown as number,
  }),
});

export const SPOT_PLAY_INTRO = "Find the differences; bonuses for speed and few wrong taps. Up to {max}.";
