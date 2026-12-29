/**
 * The scoring a room is read with, on the server (Joe, 24 Dec 2026): scoringMode.ts roomScoringMode, and a rated match's
 * room is always Total score whatever its column says. A room whose column says Total score asks nothing more. A failed
 * lookup is an error to try again, never an ordinary room (isRatedRoom).
 */
import type { Db } from "@/lib/data/db.server";

import { roomScoringMode, type ScoringMode } from "./scoringMode";

export async function scoringModeFor(client: Db, room: { id: string }): Promise<ScoringMode> {
  const mode = roomScoringMode(room);
  if (mode === "total") return mode;
  const { isRatedRoom } = await import("@/lib/rated/ratedRoom.server");
  return roomScoringMode(room, await isRatedRoom(client, room.id));
}
