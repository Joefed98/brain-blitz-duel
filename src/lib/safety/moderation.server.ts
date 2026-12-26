/**
 * The server's moderation rules (safety, 10 Nov 2026; docs/moderation.md): whether a player may use rooms and chat.
 * Banned players can't make or join rooms or chat; muted players can't chat. Solo play (Practice, offline) never asks.
 *
 * A record that can't be read refuses (security fixes, 26 Dec 2026): roomRefusal and chatRefusal throw the retryable
 * database error, so nobody makes or joins a room or chats on the strength of an unread ban. A game already being
 * played, and Practice, never ask. A database without the moderation migration has no bans to read and answers as before.
 * What only shows a player their own state (playerSafety) still reads as "nothing on record".
 */

import type { Db } from "@/lib/data/db.server";
import {
  CLEAR_STATUS,
  noteBannedNetwork,
  readModerationStatus,
  readNetworkBanned,
  type ModerationStatus,
} from "@/lib/data/moderation.server";

import { dbError } from "@/lib/duel/dbError";

import { BANNED_MESSAGE, CHAT_MUTED_MESSAGE, NETWORK_BANNED_MESSAGE } from "./reports";

/**
 * `caller: true` when the player is the one making this request (L6, Dec 2026): a banned caller's network key is
 * noted beside their ban, and a guest calling from a noted network is refused (20261211120200_ban_networks.sql). Never
 * for a check about someone else (a tournament pairing, a re-queued opponent), whose network this request isn't.
 */
export interface RefusalOptions {
  caller?: boolean;
}

/** The caller's network key (the new-guest limit's hashed key), or null without an address. */
async function callerNetworkKey(): Promise<string | null> {
  const { addressKey, callerAddress } = await import("@/lib/duel/rateLimit.server");
  const address = await callerAddress();
  return address ? addressKey(address) : null;
}

/**
 * The network step for the caller: a banned caller's key noted (answers false: their own ban already refuses them),
 * else whether this guest's network was noted for someone's ban. Fails open, as every moderation read does.
 */
export async function callerNetworkStep(client: Db, userId: string, banned: boolean): Promise<boolean> {
  try {
    const key = await callerNetworkKey();
    if (!key) return false;
    if (banned) {
      const noted = await noteBannedNetwork(client, userId, key);
      if (noted.error) console.warn(`[moderation] note network: ${noted.error.message}`);
      return false;
    }
    const { data, error } = await readNetworkBanned(client, userId, key);
    if (error) console.warn(`[moderation] network: ${error.message} (allowed)`);
    return data === true;
  } catch (err) {
    console.warn(`[moderation] network: ${err instanceof Error ? err.message : String(err)} (allowed)`);
    return false;
  }
}

/** A player's moderation state, or nothing on record when it can't be read. */
export async function playerSafety(client: Db, userId: string): Promise<ModerationStatus> {
  try {
    const { data, error } = await readModerationStatus(client, userId);
    if (error || !data) {
      if (error) console.warn(`[moderation] status: ${error.message} (allowed)`);
      return CLEAR_STATUS;
    }
    return data;
  } catch (err) {
    console.warn(`[moderation] status: ${err instanceof Error ? err.message : String(err)} (allowed)`);
    return CLEAR_STATUS;
  }
}

/** The caller's record for a refusal: a failed read is thrown, never "nothing on record". */
async function knownSafety(client: Db, userId: string): Promise<ModerationStatus> {
  const { data, error } = await readModerationStatus(client, userId);
  if (error || !data) throw dbError(error ?? { message: "no answer" }, "moderation status");
  return data;
}

/** callerNetworkStep for a refusal: whether this guest's network was noted for a ban, a failed read thrown. */
async function bannedNetwork(client: Db, userId: string, banned: boolean): Promise<boolean> {
  if (banned) return callerNetworkStep(client, userId, true);
  const key = await callerNetworkKey();
  if (!key) return false;
  const { data, error } = await readNetworkBanned(client, userId, key);
  if (error) throw dbError(error, "moderation network");
  return data === true;
}

/** Why a player can't make or join a room (or play rated, or make or play a challenge), or null. */
export async function roomRefusal(client: Db, userId: string, options: RefusalOptions = {}): Promise<string | null> {
  const status = await knownSafety(client, userId);
  if (options.caller && (await bannedNetwork(client, userId, status.banned))) return NETWORK_BANNED_MESSAGE;
  return status.banned ? BANNED_MESSAGE : null;
}

/** Why a player can't send a chat message or a reaction, or null. */
export async function chatRefusal(client: Db, userId: string, options: RefusalOptions = {}): Promise<string | null> {
  const status = await knownSafety(client, userId);
  if (options.caller && (await bannedNetwork(client, userId, status.banned))) return NETWORK_BANNED_MESSAGE;
  if (status.banned) return BANNED_MESSAGE;
  if (status.mutedUntil) return CHAT_MUTED_MESSAGE;
  return null;
}
