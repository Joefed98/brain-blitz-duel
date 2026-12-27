/**
 * Tournaments' server flow (wave 4, W4b; docs/tournaments/interface.md, docs/tournaments/README.md): events from the
 * schedule, entry (free, coins, tickets) and refunds, the Arena (queue, pairing by rating, best-of-3 duels on W3b's
 * room engine, settling, the live board), the daily Score Attack (an async room on the Daily's engine), finishing,
 * prizes, trophies, badges, Joules and reminders. Server only; the phone reaches it through tournaments.functions.ts.
 *
 * Tournaments never change ratings: an Arena duel is an ordinary room made by `createDealtMatchRoom`, never a row of
 * rated_matches, and nothing here calls W3a's recordRatedMatch (tournaments-check proves both). Nothing here deals
 * differently, grades, scores or stamps: every round is the rooms' (or the Daily's async rooms') own grading.
 */
import { levelOrNormal } from "@/lib/levels/levels";
import { publicIdOf, toPublic } from "@/lib/identity/publicIds.server";
import { ARENA_MIN_ENTRANTS, ARENA_PAIR_DUELS } from "@/config/tournamentConfig";
import { asJson, type Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";
import { dbError, isMissingRelation, orThrow } from "@/lib/duel/dbError";
import {
  arenaJoinRpc,
  arenaLeaveRpc,
  arenaPairRpc,
  arenaSetRoomRpc,
  arenaSettleRpc,
  arenaVoidRpc,
  cancelEventRpc,
  cancelShortRpc,
  ensureEventRow,
  enterBeforeRpc,
  finishRpc,
  markEventPaid,
  markReminded,
  payPrizeRpc,
  scoreAttackRoomLength,
  readArenaDuel,
  readArenaDuelByRoom,
  readArenaDuels,
  readArenaPlayers,
  readArenaQueue,
  readEntry,
  readEvent,
  readEvents,
  readGoldCount,
  readMyEntries,
  readMyOpenDuels,
  readMyPrizes,
  readMyResults,
  readOpenEvents,
  readPendingReminders,
  readReminder,
  readResults,
  readTrophies,
  readUncountedDuels,
  readUnpaidEvents,
  refundSmallRpc,
  remindRpc,
  flagRpc,
  readFlaggedPlayers,
  setEventRoom,
  setEventStatus,
  type ArenaDuelRow,
  type ArenaOwed,
  type ArenaPlayerRow,
  type TournamentEntryRow,
  type TournamentEventRow,
} from "@/lib/data/tournaments.server";
import type { PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { pickLabel, isRoomPick } from "@/lib/duel/roomSettings";
import { liveSide } from "@/lib/duel/roundRank";
import type { GameScores } from "@/lib/rated/matchmaking";

import {
  ARENA_ACE_STREAK,
  arenaStandings,
  entryCoins,
  flaggedDuelWinner,
  serverFlag,
  entryOpen,
  entryOptionsFor,
  isEntryType,
  isTournamentKind,
  KIND_LABEL,
  placeLabel,
  prizeField,
  prizeFor,
  prizeLines,
  smallestPaidField,
  scheduleBetween,
  scheduledEvent,
  scoreAttackRounds,
  scoreAttackStandings,
  SERIAL_WINNER_WINS,
  TICKET_KIND,
  TOURNAMENT_SWITCHES,
  tournamentsOpenFor,
  type ArenaPlayer,
  type Medal,
  type ScheduledEvent,
  type TournamentKind,
  type TournamentSwitches,
} from "./rules";
import type {
  ArenaBoard,
  ArenaBoardRow,
  ArenaDuelView,
  ArenaPoll,
  EnterOutcome,
  EnterRefusal,
  EntryOption,
  EntryView,
  EventStatus,
  ScoreAttackBoard,
  ScoreAttackBoardRow,
  TournamentEventView,
  TournamentHub,
  TrophyView,
} from "./types";
import { plateName, UNKNOWN_PLATE } from "@/lib/identity/plates";
import { platesFor } from "@/lib/identity/plates.server";

/* ------------------------------------------------------------------ constants */

/** The Arena's duels: W3b's 1v1 best of 3 on Mixed (the rated launch format), never rated. */
export const ARENA_FORMAT = "bo3" as const;
export const ARENA_CHOICE = "mixed" as const;
/** Searching this long, an Arena entrant pairs with the nearest rating however far. */
export const ARENA_ANY_PARTNER_MS = 12_000;
/** Searching this long, an Arena entrant may meet the opponent they just played. */
export const ARENA_SAME_OPPONENT_MS = 20_000;
/** A duel still playing this long after the Arena's window closed is void (no points). */
export const ARENA_LATE_DUEL_MS = 30 * 60_000;
/** Reminders: an Arena 10 minutes before it starts; a Score Attack at noon UK on its day. */
export const ARENA_REMIND_LEAD_MS = 10 * 60_000;
export const SCORE_ATTACK_REMIND_AFTER_MS = 12 * 3_600_000;

export const TOURNAMENT_ENTER_LIMIT = { bucket: "tournament-enter", max: 30, windowSeconds: 600 } as const;
export const TOURNAMENT_POLL_LIMIT = { bucket: "tournament-poll", max: 1200, windowSeconds: 600 } as const;

const iso = (ms: number) => new Date(ms).toISOString();
const msOf = (stamp: string | null | undefined) => (stamp ? Date.parse(stamp) : Number.NaN);

/* ------------------------------------------------------------------ who */

async function accountName(client: Db, userId: string): Promise<string | null> {
  const { accountNameOf } = await import("@/lib/names/playerName.server");
  return accountNameOf(client, userId);
}

async function isTester(client: Db, userId: string): Promise<boolean> {
  const { readIsRatedTester } = await import("@/lib/data/rated.server");
  const { data, error } = await readIsRatedTester(client, userId);
  // A failed read isn't "tournaments aren't open to you"; a database without the list has no testers.
  if (error && !isMissingRelation(error)) throw dbError(error, "tournament tester");
  return !error && data === true;
}

async function openTo(client: Db, userId: string, switches: TournamentSwitches): Promise<boolean> {
  if (switches.forEveryone) return true;
  return tournamentsOpenFor(await isTester(client, userId), switches);
}

/* ------------------------------------------------------------------ events */

/** An event's stored row (null: not stored). A failed read throws: it is never "no such event". */
async function eventRow(client: Db, id: string): Promise<TournamentEventRow | null> {
  return orThrow(await readEvent(client, id), "tournament event");
}

/** The players the server flagged in an event. A failed read throws: it is never "nobody flagged". */
async function flaggedIn(client: Db, eventId: string): Promise<Set<string>> {
  return new Set(orThrow(await readFlaggedPlayers(client, eventId), "tournament flags"));
}

/** The stored row of a scheduled event, made now if it isn't stored yet (null: not a scheduled event). */
export async function ensureEvent(client: Db, id: string, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<TournamentEventRow | null> {
  const existing = await eventRow(client, id);
  if (existing) return existing;
  const ev = scheduledEvent(id, switches);
  if (!ev) return null;
  const { error } = await ensureEventRow(client, ev);
  if (error) throw new Error(`tournaments: ${error.message}`);
  return eventRow(client, id);
}

function scheduleOf(row: Pick<TournamentEventRow, "id">, switches: TournamentSwitches): ScheduledEvent | null {
  return scheduledEvent(row.id, { ...switches, kinds: { ...switches.kinds, arena: true, score_attack: true } });
}

/** The next Arena after `afterMs` (for a called-off one's kind word). */
export function nextArenaAfter(afterMs: number, switches: TournamentSwitches = TOURNAMENT_SWITCHES): number | null {
  return scheduleBetween(afterMs + 1, afterMs + 3 * 86_400_000, switches).find((e) => e.kind === "arena")?.startsAt ?? null;
}

/**
 * Moves an event on by the clock: an Arena starts (live) with 4+ entrants or is called off and refunded; a Score
 * Attack goes live at its start; an ended event is finished and paid. Safe to call from anywhere, any number of times.
 */
export async function advanceEvent(client: Db, row: TournamentEventRow, nowMs: number): Promise<TournamentEventRow> {
  let current = row;
  // The Category Cup and the Joulz Championship (W4c) run their own rounds (src/lib/tournaments/eventsFlow.server.ts).
  if (current.kind === "category_cup" || current.kind === "championship") {
    const { advanceBigEvent } = await import("./eventsFlow.server");
    await advanceBigEvent(client, current, nowMs);
    return (await eventRow(client, current.id)) ?? current;
  }
  const startsAt = msOf(current.starts_at);
  const endsAt = msOf(current.ends_at);
  if (current.status === "scheduled" && nowMs >= startsAt) {
    // Called off only if it is still short once the database holds it: the fourth entry may be going in right now.
    const short = current.kind === "arena" && current.entrants < ARENA_MIN_ENTRANTS;
    if (!short || orThrow(await cancelShortRpc(client, current.id, ARENA_MIN_ENTRANTS, "too_few"), "tournament call off")?.status === "enough") {
      orThrow(await setEventStatus(client, current.id, ["scheduled"], "live"), "tournament start");
    }
    current = (await eventRow(client, current.id)) ?? current;
  }
  if (current.status === "live" && nowMs >= endsAt) {
    if (current.kind === "arena") await finishArena(client, current, nowMs);
    else if (current.kind === "score_attack") await finishScoreAttack(client, current, nowMs);
    current = (await eventRow(client, current.id)) ?? current;
  }
  return current;
}

/** An event left as it is stored, its failure logged. */
function notMoved(row: TournamentEventRow, err: unknown): TournamentEventRow {
  console.error("[tournaments] advance", row.id, err instanceof Error ? err.message : err);
  return row;
}

/** Calls an event off and refunds every entry in full (coins and tickets). */
export async function cancelEvent(client: Db, eventId: string, reason: string): Promise<number> {
  const { data, error } = await cancelEventRpc(client, eventId, reason);
  if (error) throw new Error(`tournaments: ${error.message}`);
  return data?.refunded ?? 0;
}

function statusOf(value: string): EventStatus {
  return value === "live" || value === "finished" || value === "cancelled" ? value : "scheduled";
}

/** The phone's view of an event for a caller. */
async function eventView(
  client: Db,
  input: { ev: ScheduledEvent; row: TournamentEventRow | null; userId: string; account: boolean; nowMs: number; switches: TournamentSwitches },
  wallet?: { balance: number; tickets: Record<string, number> } | null,
): Promise<TournamentEventView> {
  const { ev, row, userId, nowMs } = input;
  const pick = ev.kind === "score_attack" && row && isRoomPick(row.pick) ? row.pick : ev.pick;
  const storedRounds = ev.kind === "score_attack" && row?.async_room_id
    ? await scoreAttackRoomLength(client, row.async_room_id)
    : null;
  const status: EventStatus = row ? statusOf(row.status) : "scheduled";
  const mineRow = row && input.account ? orThrow(await readEntry(client, ev.id, userId), "tournament entry") : null;
  const reminded = row && input.account ? orThrow(await readReminder(client, ev.id, userId), "tournament reminder") === true : false;
  const underReview = mineRow && row && row.status !== "scheduled" ? (await flaggedIn(client, ev.id)).has(userId) : false;
  const options: EntryOption[] = entryOptionsFor(ev.kind, input.switches).map((entry) => {
    const coins = entry === "coins" ? entryCoins(ev.kind) : 0;
    const ticket = TICKET_KIND[entry];
    const held = ticket ? (wallet?.tickets[ticket] ?? 0) : null;
    const affordable = entry === "free" ? true : entry === "coins" ? (wallet?.balance ?? 0) >= coins : (held ?? 0) > 0;
    return { entry, coins, affordable, held };
  });
  const open = status !== "finished" && status !== "cancelled" && entryOpen(ev, nowMs);
  return {
    id: ev.id,
    kind: ev.kind,
    title: row?.title ?? ev.title,
    pick,
    pickLabel: pick === "mixed" ? "Mixed" : pickLabel(pick),
    startsAt: ev.startsAt,
    endsAt: ev.endsAt,
    entryOpensAt: ev.entryOpensAt,
    entryClosesAt: ev.entryClosesAt,
    status,
    entrants: row?.entrants ?? 0,
    entryOpen: open,
    entryOptions: options,
    prizes: prizeLines(ev.kind),
    mine: mineRow ? entryViewOf(mineRow, ev, row, null, 0, underReview) : null,
    reminded,
    rulesDraft: true,
    cancelledNext: status === "cancelled" && ev.kind === "arena" ? nextArenaAfter(ev.startsAt, input.switches) : null,
    cancelReason: row?.cancel_reason ?? null,
    rounds: ev.kind === "score_attack" && isRoomPick(pick) ? storedRounds ?? scoreAttackRounds(pick) : null,
    underReview,
  };
}

function entryViewOf(
  entry: TournamentEntryRow,
  ev: ScheduledEvent,
  row: TournamentEventRow | null,
  place: number | null,
  prizeCoins: number,
  underReview = false,
): EntryView {
  return {
    eventId: entry.event_id,
    kind: ev.kind,
    title: row?.title ?? ev.title,
    startsAt: ev.startsAt,
    entry: isEntryType(entry.entry) ? entry.entry : "free",
    coins: entry.coins,
    enteredAt: msOf(entry.entered_at),
    // "Called off" on the screens; a finished event's entry given back (T10) keeps its place and its board.
    refunded: entry.refunded_at !== null && row?.status !== "finished",
    entryBack: entry.refunded_at !== null && row?.status === "finished",
    status: row ? statusOf(row.status) : "scheduled",
    place,
    prizeCoins,
    underReview,
  };
}

async function walletSummary(client: Db, userId: string): Promise<{ balance: number; tickets: Record<string, number> } | null> {
  const { walletFor } = await import("@/lib/economy/economy.server");
  const wallet = await walletFor(client, userId);
  if (!wallet.account) return null;
  return { balance: wallet.balance ?? 0, tickets: { ...(wallet.consumables ?? {}) } as Record<string, number> };
}

/** One event for the caller (made from the schedule when needed, moved on by the clock first). */
export async function eventFor(
  client: Db,
  userId: string,
  eventId: string,
  nowMs: number,
  switches: TournamentSwitches = TOURNAMENT_SWITCHES,
): Promise<TournamentEventView | null> {
  const parts = scheduledEvent(eventId, switches);
  if (!parts) return null;
  const name = await accountName(client, userId);
  const account = name !== null;
  if (!(await openTo(client, userId, switches))) return null;
  let row = await ensureEvent(client, eventId, switches);
  if (row) row = await advanceEvent(client, row, nowMs);
  const wallet = account ? await walletSummary(client, userId) : null;
  return eventView(client, { ev: parts, row, userId, account, nowMs, switches }, wallet);
}

/** The hub: live events, the next one, the week, the caller's entries and trophies. */
export async function tournamentHub(
  client: Db,
  userId: string,
  nowMs: number,
  switches: TournamentSwitches = TOURNAMENT_SWITCHES,
): Promise<TournamentHub> {
  const account = (await accountName(client, userId)) !== null;
  const open = await openTo(client, userId, switches);
  const empty: TournamentHub = { open, account, now: nowMs, live: [], next: null, week: [], entries: [], trophies: [] };
  if (!open) return empty;
  // The week from the schedule; the live ones and those starting within a day are stored (and moved on) now.
  const schedule = scheduleBetween(nowMs - 2 * 86_400_000, nowMs + 7 * 86_400_000, switches).filter((e) => e.endsAt > nowMs);
  const stored = new Map(orThrow(await readEvents(client, schedule.map((e) => e.id)), "tournament events").map((r) => [r.id, r]));
  for (const ev of schedule) {
    if (ev.startsAt > nowMs + 86_400_000) continue;
    let row = stored.get(ev.id) ?? (await ensureEvent(client, ev.id, switches));
    // One event that can't move on just now is shown as it is stored; the tick, or the next look, tries it again.
    if (row) row = await advanceEvent(client, row, nowMs).catch((err: unknown) => notMoved(row!, err));
    if (row) stored.set(ev.id, row);
  }
  const wallet = account ? await walletSummary(client, userId) : null;
  const week: TournamentEventView[] = [];
  for (const ev of schedule) week.push(await eventView(client, { ev, row: stored.get(ev.id) ?? null, userId, account, nowMs, switches }, wallet));
  const live = week.filter((e) => e.status === "live" || (e.status === "scheduled" && e.startsAt <= nowMs && nowMs < e.endsAt));
  const next = week.find((e) => e.startsAt > nowMs && e.status !== "cancelled") ?? null;
  return {
    open,
    account,
    now: nowMs,
    live,
    next,
    week,
    entries: account ? await myEntries(client, userId, switches) : [],
    trophies: account ? await trophiesFor(client, userId) : [],
  };
}

/** The caller's entries, newest first, with their places and prizes once finished. */
export async function myEntries(client: Db, userId: string, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<EntryView[]> {
  const entries = orThrow(await readMyEntries(client, userId), "tournament entries");
  const ids = entries.map((e) => e.event_id);
  const [events, results, prizes] = await Promise.all([readEvents(client, ids), readMyResults(client, userId, ids), readMyPrizes(client, userId, ids)]);
  const rows = new Map(orThrow(events, "tournament events").map((r) => [r.id, r]));
  const places = new Map(orThrow(results, "tournament results").map((r) => [r.event_id, r.place]));
  const paid = new Map(orThrow(prizes, "tournament prizes").map((p) => [p.event_id, p.coins]));
  const out: EntryView[] = [];
  for (const entry of entries) {
    const ev = scheduleOf({ id: entry.event_id }, switches);
    if (!ev) continue;
    const row = rows.get(entry.event_id) ?? null;
    const review = row && row.status !== "scheduled" ? (await flaggedIn(client, entry.event_id)).has(userId) : false;
    out.push(entryViewOf(entry, ev, row, places.get(entry.event_id) ?? null, paid.get(entry.event_id) ?? 0, review));
  }
  return out;
}

export async function trophiesFor(client: Db, userId: string): Promise<TrophyView[]> {
  const data = orThrow(await readTrophies(client, userId), "tournament trophies");
  return data
    .filter((t) => isTournamentKind(t.kind) && (t.medal === "gold" || t.medal === "silver" || t.medal === "bronze"))
    .map((t) => ({
      eventId: t.event_id,
      kind: t.kind as TournamentKind,
      medal: t.medal as Medal,
      title: t.title,
      place: t.place,
      awardedAt: msOf(t.awarded_at),
    }));
}

/* ------------------------------------------------------------------ entry */

const REFUSAL_MESSAGE: Readonly<Record<string, string>> = {
  account: "Tournaments need an account.",
  not_open: "Tournaments aren’t open yet.",
  kind_off: "That tournament isn’t running.",
  closed: "Entry for this one has closed.",
  bad_entry: "That isn’t a way into this one.",
  insufficient: "Not enough coins for this entry.",
  no_ticket: "You don’t have that ticket.",
  banned: "You can’t enter tournaments right now.",
  rate_limit: "That’s a lot of tries. Give it a few minutes.",
};

function refusal(reason: EnterRefusal): EnterOutcome {
  return { ok: false, reason, message: REFUSAL_MESSAGE[reason] ?? "Couldn’t enter. Give it another go." };
}

/** Enters the caller once: free, coins (spent through the ledger) or a ticket, checked on the server whatever is sent. */
export async function enterEvent(
  client: Db,
  userId: string,
  input: { eventId: unknown; entry: unknown },
  nowMs: number,
  switches: TournamentSwitches = TOURNAMENT_SWITCHES,
): Promise<EnterOutcome> {
  // When `nowMs` was read, on the clock the closing time is checked by.
  const began = Date.now();
  if ((await accountName(client, userId)) === null) return refusal("account");
  if (!(await openTo(client, userId, switches))) return refusal("not_open");
  const eventId = String(input.eventId ?? "");
  const ev = scheduledEvent(eventId, switches);
  if (!ev) return refusal("kind_off");
  if (!isEntryType(input.entry) || !entryOptionsFor(ev.kind, switches).includes(input.entry)) return refusal("bad_entry");
  const entry = input.entry;
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  if (await roomRefusal(client, userId)) return refusal("banned");
  const { withinRateLimit } = await import("@/lib/duel/rateLimit.server");
  if (!(await withinRateLimit(client, userId, TOURNAMENT_ENTER_LIMIT))) return refusal("rate_limit");
  let row = await ensureEvent(client, eventId, switches);
  if (!row) return refusal("kind_off");
  row = await advanceEvent(client, row, nowMs);
  if (row.status === "finished" || row.status === "cancelled" || !entryOpen(ev, nowMs)) return refusal("closed");
  const coins = entry === "coins" ? entryCoins(ev.kind) : 0;
  // The database looks at the closing time again once it is this entry's turn (T2): never charged for a field already set.
  const closesIso = iso(began + (ev.entryClosesAt - nowMs));
  const { data, error } = await enterBeforeRpc(client, { eventId, userId, entry, coins, closesIso });
  if (error || !data) throw new Error(`tournaments: ${error?.message ?? "no answer"}`);
  if (data.status === "insufficient") return refusal("insufficient");
  if (data.status === "no_ticket") return refusal("no_ticket");
  if (data.status === "closed") return refusal("closed");
  if (data.status === "no_account") return refusal("account");
  if (data.status === "bad_entry") return refusal("bad_entry");
  const stored = orThrow(await readEntry(client, eventId, userId), "tournament entry");
  if (!stored) throw new Error("tournaments: the entry wasn’t stored");
  if (data.status === "entered") {
    recordEvents({ event: "tournament_entered", playerId: userId, props: { kind: ev.kind, entry } });
    if (entry === "coins") recordEvents({ event: "coins_spent", playerId: userId, props: { reason: "tournament_entry", amount: coins } });
  }
  return { ok: true, entry: entryViewOf(stored, ev, row, null, 0) };
}

/** Asks for (or drops) a reminder for an event. An entry is always reminded. */
export async function setReminder(client: Db, userId: string, eventId: unknown, on: unknown, nowMs: number, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<{ ok: boolean; reminded: boolean }> {
  if ((await accountName(client, userId)) === null) return { ok: false, reminded: false };
  if (!(await openTo(client, userId, switches))) return { ok: false, reminded: false };
  const row = await ensureEvent(client, String(eventId ?? ""), switches);
  if (!row || row.status === "finished" || row.status === "cancelled" || nowMs >= msOf(row.ends_at)) return { ok: false, reminded: false };
  const { data, error } = await remindRpc(client, row.id, userId, on === true);
  if (error) throw new Error(`tournaments: ${error.message}`);
  return { ok: true, reminded: data };
}

/* ------------------------------------------------------------------ the Arena */

function arenaPlayerOf(row: ArenaPlayerRow): ArenaPlayer {
  return {
    userId: row.user_id,
    points: row.points,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    streak: row.streak,
    bestStreak: row.best_streak,
    played: row.played,
    scoreTotal: row.score_total,
    lastWinAt: row.last_win_at ? msOf(row.last_win_at) : null,
  };
}

/** The rating an Arena pairs by: W3a's (through W3b's adapter) for the Arena's format, else the starting rating. */
async function arenaRating(userId: string): Promise<number> {
  // W3a's engine, bound on first use (ratingsReady); read only: an Arena duel never records a rated match.
  const { ratingsReady } = await import("@/lib/rated/ratingsAdapter.server");
  const backend = await ratingsReady();
  try {
    const r = await backend.matchRating(userId, { format: ARENA_FORMAT, choice: ARENA_CHOICE });
    if (r && Number.isFinite(r.rating)) return Math.round(r.rating);
  } catch {
    // no ratings: everyone starts level
  }
  return backend.startingRating;
}

interface Searcher {
  userId: string;
  rating: number;
  joinedAtMs: number;
  lastOpponent: string | null;
}

/**
 * The Arena's partner for `me`: W3b's pairing (`bestPartner`: the nearest rating within the widening band, then the
 * longest wait) among the other searchers; from ARENA_ANY_PARTNER_MS the nearest rating however far. The opponent
 * just played is passed over while anyone else waits, until ARENA_SAME_OPPONENT_MS. Pure.
 */
export async function arenaPartner(me: Searcher, waiting: readonly Searcher[], nowMs: number): Promise<Searcher | null> {
  const { bestPartner } = await import("@/lib/rated/matchmaking");
  const asEntry = (s: Searcher) => ({ userId: s.userId, format: ARENA_FORMAT, choice: ARENA_CHOICE, rating: s.rating, joinedAtMs: s.joinedAtMs, placement: false });
  const others = waiting.filter((s) => s.userId !== me.userId);
  const longWait = (s: Searcher) => nowMs - Math.min(s.joinedAtMs, me.joinedAtMs) >= ARENA_SAME_OPPONENT_MS;
  const fresh = others.filter((s) => (s.userId !== me.lastOpponent && s.lastOpponent !== me.userId) || longWait(s));
  const pool = fresh.length ? fresh : [];
  const banded = bestPartner(asEntry(me), pool.map(asEntry), nowMs);
  if (banded) return pool.find((s) => s.userId === banded.userId) ?? null;
  if (nowMs - me.joinedAtMs < ARENA_ANY_PARTNER_MS) return null;
  let best: Searcher | null = null;
  for (const s of pool) {
    if (!best) best = s;
    else {
      const d = Math.abs(s.rating - me.rating) - Math.abs(best.rating - me.rating);
      if (d < 0 || (d === 0 && (s.joinedAtMs < best.joinedAtMs || (s.joinedAtMs === best.joinedAtMs && s.userId < best.userId)))) best = s;
    }
  }
  return best;
}

/** The duel's opponent with their plate (a hidden under-18's name stays on the server). */
async function opponentOf(client: Db, viewerId: string, other: string): Promise<ArenaDuelView["opponent"]> {
  const name = (await accountName(client, other)) ?? "Player";
  const plate = (await platesFor(client, viewerId, [{ userId: other, name }], Date.now())).get(other)!;
  // The opponent by public id, never their account id (Security C3).
  return { playerId: (await publicIdOf(client, other)) ?? "", name: plateName(plate), plate };
}

async function duelView(client: Db, duel: ArenaDuelRow, userId: string): Promise<ArenaDuelView> {
  const other = duel.a_user === userId ? duel.b_user : duel.a_user;
  let code: string | null = null;
  if (duel.duel_id) {
    const { readRoom } = await import("@/lib/data/rooms.server");
    code = orThrow(await readRoom(client, duel.duel_id), "arena room")?.room_code ?? null;
  }
  return {
    duelId: duel.id,
    roomCode: code,
    opponent: await opponentOf(client, userId, other),
    status: duel.status === "settled" || duel.status === "void" ? duel.status : "playing",
  };
}

/**
 * What a duel earns, stored as owed by the write that settles it (T6): its Joules for each player not flagged in it, and
 * Arena Ace (Joe, 11 Nov 2026: 8 games won in a row in this Arena, across duels; the database keeps the run) for one
 * never flagged in the Arena.
 */
async function duelRewards(duel: ArenaDuelRow, flagged: ReadonlySet<string>, everFlagged: ReadonlySet<string>, nowMs: number): Promise<ArenaOwed[]> {
  const { tournamentCredit } = await import("@/lib/pass/pass.server");
  const out: ArenaOwed[] = [];
  for (const [side, user] of [["a", duel.a_user], ["b", duel.b_user]] as const) {
    if (!flagged.has(user)) {
      const credit = tournamentCredit({ userId: user, eventId: `arena:${duel.event_id}:${duel.id}`, kind: "arena_duel", atMs: nowMs });
      out.push({ side, kind: "joules", key: credit.key, what: credit });
    }
    if (!everFlagged.has(user))
      out.push({ side, kind: "badge", key: `arena-ace:${duel.event_id}`, what: { slug: "arena-ace", detail: { event: duel.event_id } }, minGameStreak: ARENA_ACE_STREAK });
  }
  return out;
}

/** Settles a finished duel once (2 points a win, doubled on a streak of 2+) with what it earns, then pays that. */
export async function settleArenaDuel(client: Db, duel: ArenaDuelRow, nowMs: number, opts: { voidUnfinished?: boolean } = {}): Promise<"settled" | "playing" | "void"> {
  if (duel.status !== "playing") return duel.status === "void" ? "void" : "settled";
  if (!duel.duel_id) {
    if (opts.voidUnfinished || nowMs - msOf(duel.created_at) > 60_000) {
      orThrow(await arenaVoidRpc(client, duel.id), "arena void");
      return "void";
    }
    return "playing";
  }
  const { readRoom, readPrivatePuzzles } = await import("@/lib/data/rooms.server");
  // Voided only when the room is truly gone: a room that couldn't be read is asked for again.
  const room = orThrow(await readRoom(client, duel.duel_id), "arena room");
  if (!room) {
    orThrow(await arenaVoidRpc(client, duel.id), "arena void");
    return "void";
  }
  const { roomFinishedAtMs } = await import("@/lib/rated/rated.server");
  if (roomFinishedAtMs(room) === null) {
    if (opts.voidUnfinished) {
      orThrow(await arenaVoidRpc(client, duel.id), "arena void");
      return "void";
    }
    return "playing";
  }
  const { readRoomResults } = await import("@/lib/data/results.server");
  // Read or refused, never empty: a missing result would settle the duel as a run of zeros for good.
  const results = orThrow(await readRoomResults(client, room.id), "arena results");
  const priv = orThrow(await readPrivatePuzzles(client, room.id), "arena puzzles");
  const { mergePuzzle } = await import("@/lib/duel/secrets");
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzles = pubs.map((p, i) => mergePuzzle(p, priv?.[i]));
  const games = arenaGames(puzzles, results ?? []);
  const { gameWinner, matchOutcome } = await import("@/lib/rated/matchmaking");
  const placed = await placedGames(games, results ?? []);
  const outcome = matchOutcome(placed);
  // Flagged runs (Joe, 11 Nov 2026): only the server's own flag on the stored grades, logged for Joe's review.
  const flagged = await logDuelFlags(client, duel, puzzles, results ?? []);
  const everFlagged = new Set([...(await flaggedIn(client, duel.event_id)), ...flagged]);
  const { data, error } = await arenaSettleRpc(client, {
    duelId: duel.id,
    winner: flaggedDuelWinner(outcome.winner, flagged.has(duel.a_user), flagged.has(duel.b_user)),
    aScore: outcome.totalA,
    bScore: outcome.totalB,
    // Each game with the winner the duel itself counts, so the run of games behind Arena Ace never disagrees (T5).
    games: asJson(games.map((g, i) => ({ ...g, winner: gameWinner(placed[i]!) }))),
    owed: await duelRewards(duel, flagged, everFlagged, nowMs),
    pairLimit: ARENA_PAIR_DUELS,
  });
  if (error || !data) throw new Error(`tournaments: ${error?.message ?? "no answer"}`);
  if (data.status === "settled") {
    const { payOwedRewards } = await import("@/lib/economy/owedRewards.server");
    // Whatever isn't paid here stays owed: the hourly job pays it, or the player's next look at their pass.
    for (const userId of [duel.a_user, duel.b_user])
      await payOwedRewards(client, { userId, kinds: ["joules", "badge"] }).catch((err: unknown) =>
        console.error("[tournaments] arena rewards owed", err instanceof Error ? err.message : err),
      );
  }
  return "settled";
}

/** Logs the server's flags on a duel's stored grades (once each); answers the flagged players. */
async function logDuelFlags(client: Db, duel: ArenaDuelRow, puzzles: readonly PuzzleData[], results: readonly RoundResultRow[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (const r of results) {
    const reason = serverFlag(r.extra);
    if (!reason) continue;
    const user = r.player_slot === 1 ? duel.a_user : r.player_slot === 2 ? duel.b_user : null;
    if (!user) continue;
    out.add(user);
    const { error } = await flagRpc(client, {
      eventId: duel.event_id,
      playerId: user,
      source: "arena_duel",
      sourceId: duel.id,
      gameIdx: r.round_number - 1,
      game: puzzles[r.round_number - 1]?.type ?? "",
      reason,
    });
    if (error) throw new Error(`tournaments: ${error.message}`);
  }
  return out;
}

/** Each game's scores and times on slot 1 (a) and slot 2 (b), as W3b's buildMatchResult reads them. */
export function arenaGames(puzzles: readonly PuzzleData[], results: readonly RoundResultRow[]): GameScores[] {
  // Only the games played: a duel stops once won (2–0), so a game no one answered past the last result isn't a game.
  const played = results.reduce((n, r) => Math.max(n, r.round_number), 0);
  return puzzles.slice(0, played).map((puzzle, i) => {
    const ra = results.find((r) => r.player_slot === 1 && r.round_number === i + 1);
    const rb = results.find((r) => r.player_slot === 2 && r.round_number === i + 1);
    const decided = liveSide(ra?.extra, rb?.extra);
    return { a: ra?.score ?? 0, b: rb?.score ?? 0, aTimeMs: timeUsed(ra, puzzle), bTimeMs: timeUsed(rb, puzzle), ...(decided ? { decided } : {}) };
  });
}

/** The played games with each side's placing fact (duel/placeRule.ts), for the duel's own winner; nothing on older rooms. */
async function placedGames(games: ReturnType<typeof arenaGames>, results: readonly RoundResultRow[]) {
  const { gamePlaces } = await import("@/lib/rated/matchmaking");
  const extra = (slot: number, i: number) => results.find((r) => r.player_slot === slot && r.round_number === i + 1)?.extra;
  return games.map((g, i) => ({ ...g, ...gamePlaces(extra(1, i), extra(2, i)) }));
}

let timeUsedFn: ((row: RoundResultRow | undefined, puzzle: PuzzleData) => number) | null = null;
function timeUsed(row: RoundResultRow | undefined, puzzle: PuzzleData): number {
  if (!timeUsedFn) throw new Error("tournaments: time helper not loaded");
  return timeUsedFn(row, puzzle);
}
/** Loads the room tie-break's time helper (kept lazy: the scoring module is server-heavy). */
export async function loadTimeHelper(): Promise<void> {
  if (timeUsedFn) return;
  const { roundTimeUsedMs } = await import("@/lib/duel/scoring");
  const { tieRoundFor } = await import("@/lib/duel/tieBreak");
  timeUsedFn = (row, puzzle) => roundTimeUsedMs(row, tieRoundFor(puzzle));
}

/** Settles the caller's finished duels in an event (an Arena poll runs it first). */
async function settleMine(client: Db, eventId: string, userId: string, nowMs: number): Promise<ArenaDuelRow[]> {
  await loadTimeHelper();
  const open = orThrow(await readMyOpenDuels(client, eventId, userId), "arena duels");
  const still: ArenaDuelRow[] = [];
  for (const duel of open) if ((await settleArenaDuel(client, duel, nowMs)) === "playing") still.push(duel);
  return still;
}

/** Ready for the next duel: joins the Arena's queue (entrants of a live Arena only). */
export async function arenaReady(client: Db, userId: string, eventId: unknown, nowMs: number, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<ArenaPoll> {
  const id = String(eventId ?? "");
  let row = await ensureEvent(client, id, switches);
  if (!row || row.kind !== "arena") return { state: "closed", message: "That Arena isn’t running." };
  if (!(await openTo(client, userId, switches))) return { state: "closed", message: "Tournaments aren’t open yet." };
  row = await advanceEvent(client, row, nowMs);
  if (row.status !== "live" || nowMs >= msOf(row.ends_at)) return { state: "closed", message: closedMessage(row) };
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  const banned = await roomRefusal(client, userId);
  if (banned) return { state: "closed", message: banned };
  const playing = await settleMine(client, id, userId, nowMs);
  if (playing[0]) return { state: "duel", duel: await duelView(client, playing[0], userId) };
  const { data: answer, error } = await arenaJoinRpc(client, id, userId, await arenaRating(userId));
  if (error) throw new Error(`tournaments: ${error.message}`);
  if (answer === "not_entered") return { state: "closed", message: "Enter this Arena first." };
  if (answer === "not_live") return { state: "closed", message: closedMessage(row) };
  return arenaPoll(client, userId, id, nowMs, switches);
}

function closedMessage(row: TournamentEventRow): string {
  if (row.status === "cancelled") return "This Arena was called off: not enough players this time.";
  if (row.status === "scheduled") return "This Arena hasn’t started yet.";
  return "This Arena’s window has closed.";
}

/** One poll: the caller's duel if they have one, else an attempt to pair them. */
export async function arenaPoll(client: Db, userId: string, eventId: unknown, nowMs: number, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<ArenaPoll> {
  const id = String(eventId ?? "");
  const row = await eventRow(client, id);
  if (!row || row.kind !== "arena") return { state: "closed", message: "That Arena isn’t running." };
  const current = await advanceEvent(client, row, nowMs);
  const playing = await settleMine(client, id, userId, nowMs);
  if (playing[0]) return { state: "duel", duel: await duelView(client, playing[0], userId) };
  if (current.status !== "live" || nowMs >= msOf(current.ends_at)) {
    orThrow(await arenaLeaveRpc(client, id, userId), "arena leave");
    return { state: "closed", message: closedMessage(current) };
  }
  const queue = orThrow(await readArenaQueue(client, id), "arena queue");
  const mine = queue.find((q) => q.user_id === userId);
  if (!mine) return { state: "idle" };
  const searchers: Searcher[] = queue.map((q) => ({ userId: q.user_id, rating: q.rating, joinedAtMs: msOf(q.joined_at), lastOpponent: q.last_opponent }));
  const me = searchers.find((s) => s.userId === userId)!;
  const partner = await arenaPartner(me, searchers, nowMs);
  if (!partner) return { state: "searching", waitedMs: Math.max(0, nowMs - me.joinedAtMs) };
  // A ban given since they pressed Ready (T3): nobody banned is put into a duel, and they leave the search.
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  const [iAmBanned, theyAreBanned] = await Promise.all([roomRefusal(client, me.userId), roomRefusal(client, partner.userId)]);
  if (theyAreBanned) orThrow(await arenaLeaveRpc(client, id, partner.userId), "arena leave");
  if (iAmBanned) {
    orThrow(await arenaLeaveRpc(client, id, me.userId), "arena leave");
    return { state: "closed", message: iAmBanned };
  }
  if (theyAreBanned) return { state: "searching", waitedMs: Math.max(0, nowMs - me.joinedAtMs) };
  const duelId = crypto.randomUUID();
  // The longer waiter is slot 1 (a).
  const [a, b] = partner.joinedAtMs <= me.joinedAtMs ? [partner.userId, me.userId] : [me.userId, partner.userId];
  const paired = orThrow(await arenaPairRpc(client, id, a, b, duelId), "arena pair");
  if (!paired) return { state: "searching", waitedMs: Math.max(0, nowMs - me.joinedAtMs) };
  try {
    const { createDealtMatchRoom } = await import("@/lib/rated/rated.server");
    const room = await createDealtMatchRoom(client, { format: ARENA_FORMAT, choice: ARENA_CHOICE, userIds: [a, b] }, nowMs);
    orThrow(await arenaSetRoomRpc(client, duelId, room.id), "arena duel room");
  } catch (err) {
    await arenaVoidRpc(client, duelId);
    console.error("[tournaments] arena room", err instanceof Error ? err.message : err);
    return { state: "searching", waitedMs: 0 };
  }
  const duel = orThrow(await readArenaDuel(client, duelId), "arena duel");
  return duel ? { state: "duel", duel: await duelView(client, duel, userId) } : { state: "idle" };
}

export async function arenaLeave(client: Db, userId: string, eventId: unknown): Promise<void> {
  orThrow(await arenaLeaveRpc(client, String(eventId ?? ""), userId), "arena leave");
}

/** Of these players, the ones a ban is in force for: no place, so no prize (Joe, 26 Dec 2026), as for a flagged run. */
export async function bannedOf(client: Db, userIds: readonly string[]): Promise<Set<string>> {
  const { readBannedAmong } = await import("@/lib/data/moderation.server");
  return orThrow(await readBannedAmong(client, userIds), "tournament bans");
}

/** A finished Arena's table as it was stored and paid (T12), each row with that player's wins and streak. */
async function finalArenaPlaces(client: Db, eventId: string, players: readonly ArenaPlayerRow[]): Promise<(ArenaPlayer & { place: number })[]> {
  const results = orThrow(await readResults(client, eventId), "arena final results");
  const byId = new Map(players.map((p) => [p.user_id, p]));
  return results.flatMap((r) => {
    const p = byId.get(r.user_id);
    return p ? [{ ...arenaPlayerOf(p), points: r.points ?? p.points, place: r.place }] : [];
  });
}

/** The live leaderboard (every entrant who has played), the caller's row pinned. */
export async function arenaBoard(client: Db, userId: string, eventId: unknown, nowMs: number): Promise<ArenaBoard | null> {
  const id = String(eventId ?? "");
  const row = await eventRow(client, id);
  if (!row || row.kind !== "arena") return null;
  const current = await advanceEvent(client, row, nowMs);
  // A duel just played hands its player back here (24 Dec 2026): their points are in before the board is read.
  if (current.status === "live") await settleMine(client, id, userId, nowMs);
  const players = orThrow(await readArenaPlayers(client, id), "arena players");
  // A player with a flagged run earns no points in this Arena: off the board, their own result under review.
  const flagged = await flaggedIn(client, id);
  const ranked =
    current.status === "finished"
      ? await finalArenaPlaces(client, id, players)
      : arenaStandings(players.filter((p) => !flagged.has(p.user_id)).map(arenaPlayerOf));
  const mine = ranked.find((p) => p.userId === userId);
  const shown = ranked.slice(0, 50);
  // Every row's plate in one batch (the caller's own pinned row included): Joe's rule of 11 Nov 2026.
  const plates = await platesFor(
    client,
    userId,
    [...shown, ...(mine ? [mine] : [])].map((p) => ({ userId: p.userId, name: "Player" })),
    nowMs,
  );
  // Each row's player by public id, never their account id (Security C3).
  const publicIds = await toPublic(client, [...shown, ...(mine ? [mine] : [])].map((p) => p.userId));
  const rowOf = (p: ArenaPlayer & { place: number }): ArenaBoardRow => {
    const plate = plates.get(p.userId) ?? UNKNOWN_PLATE;
    return {
      place: p.place,
      playerId: publicIds.get(p.userId) ?? "",
      name: plateName(plate),
      plate,
      points: p.points,
      wins: p.wins,
      streak: p.streak,
      played: p.played,
      isMe: p.userId === userId,
    };
  };
  const rows = shown.map(rowOf);
  return {
    eventId: id,
    endsAt: msOf(current.ends_at),
    status: statusOf(current.status),
    players: ranked.length,
    rows,
    me: mine ? rows.find((r) => r.isMe) ?? rowOf(mine) : null,
    uncounted: orThrow(await readUncountedDuels(client, id, userId), "arena duels"),
    underReview: flagged.has(userId),
  };
}

/**
 * Whether an Arena duel's room is won once game `round` has its result: the duel stops at 2–0, as W3b's rated best of 3
 * does (`matchClinched`). False for every other room. A failed read throws: the room waits on its results for the
 * phones' next tick rather than playing a game past a duel already won.
 */
export async function arenaDuelClinched(client: Db, room: { id: string; round_count: number; puzzles_public: unknown }, round: number): Promise<boolean> {
  if (round >= room.round_count || !(await isTournamentRoom(client, room.id))) return false;
  await loadTimeHelper();
  const { readRoomResults } = await import("@/lib/data/results.server");
  const results = orThrow(await readRoomResults(client, room.id), "arena clinch results");
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const { matchClinched } = await import("@/lib/rated/matchmaking");
  const games = arenaGames(pubs.slice(0, round), (results ?? []).filter((r) => r.round_number <= round));
  return games.length === round && matchClinched(await placedGames(games, results ?? []), room.round_count);
}

/** A room that is an Arena duel (Play again is refused there; chat follows the stranger rules). */
export async function isTournamentRoom(client: Db, roomId: string): Promise<boolean> {
  const { data, error } = await readArenaDuelByRoom(client, roomId);
  // A database without the tournament tables has no tournament rooms; any other failure is never "an ordinary room".
  if (error && !isMissingRelation(error)) throw dbError(error, "tournament room");
  if (data !== null && data !== undefined) return true;
  // A Category Cup or Championship match (W4c).
  const { isBigEventRoom } = await import("./eventsFlow.server");
  return isBigEventRoom(client, roomId);
}

async function finishArena(client: Db, row: TournamentEventRow, nowMs: number): Promise<void> {
  await loadTimeHelper();
  // Every read here is had or refused: an event finished on an empty answer would close for good with nobody placed.
  const duels = orThrow(await readArenaDuels(client, row.id), "arena duels");
  const late = nowMs - msOf(row.ends_at) >= ARENA_LATE_DUEL_MS;
  let open = 0;
  for (const duel of duels.filter((d) => d.status === "playing"))
    if ((await settleArenaDuel(client, duel, nowMs, { voidUnfinished: late })) === "playing") open++;
  if (open > 0) return; // duels started in the window play to their end
  const players = orThrow(await readArenaPlayers(client, row.id), "arena players");
  // Flagged runs: no place, so no prize, trophy or badge (Joe, 11 Nov 2026).
  const flagged = await flaggedIn(client, row.id);
  const banned = await bannedOf(client, players.map((p) => p.user_id));
  const ranked = arenaStandings(players.filter((p) => !flagged.has(p.user_id) && !banned.has(p.user_id)).map(arenaPlayerOf));
  const finished = orThrow(
    await finishRpc(
    client,
    row.id,
    ranked.map((p) => ({ user_id: p.userId, place: p.place, points: p.points, total: null, tie_ms: null })),
    ),
    "tournament finish",
  );
  if (finished) {
    finishedEvents("arena", ranked);
    await payEvent(client, row.id, nowMs);
  }
}

/** tournament_finished for every ranked player, recorded by the one call that finished the event. */
function finishedEvents(kind: TournamentKind, ranked: readonly { userId: string; place: number }[]): void {
  for (const p of ranked) recordEvents({ event: "tournament_finished", playerId: p.userId, props: { kind, place: p.place } });
}

/* ------------------------------------------------------------------ Score Attack */

/** The Score Attack's async room, dealt once from the day's featured pick (the same for everyone). */
export async function scoreAttackRoom(client: Db, row: TournamentEventRow) {
  const { roomById, roomByKey, createAsyncRoom, completeAsyncRoom } = await import("@/lib/duel/asyncRoom.server");
  if (row.async_room_id) {
    const room = await roomById(client, row.async_room_id);
    if (room) return room;
  }
  const key = `score_attack:${row.id.split(":")[1]}`;
  const deal = async (seed: number) => {
    const pick = isRoomPick(row.pick) ? row.pick : null;
    if (!pick) throw new Error("tournaments: a Score Attack needs a pick");
    const { dealRoomRounds } = await import("@/lib/duel/roomDeal");
    const { dealRounds } = await import("@/lib/duel/generate.server");
    const types = dealRoomRounds({ picks: [pick], rounds: scoreAttackRounds(pick) }, { seed }).types;
    let unblockRow = null;
    if (types.includes("unblock")) {
      const { drawUnblockRow } = await import("@/lib/duel/unblock.server");
      unblockRow = await drawUnblockRow(client);
    }
    // The event's level (difficulty framework, 15 Nov 2026; default Normal, so every event deals as before).
    return dealRounds(types, { seed, unblockRow, level: levelOrNormal((row as { level?: unknown }).level) });
  };
  let room = await roomByKey(client, key);
  if (room) {
    // Stored without its private half by a call that failed part way: finished from its own seed.
    const half = room;
    room = await completeAsyncRoom(client, half, () => deal(Number(half.seed)));
  } else {
    const { newRoomSeed } = await import("@/lib/duel/selection");
    const seed = newRoomSeed();
    const puzzles = await deal(seed);
    room = await createAsyncRoom(client, {
      kind: "score_attack",
      key,
      day: row.id.split(":")[1] ?? null,
      seed,
      puzzles,
      opensAt: msOf(row.starts_at),
      closesAt: msOf(row.ends_at),
      createdBy: null,
    });
  }
  await setEventRoom(client, row.id, room.id);
  return room;
}

/** Starts (or continues) the caller's one Score Attack attempt; entrants only, while it is live. */
export async function scoreAttackStart(
  client: Db,
  userId: string,
  eventId: unknown,
  nowMs: number,
  switches: TournamentSwitches = TOURNAMENT_SWITCHES,
): Promise<{ ok: true; roomId: string } | { ok: false; message: string }> {
  const id = String(eventId ?? "");
  let row = await ensureEvent(client, id, switches);
  if (!row || row.kind !== "score_attack") return { ok: false, message: "That Score Attack isn’t running." };
  if (!(await openTo(client, userId, switches))) return { ok: false, message: "Tournaments aren’t open yet." };
  row = await advanceEvent(client, row, nowMs);
  const entry = orThrow(await readEntry(client, id, userId), "tournament entry");
  if (!entry || entry.refunded_at) return { ok: false, message: "Enter this Score Attack first." };
  const room = await scoreAttackRoom(client, row);
  const { attemptFor, startAttempt } = await import("@/lib/duel/asyncRoom.server");
  const existing = await attemptFor(client, room.id, userId);
  if (existing) return { ok: true, roomId: room.id };
  if (row.status !== "live" || nowMs >= msOf(row.ends_at)) return { ok: false, message: "This Score Attack has closed." };
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  const refusal = await roomRefusal(client, userId);
  if (refusal) return { ok: false, message: refusal };
  const name = (await accountName(client, userId)) ?? "Player";
  const started = await startAttempt(client, room, userId, { name, colour: null, icon: null }, nowMs);
  if (!started.ok) return { ok: false, message: started.message };
  return { ok: true, roomId: room.id };
}

/** Score Attack standings from the room's attempts (entrants only), the room tie-break deciding level totals. */
async function scoreAttackRanking(client: Db, row: TournamentEventRow, nowMs: number) {
  const { boardAttemptsIn, attemptView } = await import("@/lib/duel/asyncRoom.server");
  const room = await scoreAttackRoom(client, row);
  const attempts = await boardAttemptsIn(client, room);
  const closed = nowMs >= msOf(row.ends_at);
  const current = [];
  // Rounds begun before the end and still taking answers: the server stores what they score, so nothing settles yet.
  let inPlayAtEnd = 0;
  for (const a of attempts) {
    if (!closed || a.finished_at) {
      current.push(a);
      continue;
    }
    const seen = await attemptView(client, room, a, nowMs);
    current.push(seen.attempt);
    if (seen.view.rounds.some((r) => r.startedAt !== null && r.score === null)) inPlayAtEnd++;
  }
  const entries = orThrow(await (await import("@/lib/data/tournaments.server")).readEntries(client, row.id), "tournament entrants");
  const entered = new Set(entries.filter((e) => !e.refunded_at).map((e) => e.user_id));
  const inPlay = current.filter((a) => entered.has(a.user_id) && (closed || a.finished_at));
  // Flagged runs (Joe, 11 Nov 2026): an attempt with a round the server's grading flagged scores nothing here, so no
  // place, prize, trophy, badge or Joules; each flag is logged once for Joe's review.
  const flagged = await flaggedIn(client, row.id);
  const { resultsOf } = await import("@/lib/duel/asyncRoom.server");
  for (const a of inPlay) {
    if (flagged.has(a.user_id)) continue;
    for (const r of await resultsOf(client, a.id)) {
      const reason = serverFlag(r.extra);
      if (!reason) continue;
      flagged.add(a.user_id);
      const { error } = await flagRpc(client, {
        eventId: row.id,
        playerId: a.user_id,
        source: "score_attack",
        sourceId: a.id,
        gameIdx: r.round_number - 1,
        game: room.round_order[r.round_number - 1] ?? "",
        reason,
      });
      if (error) throw new Error(`tournaments: ${error.message}`);
    }
  }
  const banned = await bannedOf(client, inPlay.map((a) => a.user_id));
  const counted = inPlay.filter((a) => !flagged.has(a.user_id) && !banned.has(a.user_id));
  return {
    room,
    flagged,
    banned,
    inPlayAtEnd,
    attempts: current,
    standings: scoreAttackStandings(
      counted.map((a) => ({
        userId: a.user_id,
        name: a.display_name,
        total: a.total_score,
        tieMs: Number(a.tie_ms),
        finishedAt: a.finished_at ? msOf(a.finished_at) : msOf(row.ends_at),
        finished: a.finished_at !== null,
        roundsDone: a.rounds_done,
      })),
    ),
  };
}

/** A page of Score Attack rows with their plates, in one batch (Joe's rule of 11 Nov 2026). */
async function scoreAttackRows(
  client: Db,
  userId: string,
  shown: readonly { place: number; userId: string; name: string; total: number }[],
  nowMs: number,
): Promise<ScoreAttackBoardRow[]> {
  const plates = await platesFor(client, userId, shown.map((s) => ({ userId: s.userId, name: s.name })), nowMs);
  return shown.map((s) => {
    const plate = plates.get(s.userId) ?? UNKNOWN_PLATE;
    return { place: s.place, name: plateName(plate), plate, total: s.total, isMe: s.userId === userId };
  });
}

/** The board: open once the caller's attempt has finished or the day has closed (the Daily's rule). */
export async function scoreAttackBoard(client: Db, userId: string, eventId: unknown, nowMs: number): Promise<ScoreAttackBoard | null> {
  const id = String(eventId ?? "");
  const stored = await eventRow(client, id);
  if (!stored || stored.kind !== "score_attack") return null;
  const row = await advanceEvent(client, stored, nowMs);
  if (row.status === "finished") return finalScoreAttackBoard(client, userId, row, nowMs);
  const { room, attempts, standings, flagged } = await scoreAttackRanking(client, row, nowMs);
  const mine = attempts.find((a) => a.user_id === userId) ?? null;
  const closed = nowMs >= msOf(row.ends_at);
  const open = closed || !!mine?.finished_at;
  const placeOf = standings.find((s) => s.userId === userId)?.place ?? null;
  return {
    eventId: id,
    rounds: room.round_count,
    open,
    count: standings.length,
    rows: open ? await scoreAttackRows(client, userId, standings.slice(0, 50), nowMs) : [],
    // A flagged attempt: no score here (its total isn't shown), its result under review.
    me: mine
      ? { place: open ? placeOf : null, total: flagged.has(userId) ? 0 : mine.total_score, finished: !!mine.finished_at, roundsDone: mine.rounds_done }
      : null,
    underReview: flagged.has(userId),
  };
}

/** A finished Score Attack's board: the places stored when it finished and paid (T12), never worked out again. */
async function finalScoreAttackBoard(client: Db, userId: string, row: TournamentEventRow, nowMs: number): Promise<ScoreAttackBoard> {
  const { attemptsIn } = await import("@/lib/duel/asyncRoom.server");
  const room = await scoreAttackRoom(client, row);
  const [results, attempts, flagged] = await Promise.all([
    readResults(client, row.id).then((r) => orThrow(r, "score attack final results")),
    attemptsIn(client, room.id),
    flaggedIn(client, row.id),
  ]);
  const names = new Map(attempts.map((a) => [a.user_id, a.display_name]));
  const shown = results.slice(0, 50).map((r) => ({ place: r.place, userId: r.user_id, name: names.get(r.user_id) ?? "Player", total: r.total ?? 0 }));
  const placed = results.find((r) => r.user_id === userId);
  const mine = attempts.find((a) => a.user_id === userId);
  return {
    eventId: row.id,
    rounds: room.round_count,
    open: true,
    count: results.length,
    rows: await scoreAttackRows(client, userId, shown, nowMs),
    me: mine
      ? {
          place: placed?.place ?? null,
          total: placed ? (placed.total ?? 0) : flagged.has(userId) ? 0 : mine.total_score,
          finished: !!mine.finished_at,
          roundsDone: mine.rounds_done,
        }
      : null,
    underReview: flagged.has(userId),
  };
}

async function finishScoreAttack(client: Db, row: TournamentEventRow, nowMs: number): Promise<void> {
  const { attempts, standings, flagged, banned, inPlayAtEnd } = await scoreAttackRanking(client, row, nowMs);
  // The last rounds begun in the day play to their end, as an Arena's last duels do (24 Dec 2026); each round's own
  // clock closes it, so this waits minutes at most and the next tick asks again.
  if (inPlayAtEnd > 0) return;
  // Joules for finishing a Score Attack (150), once per account and event (D2's key): before the event is marked
  // finished, so one that can be neither paid nor kept as owed leaves it live and the next tick asks again.
  const { creditTournamentJoules } = await import("@/lib/pass/pass.server");
  for (const a of attempts.filter((x) => x.finished_at && !flagged.has(x.user_id) && !banned.has(x.user_id)))
    await creditTournamentJoules(client, { userId: a.user_id, eventId: row.id, kind: "finished", atMs: msOf(a.finished_at) });
  const finished = orThrow(
    await finishRpc(
    client,
    row.id,
    standings.map((s) => ({ user_id: s.userId, place: s.place, points: null, total: s.total, tie_ms: s.tieMs })),
    ),
    "tournament finish",
  );
  if (finished) {
    finishedEvents("score_attack", standings);
    await payEvent(client, row.id, nowMs);
  }
}

/* ------------------------------------------------------------------ prizes, trophies, badges */

/** One badge (its coins with it), once per account. Throws when it couldn't be given: the event is then still unpaid. */
async function award(client: Db, userId: string, slug: string, detail: Record<string, string | number | boolean>): Promise<void> {
  const { awardBadge } = await import("@/lib/badges/badges.server");
  const status = await awardBadge(client, userId, slug, detail);
  if (status === "unknown_badge") console.error("[tournaments] badge", slug, status);
}

/**
 * Pays a finished event: each place its fixed prize where the field is big enough (the safeguard), the trophy with
 * it, then the badges. Every step is idempotent (the prize row and ledger key, the trophy row, badge_award), so a
 * second call pays nothing more. One player's failure never holds up the others; the first is thrown once everyone has
 * been tried, and the event then stays unpaid for the next tick (T6).
 */
export async function payEvent(client: Db, eventId: string, _nowMs: number): Promise<{ paid: number; coins: number }> {
  const row = await eventRow(client, eventId);
  if (!row || row.status !== "finished" || !isTournamentKind(row.kind)) return { paid: 0, coins: 0 };
  const kind = row.kind;
  const results = orThrow(await readResults(client, eventId), "tournament results");
  let paid = 0;
  let coins = 0;
  let failed: unknown = null;
  const payOne = async (r: (typeof results)[number]) => {
    const prize = prizeFor(kind, r.place, prizeField(row));
    const medal = prize?.trophy ?? null;
    if (prize) {
      const { data, error } = await payPrizeRpc(client, {
        eventId,
        userId: r.user_id,
        place: r.place,
        coins: prize.coins,
        medal,
        title: medal ? `${row.title}, ${placeLabel(r.place, r.place)}` : null,
      });
      if (error) throw new Error(`tournaments: ${error.message}`);
      if (data?.coins) {
        paid++;
        coins += data.coins;
        recordEvents({ event: "prize_paid", playerId: r.user_id, props: { kind, place: r.place, coins: data.coins } });
        recordEvents({ event: "coins_credited", playerId: r.user_id, props: { reason: "tournament_prize", amount: data.coins } });
      }
    }
    await award(client, r.user_id, "entrant", { event: eventId });
    if (medal) await award(client, r.user_id, "trophy-hunter", { event: eventId });
    if (medal === "gold") {
      await award(client, r.user_id, "champion", { event: eventId });
      if (kind === "arena") await award(client, r.user_id, "arena-champion", { event: eventId });
      if (kind === "score_attack") await award(client, r.user_id, "score-attack-champion", { event: eventId });
      const golds = orThrow(await readGoldCount(client, r.user_id), "tournament golds");
      if (golds >= SERIAL_WINNER_WINS) await award(client, r.user_id, "serial-winner", { event: eventId });
    }
  };
  for (const r of results) await payOne(r).catch((err: unknown) => void (failed ??= err));
  // Too few entered for anything to be won (T10): everyone's entry goes back, once, before the event counts as paid.
  if (kind === "score_attack" && row.entrants < smallestPaidField(kind)) {
    const back = await refundSmallRpc(client, eventId, smallestPaidField(kind));
    if (back.error) failed ??= dbError(back.error, "tournament entries back");
  }
  if (failed) throw failed;
  // Paid in full: until this is stored the tick pays the event again (every step above pays once). The Category Cup and
  // the Championship are marked once their own awards are done too (eventsFlow.server.ts awardExtras).
  if (kind === "arena" || kind === "score_attack") orThrow(await markEventPaid(client, eventId), "tournament paid");
  return { paid, coins };
}

/**
 * How long after an event finished the tick still looks for one whose paying was cut short, for those finished before
 * migration 20261226120000. Every later one is looked for until it is paid.
 */
export const UNPAID_LOOKBACK_MS = 3 * 86_400_000;

/** Finishes paying the events a failed read or write cut short (payEvent and awardExtras each pay once). */
async function payUnpaid(client: Db, nowMs: number, attempt: (what: string, run: () => Promise<unknown>) => Promise<void>): Promise<void> {
  const unpaid = orThrow(await readUnpaidEvents(client, iso(nowMs - UNPAID_LOOKBACK_MS)), "unpaid tournaments");
  for (const row of unpaid)
    await attempt(`pay ${row.id}`, async () => {
      if (row.kind === "category_cup" || row.kind === "championship") await advanceEvent(client, row, nowMs);
      else await payEvent(client, row.id, nowMs);
    });
}

/* ------------------------------------------------------------------ the tick (Cron Trigger, every 5 minutes) */

export interface TickRun {
  ensured: number;
  advanced: number;
  reminded: number;
}

/** How long a reminder that couldn't be sent is tried again (an Arena's or a cup's lead: never past its start). */
const REMIND_RETRY_MS = ARENA_REMIND_LEAD_MS;

/** When an event's reminder goes out. */
export function reminderDueAt(ev: Pick<ScheduledEvent, "kind" | "startsAt">): number {
  // The Arena, the Category Cup and the Joulz Championship (W4c): before the start; the all-day Score Attack: midday.
  return ev.kind === "score_attack" ? ev.startsAt + SCORE_ATTACK_REMIND_AFTER_MS : ev.startsAt - ARENA_REMIND_LEAD_MS;
}

/**
 * Stores the coming day's events, moves every open event on by the clock (start, call off and refund, finish and
 * pay), and sends due reminders through B2's tournament-starting notification (once per account and event).
 */
export async function runTournamentTick(client: Db, nowMs: number, switches: TournamentSwitches = TOURNAMENT_SWITCHES): Promise<TickRun> {
  const run: TickRun = { ensured: 0, advanced: 0, reminded: 0 };
  const coming = scheduleBetween(nowMs - 86_400_000, nowMs + 86_400_000, switches);
  // One event's failure never holds up the others: each is tried, and the tick then fails with the first (so the task
  // is logged as failed). Everything here is safe to run again, which the next tick does.
  let failure: unknown = null;
  const attempt = async (what: string, step: () => Promise<unknown>) => {
    try {
      await step();
    } catch (err) {
      failure ??= err;
      console.error("[tournaments] tick", what, err instanceof Error ? err.message : err);
    }
  };
  for (const ev of coming)
    await attempt(`store ${ev.id}`, async () => {
      if (await ensureEvent(client, ev.id, switches)) run.ensured++;
    });
  await attempt("open events", async () => {
    for (const row of orThrow(await readOpenEvents(client, iso(nowMs + 1)), "open tournaments"))
      await attempt(`advance ${row.id}`, async () => {
        await advanceEvent(client, row, nowMs);
        run.advanced++;
      });
  });
  await attempt("unpaid events", () => payUnpaid(client, nowMs, attempt));
  const { notifyTournamentStarting } = await import("@/lib/push/notify.server");
  for (const ev of coming) {
    const due = reminderDueAt(ev);
    if (nowMs < due || nowMs >= ev.endsAt) continue;
    await attempt(`remind ${ev.id}`, async () => {
      const row = await eventRow(client, ev.id);
      if (!row || row.status === "cancelled" || row.status === "finished") return;
      const users = orThrow(await readPendingReminders(client, ev.id), "tournament reminders");
      const sent: string[] = [];
      for (const user of users) {
        try {
          const outcome = await notifyTournamentStarting(client, user, `${row.title} (${KIND_LABEL[ev.kind]})`, ev.id, { nowMs });
          // Not sent: tried again by the next ticks while the reminder is still worth having (before the start).
          if (outcome === "failed" && nowMs < due + REMIND_RETRY_MS) continue;
        } catch (err) {
          console.error("[tournaments] reminder", err instanceof Error ? err.message : err);
        }
        sent.push(user);
      }
      run.reminded += orThrow(await markReminded(client, ev.id, sent), "tournament reminded");
    });
  }
  if (failure) throw failure;
  return run;
}

