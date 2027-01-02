/**
 * Which rooms have the TV game show (docs/live/tv-show.md): those whose host is on the database's short list, while its door
 * is open. It is the live rounds' own door (live/match/door.server.ts), so it is closed in the same place, with no deploy.
 * Shut, missing or unreadable: no show. With the switch off nothing here reads anything.
 */
import { SHOW_CHANNEL_ENABLED } from "@/config/liveRoomConfig";
import { TV_SHOW_ENABLED } from "@/config/tvShowConfig";
import type { Db } from "@/lib/data/db.server";
import { readRoomHost } from "@/lib/data/rooms.server";
import { doorLetsHostIn } from "@/lib/live/match/door.server";

/** How long an answer serves a room's heartbeats and its TV. */
const HOLD_MS = 5_000;
const ROOMS_MAX = 2_000;
const held = new Map<string, { at: number; open: Promise<boolean> }>();

/** Whether this room's TV is the show. Never throws. `host` where the room has just been read. */
export async function roomHasShow(client: Db, roomId: string, now: number, host?: string | null): Promise<boolean> {
  if (!TV_SHOW_ENABLED) return false;
  const was = held.get(roomId);
  if (was && now >= was.at && now - was.at < HOLD_MS) return was.open;
  const open = (async () => doorLetsHostIn(client, host !== undefined ? host : ((await readRoomHost(client, roomId)).data?.host_user_id ?? null)))().catch(() => false);
  if (held.size >= ROOMS_MAX) held.clear();
  held.set(roomId, { at: now, open });
  return open;
}

/** Whether this room may use the show channel: everywhere where the channel is on for all, else only for the show. */
export async function roomOnChannel(client: Db, roomId: string, now: number): Promise<boolean> {
  return SHOW_CHANNEL_ENABLED || (await roomHasShow(client, roomId, now));
}
