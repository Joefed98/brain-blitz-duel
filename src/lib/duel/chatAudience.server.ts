/**
 * Who a room's chat reaches, and so what a player may send (26 Dec 2026;
 * docs/moderation.md "Chat rules"). Worked out from the room as it stands, on every message:
 *  - a private room, joined by its code or link: everyone types, for the players there at the time ("room");
 *  - a rated or tournament match, where strangers are matched: a player whose opponents are all their friends types
 *    ("friends"), adults with accounts type to each other ("adults"), and everyone else picks quick phrases.
 * A read that fails throws: nothing typed is sent when the kind of room, or a match's company, isn't known. The database's reading rule
 * (public.can_read_room_message) delivers by the audience stored here.
 */
import { accountAgeFlags } from "@/lib/account/account.server";
import { readRoomCompany } from "@/lib/data/chat.server";
import type { Db } from "@/lib/data/db.server";
import { readMatchByRoom } from "@/lib/data/rated.server";
import { asQuickPhrase, QUICK_PHRASES_ONLY_MESSAGE } from "@/lib/rated/ratedChat.server";
import { chatPolicy, type ChatContext, type ChatMode } from "@/lib/safety/chatPolicy";

import { dbError, isMissingRelation } from "./dbError";

export const TOURNAMENT_QUICK_PHRASES_MESSAGE = "In tournaments, pick one of the quick phrases.";

export type MessageAudience = "phrase" | "room" | "friends" | "adults";

/** The kind of room: a rated match's, a tournament's, or a private one (the app has no public rooms). */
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
  const context = await contextOf(client, roomId);
  if (context === "room") return { context, mode: "type", audience: "room" };
  const [me, company] = await Promise.all([accountAgeFlags(client, userId, nowMs), readRoomCompany(client, roomId, userId)]);
  if (company.error) throw dbError(company.error, "chat company");
  const others = company.data ?? [];
  const player = { isGuest: !me.account, isUnder18: me.isUnder18 };
  // A match against a recorded opponent (nobody else seated) is still a match between strangers.
  const friends = others.length > 0 && others.every((o) => o.friend);
  // Only a match between strangers asks everyone's age, and only of an adult: nobody else could type on it.
  const ages = friends || player.isGuest || player.isUnder18 !== false ? null : await Promise.all(others.map((o) => accountAgeFlags(client, o.userId, nowMs)));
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
  return { ok: false, message: context === "tournament" ? TOURNAMENT_QUICK_PHRASES_MESSAGE : QUICK_PHRASES_ONLY_MESSAGE };
}
