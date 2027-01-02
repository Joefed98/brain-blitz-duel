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
 *
 * `pace:1`, just before it, is Joe's pace between rounds (30 Dec 2026), written for rooms alone: never a rated or
 * tournament match. A room started before it keeps the lengths below without it ("the pace between rounds").
 */
import { knockoutStateOf } from "./roomFormats/knockout";
import { roomTieRounds } from "./tieBreak";
import { puzzleDef, roomRevealMs } from "./catalogue";
import { ROOM_BOX_MIN_MS, ROOM_BOX_MS, ROUND_END_FINISH_MAX_MS } from "@/lib/roundEnd/timing";
import { FINAL_SCORES_IN_MS } from "./roomFlow";
import { standings, type Standing } from "./scoring";
import { roomScoringMode } from "./scoringMode";
import { DUEL_START_MS, ROUND_TITLE_MS } from "./startPresentation";
import { NEXT_ROUND_AUTO_MS, STANDINGS_MS, TOTAL_ROUNDS, type DuelPlayerRow, type DuelRow, type PuzzleData, type RoundResultRow } from "./types";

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

/* ------------------------------------------------------------------ the pace between rounds (30 Dec 2026) */

const PACE_TOKEN = "pace:1";
// Arrival is separate from reading. A new casual room reserves the handoff and
// board layout on the shared clock. Never extend one phone's timer locally.
const ARRIVAL_TOKEN = "arrival:1";
// pace:2 builds on pace:1. The last receipt fixes the start for everyone.
// Without a receipt (including offline phones) everyone already knows the
// same upper bound. The arrival:1 schedule remains intact on older deals.
export const PAGE_WAIT_MS = 2_000;
export type ReadingPhase = "reveal" | "standings";
const READING = "pace:2";
const RECEIPT = "read:";
export function stampReadingRoom(selected: unknown, form: "room" | "again"): string[] {
  const picks = Array.isArray(selected)
    ? selected.filter((v) => typeof v === "string" && v !== READING && !v.startsWith(RECEIPT))
    : [];
  return stampNewRoom([...picks, READING], form);
}

export function readingRoom(room: Pick<DuelRow, "selected_categories">): boolean {
  return pacedRoom(room) && (room.selected_categories as unknown[]).includes(READING);
}

export function readingState(room: Timed, phase: ReadingPhase) {
  const prefix = RECEIPT + room.current_round + ":" + phase + ":";
  const receipt = (room.selected_categories as string[]).find((s) => typeof s === "string" && s.startsWith(prefix));
  const [mask, delay] = receipt?.slice(prefix.length).split(":").map(Number) ?? [];
  return {
    prefix,
    mask: mask ?? 0,
    delay: delay !== undefined && Number.isInteger(delay) && delay >= 0 && delay <= PAGE_WAIT_MS ? delay : null,
  };
}

function readingWait(room: Timed, phase: ReadingPhase) {
  return readingState(room, phase).delay ?? PAGE_WAIT_MS;
}

/** One transient receipt token for the current screen only. Time comes
 * from the server. Seats, never identifiers, come from the active roster. */
export function withPageReceipt(
  room: Timed, phase: ReadingPhase, slot: number, seats: number[], elapsed: number,
): string[] | null {
  if (!readingRoom(room) || elapsed >= PAGE_WAIT_MS || !seats.includes(slot)) return null;
  const receipt = readingState(room, phase);
  const bit = 1 << (slot - 1);
  if (receipt.delay !== null || (receipt.mask & bit)) return null;
  const mask = receipt.mask | bit;
  const all = seats.every((s) => mask & (1 << (s - 1)));
  // Leave a short delivery window, included in (never added to) the cap.
  const delay = all ? Math.min(PAGE_WAIT_MS, Math.max(0, elapsed + 200)) : -1;
  const rest = (room.selected_categories as string[]).filter((s) => !s.startsWith(RECEIPT));
  return [...rest, receipt.prefix + mask + ":" + delay];
}

export function answerArrivalMs(room: Timed): number {
  if (readingRoom(room)) return readingWait(room, "reveal");
  return pacedRoom(room) && (room.selected_categories as unknown[]).includes(ARRIVAL_TOKEN) ? 2_600 : 0;
}

/** The answer reveal, for everyone from the same moment. */
export const PACE_ANSWER_MS = 8_000;
/** The race lanes (a room of two: the head to head). None in the final round. */
export const PACE_ROOM_VIEW_MS = 6_000;
/** The round's own leaderboard, the overall one (after any lead change), and the round's title. */
export const PACE_ROUND_MS = 5_000;
export const PACE_OVERALL_MS = 8_000;
export const PACE_TITLE_MS = 5_000;
/**
 * The last player's finish and performance box, before anyone's reveal: it used to eat into theirs, so the player who
 * finished last had race lanes for under a second. An arcade run plays its finish before it is sent, so only its box is left.
 */
export const PACE_SETTLE_PUZZLE_MS = ROUND_END_FINISH_MAX_MS + ROOM_BOX_MIN_MS;
export const PACE_SETTLE_ARCADE_MS = ROOM_BOX_MS;
/**
 * The server takes the end of the 3-2-1 this early, and starts the round as it ends, so the news is there by GO. Nothing can
 * change once the count has begun; most of it is allowed for a phone that is slow, or an ask that has to be made twice.
 */
export const PACE_GO_EARLY_MS = 2_500;

/** Whether this room has the pace: never a rated or tournament match. */
export const pacedRoom = (room: Pick<DuelRow, "selected_categories">): boolean =>
  Array.isArray(room.selected_categories) && (room.selected_categories as unknown[]).includes(PACE_TOKEN) && ["room", "again"].includes(momentsOf(room.selected_categories) ?? "");

/** A room's stored settings with both stamps, as it starts. */
export function stampRoom(selectedCategories: unknown, form: "room" | "again"): string[] {
  const values = Array.isArray(selectedCategories) ? selectedCategories.filter((v): v is string => typeof v === "string" && v !== PACE_TOKEN && v !== INTERVAL_TOKEN && !v.startsWith("moments:")) : [];
  return stampMoments([...values, PACE_TOKEN], form);
}

/** Only at start. Preserve the previous schedule on existing pace:1 rooms. */
export function stampNewRoom(selectedCategories: unknown, form: "room" | "again"): string[] {
  const picks = Array.isArray(selectedCategories) ? selectedCategories.filter((v) => v !== ARRIVAL_TOKEN) : [];
  return stampRoom([...picks, ARRIVAL_TOKEN], form);
}

/** From the reveal phase's start to "Round over": the last finish and its box. 0 without the pace. */
export function settleMs(room: Timed, puzzle: PuzzleData | undefined): number {
  if (!pacedRoom(room)) return 0;
  return puzzle && puzzleDef(puzzle.type).category === "arcade" ? PACE_SETTLE_ARCADE_MS : PACE_SETTLE_PUZZLE_MS;
}

/** The reveal's own length, after "Round over": the answer, then the room's view (no room's view in the final round). */
export function answerRevealMs(room: Timed, puzzle: PuzzleData | undefined): number {
  if (!pacedRoom(room)) return roomRevealMs(puzzle);
  return PACE_ANSWER_MS + (room.current_round >= total(room) ? 0 : PACE_ROOM_VIEW_MS);
}

/**
 * How much longer (or, below 0, shorter) the pace makes a phase than the same room without it. The server, every phone and
 * the TV add this one figure to the lengths they already count to. 0 without the pace, and for every other phase.
 */
export function paceShiftMs(room: Timed, phase: string | null | undefined, puzzle: PuzzleData | undefined): number {
  if (!pacedRoom(room)) return 0;
  if (phase === "reveal") return settleMs(room, puzzle) + answerArrivalMs(room) + answerRevealMs(room, puzzle) - roomRevealMs(puzzle);
  if (phase === "result") return room.current_round >= total(room) ? 0 : PACE_ROUND_MS - NEXT_ROUND_AUTO_MS;
  if (phase === "standings") return PACE_OVERALL_MS - STANDINGS_MS + (readingRoom(room) ? readingWait(room, "standings") : 0) + intervalMs(room);
  return 0;
}

/**
 * The interval (signed 25 Dec 2026; docs/live/tv-show.md): once in a game of four rounds or more, after its middle round, the
 * room's TV gives three awards. Its token is written as the room starts, and only where the game show is on a TV then; the
 * standings of that round last so much longer, and the host may move on sooner. Any other room keeps its own length.
 */
const INTERVAL_TOKEN = "interval:1";
export const INTERVAL_MS = 10_000;
export const INTERVAL_FROM = 4;
export const middleRound = (rounds: number): number => Math.floor(rounds / 2);
export const stampInterval = (selectedCategories: string[]): string[] => [...selectedCategories, INTERVAL_TOKEN];
/** How long the interval after this round is: 0 for every other round, and in every other room. */
export const intervalMs = (room: Timed): number =>
  pacedRoom(room) && (room.selected_categories as unknown[]).includes(INTERVAL_TOKEN) && total(room) >= INTERVAL_FROM && room.current_round === middleRound(total(room)) ? INTERVAL_MS : 0;

/** When a paced round's play begins, while its 3-2-1 is still counting on `nowMs`; null once it has begun. */
export function countingToMs(room: Pick<DuelRow, "selected_categories" | "phase" | "phase_started_at"> | null | undefined, nowMs: number): number | null {
  if (!room || room.phase !== "puzzle" || !pacedRoom(room)) return null;
  const at = Date.parse(room.phase_started_at ?? "");
  return Number.isFinite(at) && nowMs < at ? at : null;
}

export const PREPARE_AGAIN_MS = 2_500;
export const TITLE_SHORT_MS = 1_200;
export const FINAL_TITLE_MS = 4_000;
export const HAND_MS = 1_100;
export const HAND_SHORT_MS = 600;
export const LEAD_MS = 2_000;
export const LEAD_SHORT_MS = 900;

/**
 * The tale of the tape (signed Dec 2026; docs/rated/tape.md) stands where Prepare to Duel does and lasts four seconds. Its
 * token is written as a ranked 1v1's room is made, where both phones can draw it; every other room keeps its own length.
 */
const TAPE_TOKEN = "tape:1";
export const TAPE_MS = 4_000;
export const hasTape = (room: Pick<DuelRow, "selected_categories">): boolean =>
  Array.isArray(room.selected_categories) && (room.selected_categories as unknown[]).includes(TAPE_TOKEN);
export const stampTape = (selectedCategories: string[]): string[] => [...selectedCategories, TAPE_TOKEN];

/** Prepare to Duel. */
export function prepareMs(room: Timed): number {
  if (hasTape(room)) return TAPE_MS;
  return momentsOf(room.selected_categories) === "again" ? PREPARE_AGAIN_MS : DUEL_START_MS;
}

/** The round's title: 3 s in round 1, 1.2 s between, 4 s for the final; 5 s for every round with the pace. */
export function titleMs(room: Timed, round = room.current_round): number {
  if (!momentsOf(room.selected_categories)) return ROUND_TITLE_MS;
  if (pacedRoom(room)) return PACE_TITLE_MS;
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
