/**
 * The equipped cosmetics others see (wave 2 E2): read through src/lib/data/plus.server.ts (public.cosmetics_public),
 * which only ever answers what an account itself equipped (A1's loadout: an item must be owned to be equipped). Guests
 * and unknown ids have none. Presentation only: never read by scoring, grading, replay, matchmaking or timing code.
 */
import type { Db } from "@/lib/data/db.server";
import { readPublicCosmetics } from "@/lib/data/plus.server";

import type { PublicCosmetics } from "./types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function publicCosmeticsFor(client: Db, userIds: readonly unknown[]): Promise<PublicCosmetics[]> {
  const ids = [...new Set(userIds.filter((id): id is string => typeof id === "string" && UUID_RE.test(id)))].slice(0, 100);
  if (!ids.length) return [];
  const { data, error } = await readPublicCosmetics(client, ids);
  if (error) throw new Error(`cosmetics: ${error.message}`);
  return data.map((r) => ({
    userId: r.user_id,
    avatar: { id: r.avatar_id, colour: r.colour ?? 0, gem: r.gem },
    finish: r.finish,
    accessory: r.accessory,
    special: r.special,
    celebration: r.celebration,
    entrance: r.entrance,
    reactions: r.reactions,
    plusMark: r.plus_mark,
  }));
}

/** What an avatar wears besides its colour and gem (wave 2 E2), as a card's avatar carries it: only what is equipped. */
export interface AvatarItems {
  finish?: string;
  accessory?: string;
  special?: string;
}

/**
 * Each player's equipped avatar finish, accessory and special edition, for a list of cards (100 ids a read, in
 * parallel). Only players wearing one are in the answer, and a read that fails leaves the avatars plain, never the list
 * without its cards.
 */
export async function avatarItemsFor(client: Db, playerIds: readonly string[]): Promise<Map<string, AvatarItems>> {
  const ids = [...new Set(playerIds)];
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
  const rows = (await Promise.all(chunks.map((chunk) => publicCosmeticsFor(client, chunk).catch(() => [])))).flat();
  const out = new Map<string, AvatarItems>();
  for (const r of rows) {
    if (!r.finish && !r.accessory && !r.special) continue;
    out.set(r.userId, { ...(r.finish ? { finish: r.finish } : {}), ...(r.accessory ? { accessory: r.accessory } : {}), ...(r.special ? { special: r.special } : {}) });
  }
  return out;
}

/** Whether an emote's pack is one the caller has equipped in a reaction slot (the server's check before a send). */
export async function canSendPack(client: Db, userId: string, pack: string): Promise<boolean> {
  const [mine] = await publicCosmeticsFor(client, [userId]);
  return !!mine && mine.reactions.includes(pack);
}
