/**
 * Whether a room is a rated match's. On its own so the rooms' scoring (roomScoring.server.ts) can ask without loading the
 * matchmaking, its rewards and what those read (plus-check: scoring code never reaches the cosmetics or Plus).
 */
import type { Db } from "@/lib/data/db.server";
import { readMatchByRoom, type RatedMatchRow } from "@/lib/data/rated.server";
import { isMissingRelation, orThrow } from "@/lib/duel/dbError";

/** A room's rated match, or null when it has none (a database without the rated tables has none). A failed read throws. */
export async function matchOfRoom(client: Db, roomId: string): Promise<RatedMatchRow | null> {
  const answer = await readMatchByRoom(client, roomId);
  if (isMissingRelation(answer.error)) return null;
  return orThrow(answer, "rated match by room") ?? null;
}

/** A rated room (Play again and settings are refused there). */
export async function isRatedRoom(client: Db, roomId: string): Promise<boolean> {
  return (await matchOfRoom(client, roomId)) !== null;
}
