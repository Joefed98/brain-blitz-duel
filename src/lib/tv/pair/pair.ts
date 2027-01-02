/**
 * Connect a TV (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PR 958, "Mix 1"): what the TV, the phone and the server share. The TV shows a code
 * of its own; a phone in a room scans or types it; the server gives that TV the room's ordinary TV code. From there on everything is as it
 * was: joulz.uk/tv?code=, TvScreen, the show channel.
 */
import { APP_URL } from "@/config/appUrl";
import type { RoomKind } from "@/lib/party/kind";
import { normaliseTvCode, TV_PATH } from "../tv";

/** A code nobody has claimed is good for this long; the TV then shows a new one by itself. */
export const PAIR_TTL_MS = 10 * 60_000;
/** How often a waiting TV asks, for its first minutes and after them. */
export const PAIR_POLL_MS = 1_500;
export const PAIR_POLL_SLOW_MS = 4_000;
export const PAIR_FAST_FOR_MS = 3 * 60_000;
/** A waiting TV's ask is written down at most this often, and one quiet for longer than PAIR_ALIVE_MS is not there to be given a room. */
export const PAIR_SEEN_EVERY_MS = 5_000;
export const PAIR_ALIVE_MS = 20_000;
/** A room's TV is lost when it has not asked for this long (its asks are written down every 5 s; on the show channel it asks every 30 s). */
export const TV_LOST_AFTER_MS = 14_000;
export const TV_LOST_AFTER_PUSHED_MS = 45_000;
/** A Party round waits for its TV. Off until the party games' session builds the waiting: until then nothing may say it does. */
export const PARTY_WAITS_FOR_TV = false;

export type PairOpen = { ok: true; code: string; secret: string; expiresInMs: number } | { ok: false; reason: "off" | "busy" };
/** What a TV holding the secret is told. `room`: the code of its room, whose host made it, and its kind (null: made without one). */
export type PairPoll = { state: "waiting"; expiresInMs: number } | { state: "room"; tvCode: string; host: string; kind: RoomKind | null } | { state: "gone" };
export type ClaimRefusal = "code" | "late" | "taken" | "seat" | "off" | "busy";
export type PairClaim = { ok: true; host: string } | { ok: false; reason: ClaimRefusal };
/** The room's TV as its phones see it. `mine`: this phone may let it go. */
export interface RoomTvStatus {
  tv: "none" | "on" | "lost";
  mine: boolean;
}
export const NO_ROOM_TV: RoomTvStatus = { tv: "none", mine: false };

/** What a phone says when a claim is refused: what went wrong, and what to do. */
export function claimRefusalLine(reason: ClaimRefusal): string {
  if (reason === "late") return "That code ran out. The TV is showing a new one.";
  if (reason === "taken") return "That TV already has a room on it. Disconnect it from that room first.";
  if (reason === "seat") return "Join the room first, then connect its TV.";
  if (reason === "busy") return "Too many tries. Wait a minute, then try again.";
  if (reason === "off") return "This room can’t use a TV this way yet.";
  return "No TV is showing that code. Check it and try again.";
}

/** The address in a TV's square: a phone's own camera opens it, and the app's scanner reads the code out of it. */
export const pairLink = (code: string): string => `${APP_URL.replace(/\/$/, "")}${TV_PATH}?pair=${code}`;
/** A room's own TV code as a square, for a laptop or tablet: the address that opens the room, as it always was. */
export const roomTvLink = (code: string): string => `${APP_URL.replace(/\/$/, "")}${TV_PATH}?code=${code}`;

/** The TV code in a scanned square or a typed line, or null: our own address and nothing else's. */
export function scannedTvCode(text: string): string | null {
  const trimmed = text.trim();
  const host = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase();
  const match = /^(?:https?:\/\/)?([^/?#]+)\/tv\/?\?pair=([A-Za-z0-9]{6})$/.exec(trimmed);
  return match && match[1]!.toLowerCase() === host ? normaliseTvCode(match[2]) : null;
}

/** The same words on the TV and the phones when a TV loses its room: a Party round waits for it, a Classic one never needed it. */
export function lostWords(kind: RoomKind | null, onTv: boolean, round: number, waits = PARTY_WAITS_FOR_TV): { title: string; safe: string; next: string } {
  const party = kind === "party" || (kind === "mixed" && onTv);
  const safe = "The TV lost the room. Every score is safe.";
  if (party && waits) return { title: "Party paused", safe, next: `Round ${round} carries on when the TV is back.` };
  return { title: `${kind === "party" ? "Party" : kind === "mixed" ? "Mixed" : "Classic"} continues`, safe, next: "Keep playing on your phone." };
}

/** "Sam’s room". */
export const roomOf = (host: string): string => `${host}’s room`;
