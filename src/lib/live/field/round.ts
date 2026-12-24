/**
 * A live match as a round (docs/live/server-plan.md 2.7). The dealt puzzle keeps its game's own type and seed and carries a
 * stamp, `liveField`; a puzzle without it is an ordinary round and nothing here touches it. What the server stores for each
 * player is the same record, with the match's own result beside it, so the match decides who won the round. Pure; small
 * enough for the phone (it imports no game).
 */
import type { Graded } from "@/lib/duel/resultShape";
import type { PuzzleData } from "@/lib/duel/types";
import type { AnyFieldGame, FieldResult, FieldSetup } from "./game";
import { FIELD_AWAY_MS, FIELD_COUNTDOWN_MS, FIELD_RESUME_MS, FIELD_WAIT_MS } from "./protocol";

/** The stamp: the live game's registry id and its rules revision (games.ts). */
export interface LiveFieldStamp {
  id: string;
  rev: number;
}

/** Whether a room would need this round to settle who won it: the last one, with nothing between the two so far. */
export function liveDecider(round: number, roundCount: number, lead: number): boolean {
  return round >= roundCount && lead === 0;
}

export function liveFieldOf(puzzle: PuzzleData | null | undefined): LiveFieldStamp | null {
  const s = (puzzle as { liveField?: Partial<LiveFieldStamp> } | null | undefined)?.liveField;
  return s && typeof s.id === "string" && typeof s.rev === "number" ? { id: s.id, rev: s.rev } : null;
}

/** The longest a live round's phase can need: the wait, the count, the match, and two restarts. The settle ends it sooner. */
export const liveRoundMs = (game: AnyFieldGame): number =>
  FIELD_WAIT_MS + FIELD_COUNTDOWN_MS + Math.ceil(((game.runTicks + game.delayTicks) * 1000) / 60) + 2 * (FIELD_AWAY_MS + FIELD_RESUME_MS);

/** An ordinary dealt puzzle as a live round: its own type, seed and level, played as this live game. */
export function dealtLive<T extends PuzzleData>(puzzle: T, game: AnyFieldGame): T {
  return { ...puzzle, liveField: { id: game.id, rev: game.rev }, timeLimitMs: liveRoundMs(game) };
}

/** `extra.live` on each stored result: with the round's seed, all a replay needs. */
export interface LiveFieldExtra extends LiveFieldStamp, FieldResult {
  setup: FieldSetup;
  /** This row's seat in the match, and the room's slot at every seat. */
  seat: number;
  slots: number[];
}

/** One seat's stored grade. `score` is the game's own (`FieldGame.score`). */
export function liveGraded(stamp: LiveFieldStamp, setup: FieldSetup, slots: number[], record: string, result: FieldResult, seat: number, score: number): Graded {
  return {
    answer: record,
    isCorrect: result.winner === seat,
    score,
    reactionAvgMs: null,
    correctCount: result.points[seat] ?? 0,
    errors: null,
    extra: { live: { ...stamp, ...result, setup, seat, slots } satisfies LiveFieldExtra },
    // Both played the same clock, so time never separates them.
    storedMs: 0,
  };
}
