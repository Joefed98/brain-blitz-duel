/**
 * Connect a TV's server side (pair.ts). Three rules:
 *  - The code on the screen opens nothing. Only the TV that holds its secret is ever given a room, and only by someone seated in that room.
 *  - A room has one TV. A new one takes over from the last, which goes back to waiting; letting it go deletes the room's TV code, so nothing
 *    that screen still holds works.
 *  - It is open only to rooms the door lets in (src/lib/roomFeatures/door.server.ts), asked at the claim.
 */
import type { Db } from "@/lib/data/db.server";
import { deleteTvCodeForRoom, readTvCode, readTvCodeForRoom } from "@/lib/data/tv.server";
import { claimTvPairing, deleteOldTvPairings, deleteTvPairingsForRoom, insertTvPairing, noteTvPairingSeen, readTvPairing, readTvPairingForRoom, setTvPairingCode, type TvPairingRow } from "@/lib/data/tvPairing.server";
import { readRoom } from "@/lib/data/rooms.server";
import { readPlayers } from "@/lib/data/players.server";
import { CHALLENGE_CODE_ALPHABET } from "@/lib/duel/challenge";
import { orThrow } from "@/lib/duel/dbError";
import { readRoomSettings } from "@/lib/duel/roomSettings";
import { roomKind } from "@/lib/party/kind";
import { featuresForRoom } from "@/lib/roomFeatures/door.server";
import { SHOW_CHANNEL_ENABLED } from "@/config/liveRoomConfig";
import { TV_CODE_LENGTH, TV_CODE_TTL_MS } from "../tv";
import { tvCodeFor } from "../tv.server";
import { NO_ROOM_TV, PAIR_ALIVE_MS, PAIR_SEEN_EVERY_MS, PAIR_TTL_MS, TV_LOST_AFTER_MS, TV_LOST_AFTER_PUSHED_MS, type PairClaim, type PairOpen, type PairPoll, type RoomTvStatus } from "./pair";

const iso = (ms: number): string => new Date(ms).toISOString();
const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const random = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n));
const hashOf = async (secret: string): Promise<string> => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret))));
const newCode = (): string => [...random(TV_CODE_LENGTH)].map((b) => CHALLENGE_CODE_ALPHABET[b % CHALLENGE_CODE_ALPHABET.length]).join("");

/** A new code for a TV with no room. Never one a room's TV code already is: both are typed in the same places. */
export async function openPairing(client: Db, nowMs: number): Promise<PairOpen> {
  await deleteOldTvPairings(client, iso(nowMs));
  const secret = hex(random(24));
  const secret_hash = await hashOf(secret);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    if (orThrow(await readTvCode(client, code), "tv pair code")) continue;
    const { error } = await insertTvPairing(client, { code, secret_hash, expires_at: iso(nowMs + PAIR_TTL_MS) });
    if (!error) return { ok: true, code, secret, expiresInMs: PAIR_TTL_MS };
  }
  return { ok: false, reason: "busy" };
}

const alive = (row: TvPairingRow, nowMs: number): boolean => nowMs < Date.parse(row.expires_at);

/** What the TV holding this secret has. A wrong secret is told what a code that never was is told. */
export async function pollPairing(client: Db, code: string, secret: string, nowMs: number): Promise<PairPoll> {
  const row = orThrow(await readTvPairing(client, code), "tv pair");
  if (!row || !alive(row, nowMs) || row.secret_hash !== (await hashOf(secret))) return { state: "gone" };
  if (nowMs - Date.parse(row.seen_at) >= PAIR_SEEN_EVERY_MS) await noteTvPairingSeen(client, code, iso(nowMs)).catch(() => undefined);
  if (!row.duel_id || !row.tv_code) return { state: "waiting", expiresInMs: Date.parse(row.expires_at) - nowMs };
  const room = orThrow(await readRoom(client, row.duel_id), "tv pair room");
  const code6 = orThrow(await readTvCodeForRoom(client, row.duel_id), "tv pair code");
  if (!room || room.disbanded_at || code6?.code !== row.tv_code) return { state: "gone" };
  return { state: "room", tvCode: row.tv_code, host: hostOf(orThrow(await readPlayers(client, room.id), "tv pair players") ?? [], room.host_user_id), kind: roomKind(readRoomSettings(room.selected_categories).settings) };
}

/** The name the room goes by: its host's. */
const hostOf = (players: readonly { user_id: string | null; display_name: string }[], host: string | null): string => (players.find((p) => p.user_id === host) ?? players[0])?.display_name ?? "Joulz";

/** A phone seated in the room names the code on a TV. Asked again for the same room, it says yes again: nobody need know if the first got through. */
export async function claimPairing(client: Db, roomId: string, userId: string, code: string, nowMs: number): Promise<PairClaim> {
  const room = orThrow(await readRoom(client, roomId), "tv claim room");
  if (!room || room.disbanded_at) return { ok: false, reason: "seat" };
  const players = orThrow(await readPlayers(client, roomId), "tv claim players") ?? [];
  if (!players.some((p) => p.user_id === userId && p.status !== "left")) return { ok: false, reason: "seat" };
  if (!(await featuresForRoom(client, roomId)).tv) return { ok: false, reason: "off" };
  const row = orThrow(await readTvPairing(client, code), "tv claim");
  if (!row) return { ok: false, reason: "code" };
  if (row.duel_id && row.duel_id !== roomId && alive(row, nowMs)) return { ok: false, reason: "taken" };
  // Run out, or the screen was turned off with it up: a room given to it would show nowhere.
  if (!alive(row, nowMs) || (!row.duel_id && nowMs - Date.parse(row.seen_at) > PAIR_ALIVE_MS)) return { ok: false, reason: "late" };
  // The same code again for the same room, with its TV code still good: nothing to do.
  if (row.duel_id === roomId && row.tv_code && orThrow(await readTvCodeForRoom(client, roomId), "tv claim code")?.code === row.tv_code) return { ok: true, host: hostOf(players, room.host_user_id) };
  const won = orThrow(await claimTvPairing(client, code, roomId, row.duel_id ? "this" : "waiting", iso(nowMs), iso(nowMs + TV_CODE_TTL_MS)), "tv claim");
  if (!won?.length) return { ok: false, reason: "taken" };
  // One TV a room: a new code, so the last screen's stops working and it goes back to waiting.
  orThrow(await deleteTvCodeForRoom(client, roomId), "tv claim code");
  orThrow(await deleteTvPairingsForRoom(client, roomId, code), "tv claim others");
  const made = await tvCodeFor(client, roomId, userId, nowMs);
  if (!made) return { ok: false, reason: "seat" };
  orThrow(await setTvPairingCode(client, code, roomId, made.code), "tv claim set");
  return { ok: true, host: hostOf(players, room.host_user_id) };
}

/** Whether this player may let the room's TV go: its host, or whoever connected it. */
const mayLetGo = (host: string | null, createdBy: string | undefined, userId: string): boolean => userId === host || userId === createdBy;

/** The room's TV let go: its code is deleted, so the screen goes back to waiting and nothing it holds works again. */
export async function dropRoomTv(client: Db, roomId: string, userId: string): Promise<{ ok: boolean }> {
  const room = orThrow(await readRoom(client, roomId), "tv drop room");
  const row = orThrow(await readTvCodeForRoom(client, roomId), "tv drop code");
  if (!room || !mayLetGo(room.host_user_id, row?.created_by, userId)) return { ok: false };
  orThrow(await deleteTvCodeForRoom(client, roomId), "tv drop");
  orThrow(await deleteTvPairingsForRoom(client, roomId), "tv drop pair");
  return { ok: true };
}

/** The room's TV as a seated phone sees it. Lost only if it came by pairing: a laptop somebody closed on purpose is not news. */
export async function roomTvStatus(client: Db, roomId: string, userId: string, nowMs: number, pushed = SHOW_CHANNEL_ENABLED): Promise<RoomTvStatus> {
  const row = orThrow(await readTvCodeForRoom(client, roomId), "tv status");
  const seen = row?.last_seen_at ? Date.parse(row.last_seen_at) : Number.NaN;
  if (!row || !Number.isFinite(seen)) return NO_ROOM_TV;
  const room = orThrow(await readRoom(client, roomId), "tv status room");
  const mine = mayLetGo(room?.host_user_id ?? null, row.created_by, userId);
  const quiet = nowMs - seen;
  const lostAfter = pushed ? TV_LOST_AFTER_PUSHED_MS : TV_LOST_AFTER_MS;
  if (quiet <= lostAfter) return { tv: "on", mine };
  const paired = orThrow(await readTvPairingForRoom(client, roomId), "tv status pair");
  return paired ? { tv: "lost", mine } : NO_ROOM_TV;
}
