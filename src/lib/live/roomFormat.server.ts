/**
 * What kind of room this is, for the stakes line's one rule (stage 3 PR 3; stakes.ts `ROOM_FORMATS`): a rated match (its
 * W3b format), a tournament match (Arena duel, Category Cup or Championship) or an ordinary room. Read-only, for a player
 * seated in the room; nothing here is read by a deal, a grader, a ranking or a timer.
 */
import type { Db } from "@/lib/data/db.server";
import { readPlayer } from "@/lib/data/players.server";
import { readMatchByRoom as readRatedMatchByRoom } from "@/lib/data/rated.server";
import { readArenaDuelByRoom } from "@/lib/data/tournaments.server";
import { readMatchByRoom as readEventMatchByRoom } from "@/lib/data/tournamentEvents.server";

import type { RoomKind } from "./stakes";

/** "room" for an ordinary room (the phone adds its scoring mode), a stakes.ts format otherwise, null when not seated. */
const RATED: Record<string, RoomKind> = { bo3: "rated_bo3", bo5: "rated_bo5", bo7: "rated_bo7", ffa4: "rated_ffa4", ffa8: "rated_ffa8" };

export async function roomKindFor(client: Db, roomId: string, userId: string): Promise<RoomKind | null> {
  const { data: seat } = await readPlayer(client, roomId, userId);
  if (!seat) return null;
  // A table missing on an older database reads as "not this kind" (the tournament and rated tables came later).
  const safe = async <T>(read: () => Promise<{ data: T | null }>): Promise<T | null> => {
    try {
      return (await read()).data;
    } catch {
      return null;
    }
  };
  const rated = await safe(() => readRatedMatchByRoom(client, roomId));
  if (rated) return RATED[rated.format] ?? "rated_bo3";
  if (await safe(() => readArenaDuelByRoom(client, roomId))) return "arena";
  const event = await safe(() => readEventMatchByRoom(client, roomId));
  if (event) return event.stage === "knockout" ? "championship" : "category_cup";
  return "room";
}
