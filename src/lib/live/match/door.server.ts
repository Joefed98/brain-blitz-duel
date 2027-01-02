/**
 * The door (docs/live/server-plan.md section 20): live rounds are for the rooms hosted by the accounts on a short list, while
 * it is open (Joe, 1 Jan 2027: joulz.uk itself, his own rooms only). It is one row of the database, so closing it needs no
 * deploy, and that is the one off switch. Everyone else's phones say nothing, ask the live server nothing and are dealt what
 * they always were. Shut, missing or unreadable: nobody is let in.
 */
import type { Db } from "@/lib/data/db.server";
import { readLiveDoor, readRoomsToDeal } from "@/lib/data/live.server";

/** How long an answer serves the heartbeats: one small question now and then for all of them, and one the first time a room asks. */
const HOLD_MS = 5_000;

/** Whether rounds in this host's rooms may be dealt live now. Always asked afresh. */
export async function doorLetsHostIn(client: Db, host: string | null): Promise<boolean> {
  if (!host) return false;
  const { data, error } = await readLiveDoor(client);
  return !error && !!data?.open && data.hosts.includes(host);
}

/** Whether a live round already dealt may still be joined. */
export async function doorOpen(client: Db): Promise<boolean> {
  const { data, error } = await readLiveDoor(client);
  return !error && !!data?.open;
}

let held: { at: number; rooms: Promise<ReadonlySet<string>> } | null = null;
/** Rooms answered already: one asking for the first time isn't told no from an answer older than itself. */
const met = new Set<string>();
const MET_MAX = 5_000;
async function roomsLetIn(client: Db): Promise<ReadonlySet<string>> {
  const { data: door } = await readLiveDoor(client);
  if (!door?.open || !door.hosts.length) return new Set();
  const { data } = await readRoomsToDeal(client, door.hosts);
  return new Set((data ?? []).map((room) => room.id));
}

/** Whether this room's phones should say what they can play live (the heartbeat's reply). Never throws. */
export async function roomLetIn(client: Db, roomId: string, now: number): Promise<boolean> {
  if (!held || now - held.at >= HOLD_MS || now < held.at || !met.has(roomId)) held = { at: now, rooms: roomsLetIn(client).catch(() => new Set<string>()) };
  if (met.size >= MET_MAX) met.clear();
  met.add(roomId);
  return (await held.rooms).has(roomId);
}
