/**
 * Who a room's chat reaches, and so what a player may send (security fixes, 26 Dec 2026; audit finding 1,
 * docs/moderation.md "Chat rules"). Worked out from the room as it stands, on every message:
 *  - every other seated player is this account's friend, with no block between them: they type ("friends");
 *  - a rated or tournament match whose players are all adults with accounts: they type ("adults");
 *  - anything else (a public room, a link, a code, a guest, an account nobody added): quick phrases.
 * A read that fails throws: nothing typed is sent when the room's company isn't known. The database's reading rule
 * (public.can_read_room_message) delivers by the audience stored here.
 */
import { accountAgeFlags } from "@/lib/account/account.server";
import { readRoomCompany } from "@/lib/data/chat.server";
import type { Db } from "@/lib/data/db.server";
import { readMatchByRoom } from "@/lib/data/rated.server";
import { asQuickPhrase, QUICK_PHRASES_ONLY_MESSAGE } from "@/lib/rated/ratedChat.server";
import { chatPolicy, type ChatContext, type ChatMode } from "@/lib/safety/chatPolicy";

import { dbError, isMissingRelation } from "./dbError";

/** The refusal of a typed message in an ordinary room. */
export const ROOM_PHRASES_ONLY_MESSAGE = "You can type once everyone here is your friend. For now, pick a quick phrase.";
export const TOURNAMENT_QUICK_PHRASES_MESSAGE = "In tournaments, pick one of the quick phrases.";

export type MessageAudience = "phrase" | "friends" | "adults";

/** The kind of room: a rated match's, a tournament's, or an ordinary one. */
async function contextOf(client: Db, roomId: string): Promise<ChatContext> {
  const { data: match, error } = await readMatchByRoom(client, roomId);
  // A database without the rated tables has no rated rooms; any other failure is not "an ordinary room".
  if (error && !isMissingRelation(error)) throw dbError(error, "chat room");
  if (match) return "rated";
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  return (await isTournamentRoom(client, roomId)) ? "tournament" : "room";
}

/** What this player may send in the room now, and who a typed message is for. */
export async function roomChatAudience(client: Db, roomId: string, userId: string, nowMs: number): Promise<{ context: ChatContext; mode: ChatMode; audience: MessageAudience }> {
  const [context, me, company] = await Promise.all([contextOf(client, roomId), accountAgeFlags(client, userId, nowMs), readRoomCompany(client, roomId, userId)]);
  if (company.error) throw dbError(company.error, "chat company");
  const others = company.data ?? [];
  const player = { isGuest: !me.account, isUnder18: me.isUnder18 };
  // Nobody else yet: a host waiting in their own room types (only friends will ever read it); a match against a recorded
  // opponent is still a match between strangers.
  const friends = others.every((o) => o.friend) && (others.length > 0 || context === "room");
  // Only a match between strangers asks everyone's age, and only of an adult: nobody else could type on it.
  const ages = friends || context === "room" || player.isGuest || player.isUnder18 !== false ? null : await Promise.all(others.map((o) => accountAgeFlags(client, o.userId, nowMs)));
  const adults = ages !== null && ages.every((a) => a.account && a.isUnder18 === false);
  const mode = chatPolicy(context, player, { friends, adults });
  return { context, mode, audience: mode !== "type" ? "phrase" : friends ? "friends" : "adults" };
}

/** The message this player may send now and who it is for, or the refusal. A quick phrase is always one, so it needs no look at the room. */
export async function roomChatText(client: Db, roomId: string, userId: string, text: string, nowMs: number): Promise<{ ok: true; text: string; audience: MessageAudience } | { ok: false; message: string }> {
  const phrase = asQuickPhrase(text);
  if (phrase) return { ok: true, text: phrase, audience: "phrase" };
  const { context, mode, audience } = await roomChatAudience(client, roomId, userId, nowMs);
  if (mode === "type") return { ok: true, text, audience };
  return { ok: false, message: context === "rated" ? QUICK_PHRASES_ONLY_MESSAGE : context === "tournament" ? TOURNAMENT_QUICK_PHRASES_MESSAGE : ROOM_PHRASES_ONLY_MESSAGE };
}
