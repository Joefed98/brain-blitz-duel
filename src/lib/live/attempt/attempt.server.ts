/**
 * A live round's one attempt, from the main app's side (docs/live/audit-fixes-dec26.md, findings 1, 2, 3 and 9). It is
 * opened when the round's play does, so the players and the terms are read once; the room waits for its decision, and so
 * does a rated match's look at who has left; and when no decision can come any more it is closed here with no result.
 */
import type { Db } from "@/lib/data/db.server";
import { holdLiveEvidence, openLiveAttempt, readLiveAttempt, readLiveStoredAt, settleLiveAttempt, type LiveAttemptRow, type LiveAttemptTerms } from "@/lib/data/live.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoomResults } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { orThrow } from "@/lib/duel/dbError";
import { mergePuzzle } from "@/lib/duel/secrets";
import type { DuelRow } from "@/lib/duel/types";
import type { ResultColumns } from "@/lib/round/result";
import { crowdManifest } from "../crowd/ticket.server";
import { crowdFieldOf } from "../crowd/round";
import { fieldManifest } from "../field/ticket.server";
import { receiptResponse, recordSum } from "../match/receipt";
import { attemptDeadlines, attemptOverdue, isLiveRound, type LiveManifest } from "./round";

const iso = (ms: number): string => new Date(ms).toISOString();

export interface MatchRoom {
  ranked: boolean;
  /** Any tournament's room, Arena duels included. */
  tournament: boolean;
}

async function matchRoom(client: Db, roomId: string): Promise<MatchRoom> {
  const { isRatedRoom } = await import("@/lib/rated/rated.server");
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  const [ranked, tournament] = await Promise.all([isRatedRoom(client, roomId), isTournamentRoom(client, roomId)]);
  return { ranked, tournament };
}

/** The attempt of the live round the room is playing, opened if nobody had. `asked`: the slot asking for a ticket. Null when it is not playing one. */
export async function attemptOf(client: Db, room: DuelRow, asked?: number): Promise<LiveAttemptRow | null> {
  const round = room.current_round;
  const pub = room.puzzles_public[round - 1];
  const start = Date.parse(room.phase_started_at ?? "");
  if (room.status !== "in_progress" || room.phase !== "puzzle" || !pub || !isLiveRound(pub) || !Number.isFinite(start)) return null;
  const key = { duel_id: room.id, game_index: gameIndexOf(room), round_number: round };
  const standing = orThrow(await readLiveAttempt(client, key), "live attempt");
  if (standing && (asked === undefined || standing.asked.includes(asked))) return standing;
  const terms = standing ?? { ...key, ...(await termsOf(client, room, start)) };
  return orThrow(await openLiveAttempt(client, terms, asked), "live attempt");
}

/** A player asking to play: the attempt is opened if it wasn't, and knows that they came. False when the round isn't being played, or they are not in the room. */
export async function askForSeat(client: Db, roomId: string, round: number, userId: string): Promise<boolean> {
  const [room, players] = [orThrow(await readRoom(client, roomId), "live seat"), orThrow(await readPlayers(client, roomId), "live seat") ?? []];
  const me = players.find((p) => p.user_id === userId && p.status !== "left");
  if (!room || !me || room.current_round !== round) return false;
  return (await attemptOf(client, room, me.player_slot))?.state === "open";
}

async function termsOf(client: Db, room: DuelRow, start: number): Promise<Omit<LiveAttemptTerms, "duel_id" | "game_index" | "round_number">> {
  const round = room.current_round;
  const [players, results, secrets, match] = await Promise.all([
    readPlayers(client, room.id).then((r) => orThrow(r, "live attempt players") ?? []),
    readRoomResults(client, room.id).then((r) => orThrow(r, "live attempt results") ?? []),
    readPrivatePuzzles(client, room.id).then((r) => orThrow(r, "live attempt puzzle")),
    matchRoom(client, room.id),
  ]);
  const puzzle = mergePuzzle(room.puzzles_public[round - 1]!, secrets[round - 1]);
  const made: LiveManifest | string = crowdFieldOf(puzzle)
    ? crowdManifest(room, players, puzzle, round, start, match.ranked || match.tournament, undefined, match.ranked)
    : await fieldManifest(client, room, players, results, puzzle, round, start, match);
  const { joinBy, playBy } = attemptDeadlines(puzzle, start);
  return { manifest: typeof made === "string" ? { kind: "none", why: made } : made, opened_at: iso(start), join_by: iso(joinBy), play_by: iso(playBy) };
}

/**
 * Whether the room's live round is still to be decided: until it is, nothing moves the room on or ends its match. Opens the
 * attempt if nobody has, and closes it with no result once none can come. False for every other round.
 */
export async function liveRoundPending(client: Db, room: DuelRow, now: number): Promise<boolean> {
  const attempt = await attemptOf(client, room);
  if (!attempt) return false;
  if (attempt.state !== "open") return false;
  const why = attemptOverdue(attempt, now);
  if (!why) return true;
  console.warn(`[live] closed without a result: ${why} (room ${room.id}, game ${attempt.game_index}, round ${attempt.round_number})`);
  const said = orThrow(await settleLiveAttempt(client, { attempt: termsIn(attempt), state: "void", reason: why, record: null, results: [], at: iso(now) }), "live attempt");
  return said === null;
}

const termsIn = ({ duel_id, game_index, round_number, manifest, opened_at, join_by, play_by }: LiveAttemptTerms): LiveAttemptTerms => ({ duel_id, game_index, round_number, manifest, opened_at, join_by, play_by });

/** What the live server is told of its match. `held`: it is kept to be looked at, and nothing of it is stored. */
export type Settled = { stored: true; again?: true } | { stored: false; why: string; state: "void" | "held" };

export interface SettledMatch {
  room: string;
  gi: number;
  round: number;
  record: string | null;
  /** The terms it was played on, for a round nobody had opened. */
  manifest: LiveManifest;
  start: number;
  deadlines: { joinBy: number; playBy: number };
}

/** The attempt a settled match is for, or why it isn't that match. A round nobody opened is opened by its own settlement. */
export function termsFor(standing: LiveAttemptRow | null, m: SettledMatch): LiveAttemptTerms {
  if (standing) return termsIn(standing);
  return { duel_id: m.room, game_index: m.gi, round_number: m.round, manifest: m.manifest, opened_at: iso(m.start), join_by: iso(m.deadlines.joinBy), play_by: iso(m.deadlines.playBy) };
}

/** Stores the decision in one transaction. Throws only on a database failure, which is worth another call. */
export async function decide(client: Db, attempt: LiveAttemptTerms, record: string | null, results: (ResultColumns & { player_slot: number })[], reason: string | null, now: number): Promise<Settled> {
  const said = orThrow(await settleLiveAttempt(client, { attempt, state: record === null ? "void" : "stored", reason, record, results, at: iso(now) }), "live settle");
  if (said === "stored") return { stored: true };
  if (said === "void") return { stored: false, state: "void", why: `void: ${reason}` };
  if (said === "again") return record === null ? { stored: false, state: "void", why: `void: ${reason}` } : { stored: true, again: true };
  if (said === "over") return { stored: false, state: "held", why: "the round is over" };
  if (said === "conflict") return { stored: false, state: "held", why: "another result stands" };
  throw new Error("live settle: the database gave no answer");
}

/**
 * The players who never came to a ranked round that somebody else won count as leaving the match (Joe, 26 Dec 2026): as if
 * they had pressed Leave now, once. Its own rules do the rest. Throws when the database doesn't answer: the settlement is
 * then called again, and this with it. One who has said since the game was stored that they are here is not marked
 * (docs/rated/live-ranked.md).
 */
export async function noShowsLeft(client: Db, { room: roomId, gi, round }: { room: string; gi: number; round: number }, slots: readonly number[], now: number): Promise<void> {
  if (!slots.length) return;
  const since = orThrow(await readLiveStoredAt(client, { duel_id: roomId, game_index: gi, round_number: round }), "live no-show") ?? iso(now);
  const { markNoShowLeft, readMatchByRoom } = await import("@/lib/data/rated.server");
  const [match, players] = [orThrow(await readMatchByRoom(client, roomId), "live no-show"), orThrow(await readPlayers(client, roomId), "live no-show") ?? []];
  if (!match || match.kind !== "live" || match.status !== "playing") return;
  for (const { user_id } of players.filter((p) => slots.includes(p.player_slot)))
    if (user_id) orThrow(await markNoShowLeft(client, match.id, user_id, iso(now), since), "live no-show");
}

/** The answer that stands for a match already decided. */
export const stands = ({ state, reason }: LiveAttemptRow): Settled => (state === "stored" ? { stored: true, again: true } : { stored: false, state: "void", why: `void: ${reason}` });

/** Whether a settled match was played on the attempt's own terms: everything it says of itself is what was fixed. */
export function sameTerms(manifest: LiveManifest, said: object): boolean {
  const plain = (v: unknown): unknown => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, plain(x)])) : v);
  return Object.entries(said).every(([k, v]) => JSON.stringify(plain((manifest as unknown as Record<string, unknown>)[k])) === JSON.stringify(plain(v)));
}

/** The signed answer to a settlement call: stores, or keeps what can't be stored, and only then gives a receipt. Throws when neither could be done: the live server then keeps the match and calls again. */
export async function settledAnswer(client: Db, body: { room: string; gi: number; round: number; record: string | null }, secret: string, store: (client: Db) => Promise<Settled & { final?: boolean }>): Promise<Response> {
  const { room, gi, round, record } = body;
  const { final = false, ...out } = await store(client);
  const state = out.stored ? "stored" : out.state;
  if (!out.stored) console.warn(`[live] ${out.state === "held" ? "NOT STORED, kept to be looked at" : "no result"}: ${out.why} (room ${room}, game ${gi}, round ${round})`);
  if (!out.stored && out.state === "held") {
    const { error } = await holdLiveEvidence(client, { duel_id: room, game_index: gi, round_number: round }, out.why, body, final);
    if (error) throw new Error("live settle: the evidence was not kept", { cause: error });
  }
  return receiptResponse(out, { state, match: `${room}:${gi}:${round}`, sum: await recordSum(record) }, secret);
}
