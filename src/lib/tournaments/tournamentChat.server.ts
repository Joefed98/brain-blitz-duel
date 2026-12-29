/**
 * Chat in tournament rooms (wave 4, W4b): strangers meet in an Arena duel, so wave 1's rules apply
 * (src/lib/safety/chatPolicy.ts, context "tournament"): guests and under-18s send quick phrases only, adults with an
 * account type when everyone there is one. The room's own audience decides, as in every room
 * (src/lib/duel/chatAudience.server.ts).
 */
import type { Db } from "@/lib/data/db.server";
import { roomChatText } from "@/lib/duel/chatAudience.server";
import type { RatedChatAnswer } from "@/lib/rated/ratedChat.server";

/** Null for any room that isn't a tournament's; for one, the message the sender may send (or the refusal). */
export async function tournamentChatText(client: Db, roomId: string, userId: string, text: string, nowMs: number): Promise<RatedChatAnswer | null> {
  const { isTournamentRoom } = await import("./tournaments.server");
  if (!(await isTournamentRoom(client, roomId))) return null;
  const answer = await roomChatText(client, roomId, userId, text, nowMs);
  return answer.ok ? { ok: true, text: answer.text } : { ok: false, message: answer.message };
}
