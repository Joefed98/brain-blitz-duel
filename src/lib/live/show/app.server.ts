/**
 * The main app's side of the show channel (docs/live/server-plan.md section 13): the tickets, and the answer the live Worker
 * asks for. The app keeps every rule about what a TV may see: the answer is the TV's own view (`tvReadFor`), and whether
 * anything live may go with it.
 */
import { LIVE_CROWD_ENABLED } from "@/config/liveRoomConfig";
import { adminDb, type Db } from "@/lib/data/db.server";
import { readPlayers } from "@/lib/data/players.server";
import { readTvCode, readTvCodeForRoom } from "@/lib/data/tv.server";
import { TV_CODE_TTL_MS } from "@/lib/tv/tv";
import { isMatchRoom, tvReadFor } from "@/lib/tv/tv.server";
import type { PuzzleData } from "@/lib/duel/types";
import { signToken } from "../crowd/protocol";
import { crowdFieldOf } from "../crowd/round";
import { crowdTicketFor } from "../crowd/ticket.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { lookingOnDark } from "../lastRound";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../match/sign";
import type { ShowReceipt, ShowTicket } from "./host";
import type { ShowAnswer } from "./protocol";

/**
 * Long enough to connect with, and no longer: a line that is up stays up, and one that comes back later asks for another. The
 * app checks the TV's code again at every ask, and says who holds each seat, so an old ticket opens nothing by itself.
 */
const TICKET_MS = 5 * 60_000;
/** A TV seen this lately is worth a phone's line. While the channel works the object asks at least every 30 s. */
const TV_LATELY_MS = 75_000;
const FRESH_MS = 60_000;
const secretOf = (): string => process.env["LIVE_HMAC_KEY"] ?? "";

export type ShowTicketAnswer = { room: string; ticket: string } | null;

/** Whether a TV has asked for this room lately, its sound on or off. */
export async function showWanted(client: Db, roomId: string, now: number): Promise<boolean> {
  const { data } = await readTvCodeForRoom(client, roomId);
  const seen = Date.parse(data?.last_seen_at ?? "");
  return Number.isFinite(seen) && now - seen < TV_LATELY_MS;
}

/** Who holds a seat, as the Worker is told it: the same player in the same room, and nobody's account. */
export async function seatMark(roomId: string, userId: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${roomId}:${userId}`)));
  return [...digest.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** A TV's ticket, for a code still in use. Whether its room may be shown is asked at every ask. */
export async function tvShowTicket(client: Db, code: string, now: number, secret = secretOf()): Promise<ShowTicketAnswer> {
  const { data: row } = await readTvCode(client, code);
  if (!row || !(now - Date.parse(row.created_at) < TV_CODE_TTL_MS)) return null;
  const room = row.duel_id;
  return { room, ticket: await signToken({ kind: "show", room, role: "tv", slot: 0, code, exp: now + TICKET_MS } satisfies ShowTicket, secret) };
}

/** A player's, for the room they are in. */
export async function phoneShowTicket(client: Db, roomId: string, userId: string, now: number, secret = secretOf()): Promise<ShowTicketAnswer> {
  const { data: players } = await readPlayers(client, roomId);
  const me = players?.find((p) => p.user_id === userId && p.status !== "left");
  if (!me) return null;
  return { room: roomId, ticket: await signToken({ kind: "show", room: roomId, role: "phone", slot: me.player_slot, code: "", who: await seatMark(roomId, userId), exp: now + TICKET_MS } satisfies ShowTicket, secret) };
}

/** The receipt a phone may show the TV for a reaction the app has just let through (chat.functions.ts). */
export async function showReceipt(room: string, slot: number, code: string, at: number, secret = secretOf()): Promise<{ show?: string }> {
  return secret.length < 32 ? {} : { show: await signToken({ kind: "react", room, slot, code, at } satisfies ShowReceipt, secret) };
}

/** What the TV holding `code` may be shown now. A code that opens another room than the one asked about opens nothing. */
export async function showAnswerFor(client: Db, ask: { room: string; code: string; sound: boolean }, now: number, { secret = secretOf(), crowdOn = LIVE_CROWD_ENABLED }: { secret?: string; crowdOn?: boolean } = {}): Promise<ShowAnswer> {
  const { data: row } = await readTvCode(client, ask.code);
  if (row && row.duel_id !== ask.room) return { answer: { ok: false, reason: "code" }, lit: false, crowd: null };
  const { answer, room } = await tvReadFor(client, ask.code, now, ask.sound);
  if (!answer.ok || !room) return { answer, lit: false, crowd: null };
  const { data: players } = await readPlayers(client, room.id);
  const marks = await Promise.all((players ?? []).filter((p) => p.status !== "left" && p.user_id).map(async (p) => [p.player_slot, await seatMark(room.id, p.user_id!)] as const));
  const who = { gi: gameIndexOf(room), ...(players ? { seats: Object.fromEntries(marks) } : {}) };
  if (room.status !== "in_progress" || room.phase !== "puzzle") return { answer, lit: false, crowd: null, ...who };
  const round = room.current_round;
  const match = await isMatchRoom(client, room.id);
  const lit = !match && !lookingOnDark(room, round, room.round_count, match);
  const together = lit && crowdOn && crowdFieldOf((room.puzzles_public as unknown as PuzzleData[])[round - 1]);
  const ticket = together ? await crowdTicketFor(client, "tv", room.id, round, { secret, match, now }) : null;
  return { answer, lit, crowd: ticket?.ok ? ticket.ticket : null, ...who };
}

const reply = (status: number, body: unknown): Response => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** POST /api/live/show: the live Worker's signed ask. */
export async function handleShowAsk(request: Request, { client, secret = secretOf(), now = Date.now(), crowdOn }: { client?: Db; secret?: string; now?: number; crowdOn?: boolean } = {}): Promise<Response> {
  if (request.method !== "POST") return reply(405, null);
  if (secret.length < 32) return reply(503, null);
  const raw = await request.text();
  if (raw.length > 1_000 || !(await bodySigned(raw, request.headers.get(LIVE_SIGNATURE_HEADER) ?? "", secret))) return reply(401, null);
  const ask = JSON.parse(raw) as { v?: unknown; kind?: unknown; at?: unknown; room?: unknown; code?: unknown; sound?: unknown };
  if (ask.v !== 1 || ask.kind !== "show" || typeof ask.at !== "number" || typeof ask.room !== "string" || typeof ask.code !== "string") return reply(400, null);
  if (Math.abs(now - ask.at) > FRESH_MS) return reply(401, null);
  try {
    return reply(200, await showAnswerFor(client ?? (await adminDb()), { room: ask.room, code: ask.code, sound: ask.sound === true }, now, { secret, ...(crowdOn === undefined ? {} : { crowdOn }) }));
  } catch (error) {
    console.error("[show] no answer", error);
    return reply(500, null);
  }
}
