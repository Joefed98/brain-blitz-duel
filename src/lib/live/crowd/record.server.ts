/**
 * A room's whole match again, for the round's own result and its replay: the record its attempt was stored with. Each row holds
 * only that player's run. The live server gives every phone the record as the match ends, so this is for one that has lost it (a
 * reload), and the same is open to read: players of the room, once the round is stored.
 */
import type { Db } from "@/lib/data/db.server";
import { readLiveRecord } from "@/lib/data/live.server";
import { readPlayer } from "@/lib/data/players.server";
import { readRoom } from "@/lib/data/rooms.server";
import { dbError, orThrow } from "@/lib/duel/dbError";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { REPLAY_MAX_ANSWER_CHARS } from "@/lib/replay/access";
import type { DuelRow } from "@/lib/duel/types";

/** Null where there is none, or it is too long for a phone to be sent. The caller has settled who may have it. */
export async function crowdRecordOf(client: Db, room: DuelRow, round: number): Promise<string | null> {
  const record = orThrow(await readLiveRecord(client, { duel_id: room.id, game_index: gameIndexOf(room), round_number: round }), "live record") ?? null;
  return record && record.length <= REPLAY_MAX_ANSWER_CHARS ? record : null;
}

export async function crowdRecordFor(client: Db, userId: string, roomId: string, round: number): Promise<string | null> {
  const { data: me, error } = await readPlayer(client, roomId, userId);
  if (error) throw dbError(error, "live record player");
  if (!me) return null;
  const room = orThrow(await readRoom(client, roomId), "live record room") as DuelRow | null;
  // A game that goes on without a player who left is not theirs to watch (replay.server.ts).
  if (!room || (me.status === "left" && room.status !== "finished")) return null;
  return crowdRecordOf(client, room, round);
}
