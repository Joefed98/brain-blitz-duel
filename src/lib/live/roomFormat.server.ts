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

/** A rated match's W3b format as a stakes.ts kind (an unknown format answers nothing: the line stays hidden). */
const RATED: Record<string, RoomKind> = { bo3: "rated_bo3", bo5: "rated_bo5", bo7: "rated_bo7", ffa4: "rated_ffa4", ffa8: "rated_ffa8" };

type DbError = { code?: string; message?: string } | null | undefined;

/** True only for the error PostgREST gives for a table that isn't there (an older database, before that wave's migration). */
export function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  return /does not exist|schema cache/.test(error.message ?? "") && /relation|table/.test(error.message ?? "");
}

type Lookup<T> = { found: T } | "none" | "failed";

/**
 * One table's answer: a row, "none" (no row, or the table genuinely missing on an older database), or "failed" (any other
 * error, or a throw). Fail closed (Joe, 30 Nov 2026): a failed read must never let a rated or tournament room read as an
 * ordinary room, so it hides the line.
 */
async function lookup<T>(read: () => Promise<{ data: T | null; error?: DbError }>): Promise<Lookup<T>> {
  try {
    const { data, error } = await read();
    if (error) return isMissingTable(error) ? "none" : "failed";
    return data ? { found: data } : "none";
  } catch {
    return "failed";
  }
}

/**
 * "room" for an ordinary room (the phone adds its scoring mode), a stakes.ts kind otherwise; null when the caller isn't
 * seated, or when any read fails (then the line is hidden).
 */
export async function roomKindFor(client: Db, roomId: string, userId: string): Promise<RoomKind | null> {
  const seat = await lookup(() => readPlayer(client, roomId, userId));
  if (seat === "none" || seat === "failed") return null;
  const rated = await lookup(() => readRatedMatchByRoom(client, roomId));
  if (rated === "failed") return null;
  if (rated !== "none") return RATED[rated.found.format] ?? null;
  const arena = await lookup(() => readArenaDuelByRoom(client, roomId));
  if (arena === "failed") return null;
  if (arena !== "none") return "arena";
  const event = await lookup(() => readEventMatchByRoom(client, roomId));
  if (event === "failed") return null;
  if (event !== "none") return event.found.stage === "knockout" ? "championship" : event.found.stage === "swiss" ? "category_cup" : null;
  return "room";
}
