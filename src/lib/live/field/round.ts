/**
 * A live match as a round (docs/live/server-plan.md 2.7). The dealt puzzle keeps its game's own type and seed and carries a
 * stamp, `liveField`; a puzzle without it is an ordinary round and nothing here touches it. What the server stores for each
 * player is the same record, with the match's own result beside it, so the match decides who won the round. Pure; small
 * enough for the phone (it imports no game).
 */
import type { Graded } from "@/lib/duel/resultShape";
import type { PuzzleData } from "@/lib/duel/types";
import { liveRulesOf, type LiveRules } from "../match/rules";
import type { AnyFieldGame, FieldResult, FieldSetup } from "./game";
import { FIELD_AWAY_MS, FIELD_COUNTDOWN_MS, FIELD_RESUME_MS, FIELD_WAIT_MS } from "./protocol";

/** The stamp: the live game's registry id and its rules revision (games.ts). */
export interface LiveFieldStamp {
  id: string;
  rev: number;
  /** The rules for how a match ends (../match/rules.ts); left out before 26 Dec 2026. */
  rules?: LiveRules;
}

/** Whether a room would need this round to settle who won it: the last one, with nothing between the two so far. */
export function liveDecider(round: number, roundCount: number, lead: number): boolean {
  return round >= roundCount && lead === 0;
}

export function liveFieldOf(puzzle: PuzzleData | null | undefined): LiveFieldStamp | null {
  const s = (puzzle as { liveField?: Partial<LiveFieldStamp> } | null | undefined)?.liveField;
  return s && typeof s.id === "string" && typeof s.rev === "number" ? { id: s.id, rev: s.rev, ...liveRulesOf(s) } : null;
}

/** A live round that is played to a winner whichever round it is: level at time, and the next point wins (2 Jan 2027, docs/rated/live-ranked.md). Stamped on the games live Ranked deals. */
export const playedToWin = <T extends PuzzleData>(puzzle: T): T => (liveFieldOf(puzzle) ? { ...puzzle, liveField: { ...(puzzle as unknown as { liveField: object }).liveField, toWin: 1 } } : puzzle);
export const isPlayedToWin = (puzzle: PuzzleData): boolean => (puzzle as { liveField?: { toWin?: unknown } }).liveField?.toWin === 1;

/** The longest a live round's phase can need: the wait, the count, the match, and two restarts. The settle ends it sooner. */
export const liveRoundMs = (game: AnyFieldGame): number =>
  FIELD_WAIT_MS + FIELD_COUNTDOWN_MS + Math.ceil(((game.runTicks + game.delayTicks) * 1000) / 60) + 2 * (FIELD_AWAY_MS + FIELD_RESUME_MS);

/** An ordinary dealt puzzle as a live round: its own type, seed and level (Normal for a game with only the one), played as this live game. */
export function dealtLive<T extends PuzzleData>(puzzle: T, game: AnyFieldGame, rules?: LiveRules): T {
  const { level, ...rest } = puzzle as T & { level?: unknown };
  return { ...(rest as T), ...(level === undefined || game.oneLevel ? {} : { level }), liveField: { id: game.id, rev: game.rev, ...(rules ? { rules } : {}) }, timeLimitMs: liveRoundMs(game) };
}

/** `extra.live` on each stored result: with the round's seed, all a replay needs. */
export interface LiveFieldExtra extends LiveFieldStamp, FieldResult {
  setup: FieldSetup;
  /** This row's seat in the match, and the room's slot at every seat. */
  seat: number;
  slots: number[];
}

/**
 * Every seat's score for the round (Joe, 24 Dec 2026): the match's winner takes the higher of the two scores and the loser
 * the lower, so nobody wins a match and gets fewer points for it, in any game or scoring mode. A draw keeps each player's
 * own. The record and `points` stay as played: `game.score(result, seat)` is still what a player scored themselves.
 */
export function liveScores(game: Pick<AnyFieldGame, "score">, result: FieldResult): number[] {
  const own = result.points.map((_, seat) => game.score(result, seat));
  if (result.winner === null || own.length !== 2) return own;
  return own.map((_, seat) => (seat === result.winner ? Math.max(...own) : Math.min(...own)));
}

/** One seat's stored grade. `score` is its score for the round (`liveScores`). */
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
