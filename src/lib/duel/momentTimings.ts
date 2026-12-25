/**
 * How long a room's moments last (the signed set, docs/design/mockups-dec-2026/room-moments/, 24 Dec 2026). The one
 * place the server, the phones and the TV read these lengths from.
 *
 * The stamp is a token in the room's `selected_categories` (like `groups:2`, so no migration), written by the server
 * as the room starts:
 *  - `moments:1`        a room;
 *  - `moments:1:again`  a room played again with nobody new in it (Prepare to Duel's short form);
 *  - `moments:1:match`  a rated or tournament match (games won decide it, so no lead change on points).
 * A room without it (every room started before) keeps the lengths it always had, whatever screen it is on now.
 */
import { knockoutStateOf } from "./roomFormats/knockout";
import { roomTieRounds } from "./tieBreak";
import { roomRevealMs } from "./catalogue";
import { FINAL_SCORES_IN_MS } from "./roomFlow";
import { standings, type Standing } from "./scoring";
import { roomScoringMode } from "./scoringMode";
import { DUEL_START_MS, ROUND_TITLE_MS } from "./startPresentation";
import { STANDINGS_MS, TOTAL_ROUNDS, type DuelPlayerRow, type DuelRow, type PuzzleData, type RoundResultRow } from "./types";

export type MomentsForm = "room" | "again" | "match";
const TOKEN = /^moments:1(?::(again|match))?$/;

/** The room's stamp, or null for a room started before the moments. */
export function momentsOf(selectedCategories: unknown): MomentsForm | null {
  if (!Array.isArray(selectedCategories)) return null;
  for (const v of selectedCategories) {
    const m = typeof v === "string" ? TOKEN.exec(v) : null;
    if (m) return (m[1] as "again" | "match" | undefined) ?? "room";
  }
  return null;
}

/** The stored settings with this game's stamp (any earlier game's taken off first). */
export function stampMoments(selectedCategories: unknown, form: MomentsForm): string[] {
  const values = Array.isArray(selectedCategories) ? selectedCategories.filter((v): v is string => typeof v === "string" && !v.startsWith("moments:")) : [];
  return [...values, form === "room" ? "moments:1" : `moments:1:${form}`];
}

/* ------------------------------------------------------------------ room starting */

export const START_MS = 1_600;
export const START_AGAIN_MS = 600;
/** The lights going out at its end: it holds before this until the rounds are dealt. */
export const START_LEAVE_MS = 300;
export const START_AGAIN_LEAVE_MS = 83;

/** Nobody has joined since the last game in this room ended (Play again): every row, anyone who left since included. */
export function samePeopleAgain(
  history: readonly { date: string }[] | null | undefined,
  players: readonly Pick<DuelPlayerRow, "joined_at">[],
): boolean {
  const last = history?.length ? Date.parse(history[history.length - 1]!.date) : NaN;
  if (!Number.isFinite(last)) return false;
  return players.every((p) => Date.parse(p.joined_at) <= last);
}

export const startMomentMs = (again: boolean) => (again ? START_AGAIN_MS : START_MS);
export const startLeaveMs = (again: boolean) => (again ? START_AGAIN_LEAVE_MS : START_LEAVE_MS);

/** When Prepare to Duel begins for a room claimed at `claimMs` whose rounds were dealt by `dealtMs`. */
export function prepareStartsAtMs(claimMs: number, dealtMs: number, again: boolean): number {
  return Math.max(claimMs + startMomentMs(again), dealtMs + startLeaveMs(again));
}

/* ------------------------------------------------------------------ rated: match found */

/** "Opponent found", before a rated 1v1's Prepare to Duel; the short one for a rematch. */
export const FOUND_MS = 1_500;
export const FOUND_REMATCH_MS = 800;
/** The second phone hears of its match up to a poll later: the moment waits this long, so both see it together. */
export const FOUND_HEAR_MS = 1_000;
export const foundMomentMs = (rematch: boolean) => (rematch ? FOUND_REMATCH_MS : FOUND_MS);
/** From the match being made to its room's Prepare to Duel. */
export const foundWaitMs = (rematch: boolean) => FOUND_HEAR_MS + foundMomentMs(rematch);

/* ------------------------------------------------------------------ the phases */

type Timed = Pick<DuelRow, "selected_categories" | "round_count" | "current_round">;
const total = (room: Timed) => room.round_count ?? TOTAL_ROUNDS;

export const PREPARE_AGAIN_MS = 2_500;
export const TITLE_SHORT_MS = 1_200;
export const FINAL_TITLE_MS = 4_000;
export const HAND_MS = 1_100;
export const HAND_SHORT_MS = 600;
export const LEAD_MS = 2_000;
export const LEAD_SHORT_MS = 900;

/** Prepare to Duel. */
export function prepareMs(room: Timed): number {
  return momentsOf(room.selected_categories) === "again" ? PREPARE_AGAIN_MS : DUEL_START_MS;
}

/** The round's title: 3 s in round 1, 1.2 s between, 4 s for the final. */
export function titleMs(room: Timed, round = room.current_round): number {
  if (!momentsOf(room.selected_categories)) return ROUND_TITLE_MS;
  if (round >= total(room)) return FINAL_TITLE_MS;
  return round <= 1 ? ROUND_TITLE_MS : TITLE_SHORT_MS;
}

/** "Round over", at the start of the reveal phase; 0 for a room without the moments. */
export function handMs(room: Timed): number {
  if (!momentsOf(room.selected_categories)) return 0;
  return room.current_round <= 1 || room.current_round >= total(room) ? HAND_MS : HAND_SHORT_MS;
}

/** The whole reveal phase: "Round over", then the game's own reveal at its own length. */
export function revealPhaseMs(room: Timed, puzzle: PuzzleData | undefined): number {
  return handMs(room) + roomRevealMs(puzzle);
}

/** The last round's hidden scores: today's length. */
export const SEAL_MS = FINAL_SCORES_IN_MS;

/* ------------------------------------------------------------------ the lead change */

export interface LeadChange {
  ms: number;
  /** The leaders before this round and after it, in the standings' order. */
  from: Standing[];
  to: Standing[];
  /** The standings after the round before this one, and now. */
  before: Standing[];
  now: Standing[];
}

type LeadRoom = Timed & Pick<DuelRow, "puzzles_public" | "format_state">;

/**
 * Whether first place changed hands this round, from the stored results: worked out the same way by the server (which
 * makes the standings that much longer), every phone and the TV. It is one player alone in first who wasn't in first
 * before, or one player drawing level with a sole leader. A leader shaking off a joint lead is none, nor are three or
 * more level. The second one in a match onwards is the short form. Null: no lead change, a room without the moments, a
 * match decided on games won, or a knockout.
 */
export function leadChange(room: LeadRoom, players: DuelPlayerRow[], results: RoundResultRow[]): LeadChange | null {
  const form = momentsOf(room.selected_categories);
  const round = room.current_round;
  if (!form || form === "match" || round < 2 || knockoutStateOf(room.format_state)) return null;
  const mode = roomScoringMode(room);
  // The rounds played so far only: a phone has no more than these.
  const tie = roomTieRounds(room.puzzles_public?.slice(0, round)) ?? undefined;
  const at = (through: number) => standings(players, results, through, undefined, tie, mode);
  const lead = (rows: Standing[]) => rows.filter((r) => r.position === 1);
  let before = at(1);
  let count = 0;
  for (let r = 2; r <= round; r++) {
    const now = at(r);
    const from = lead(before);
    const to = lead(now);
    const led = (t: Standing) => from.some((f) => f.slot === t.slot);
    if (to.length === 1 ? !led(to[0]!) : to.length === 2 && from.length === 1 && to.some(led)) {
      count += 1;
      if (r === round) return { ms: count > 1 ? LEAD_SHORT_MS : LEAD_MS, from, to, before, now };
    }
    before = now;
  }
  return null;
}

/** The whole standings phase. */
export const standingsPhaseMs = (lead: LeadChange | null) => (lead?.ms ?? 0) + STANDINGS_MS;
