/**
 * Room scoring choice (6 Nov 2026; room setup and standings only, no game's rules, scoring, grading or stamps
 * changed). The host picks how a room's winner is decided in the room settings sheet:
 *
 * - **Total score** (`total`, the option, and the default until 24 Dec 2026): the round scores add up.
 * - **Placings** (`placings`, position points: the default for new rooms since 24 Dec 2026, Joe's decision of
 *   22 Dec, docs/gameplay/platform-rules.md): each round gives points by place in that round (PLACING_POINTS, by the number of
 *   players in the room), players level on the round's score sharing the place and its (higher) points. Most
 *   points wins; level on points, the higher total score; then the room's existing tie rule (the quicker
 *   combined answer time, tieBreak.ts); still level, the place is shared.
 *
 * Stored in `duels.scoring_mode` (migration 20261108120000_room_scoring_mode.sql; its default became 'placings' in
 * 20261224120000_room_scoring_default_placings.sql, which changes no stored room). Every room keeps the mode stored on
 * it. On a database without the column it is missing from the room row: every room reads as Total score
 * (readScoringMode) and the sheet hides the choice (hasScoringColumn). Only the server writes it (createRoomFn with the
 * default, then roomSettings.server.ts, host only, lobby only; a rated match's room is always 'total'); the standings are worked out the same way on every phone
 * and on the server (scoring.ts `standings`) from the stored round scores, never from anything a phone sends.
 */

export type ScoringMode = "total" | "placings";
export const SCORING_MODES: readonly ScoringMode[] = ["total", "placings"];
/** What a new room starts with (createRoomFn). Never how a stored room is read: that is readScoringMode. */
export const DEFAULT_SCORING_MODE: ScoringMode = "placings";

const LABELS: Record<ScoringMode, string> = { total: "Total score", placings: "Placings" };
export const scoringLabel = (mode: ScoringMode) => LABELS[mode];

export const isScoringMode = (value: unknown): value is ScoringMode =>
  value === "total" || value === "placings";

/** A room's stored mode; anything else (a room with none stored, null, junk) is Total score, whatever new rooms start with. */
export function readScoringMode(value: unknown): ScoringMode {
  return value === "placings" ? "placings" : "total";
}

/**
 * The room row's mode (its `scoring_mode` column, missing before the migration). A 1v1 draft's match (stage 9 PR 5,
 * `format_state.draft`) is a best of three, so it ranks as Placings whatever the column says: with two players each game
 * won is 1 point, so the shared order (ranking.ts) is games won, then the total, then the time.
 *
 * A rated match's room (`rated`) is always Total score, whatever the column says (Joe, 24 Dec 2026): one made by the
 * server's older version after the column's default changed carries 'placings'. The phone knows by the room's match
 * (ratedRoom.ts), the server through scoringModeFor (roomScoring.server.ts).
 */
export function roomScoringMode(room: unknown, rated = false): ScoringMode {
  if (rated) return "total";
  const row = room as { scoring_mode?: unknown; format_state?: unknown } | null | undefined;
  // A bigger room's draft (groupDraft.ts) only chooses the games: it keeps the host's scoring.
  const draft = (row?.format_state as { draft?: { group?: unknown } } | null | undefined)?.draft;
  if (draft && draft.group !== true) return "placings";
  return readScoringMode(row?.scoring_mode);
}

/** True once the migration has added the column (the row, read with `select("*")`, carries it). */
export function hasScoringColumn(room: unknown): boolean {
  return !!room && typeof room === "object" && "scoring_mode" in room;
}

/** Points by place, best first, for a room of `players`; places past the list score 0. */
export function placingTable(players: number): readonly number[] {
  if (players <= 2) return [1, 0];
  if (players === 3) return [3, 1, 0];
  if (players === 4) return [5, 3, 1, 0];
  if (players <= 8) return [10, 7, 5, 4, 3, 2, 1, 0];
  return [15, 12, 10, 8, 6, 5, 4, 3, 2, 1];
}

/** The points for a place (1 = first) in a room of `players`. */
export function placingPoints(players: number, place: number): number {
  return placingTable(players)[place - 1] ?? 0;
}

import { roundAhead, type RankKey } from "./roundRank";

export interface RoundPlacing {
  slot: number;
  /** 1 + the players placed ahead this round (level players share the place). */
  place: number;
  points: number;
  /** `placeRev: 2` rooms only (placeRule.ts): scored 0 (or sent no answer), so earns nothing and has no place. */
  none?: true;
}

/**
 * One round's places and points. `scores` holds every player the standings list (a player with no answer
 * scores 0); `players` is the room's size for the points table (the same list's length by default). A round that
 * places on survival (`survived`) or by the placing rule (`place`, rooms dealt from 24 Dec 2026) compares that
 * (roundRank.ts roundAhead).
 */
export function roundPlacings(
  scores: readonly (RankKey & { slot: number })[],
  players = scores.length,
): RoundPlacing[] {
  const ahead = roundAhead(scores);
  return scores.map((row) => {
    const place = 1 + scores.filter((other) => ahead(other, row) > 0).length;
    return { slot: row.slot, place, points: placingPoints(players, place) };
  });
}

