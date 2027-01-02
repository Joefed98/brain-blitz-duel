/**
 * Which games a Party or Mixed room plays (2 Jan 2027, docs/rooms-tv-jan2.md), from the room's seed like every other deal (roomDeal.ts) on a
 * stream of its own, so one seed always deals the same room. Every other room goes to `dealRoomRounds` untouched.
 *
 *  Party: every round a party game. None comes round again until all have been played, and never twice running while there is another.
 *  Mixed: phones first, then the TV, turn and turn about, so an even room ends on the TV. The phone rounds are the room's own
 *  categories as Classic deals them, without a Joulz final: the last phone round isn't the room's last.
 */
import { dealRoomRounds } from "@/lib/duel/roomDeal";
import type { RoomSettings } from "@/lib/duel/roomSettings";
import { seededRng, type RecentRounds } from "@/lib/duel/selection";
import type { PuzzleType } from "@/lib/duel/types";

import { partyGames } from "./games";
import { mixedSplit } from "./kind";

const PARTY_SALT = 0x7a31_c95d;

/** Whether round `index` (from 0) of a Mixed room is on the TV. */
export const mixedOnTv = (index: number): boolean => index % 2 === 1;

/** `rounds` party games: seeded bags of all of them, one after another. */
export function dealPartyRounds(games: readonly PuzzleType[], rounds: number, seed: number): PuzzleType[] {
  const rng = seededRng((seed ^ PARTY_SALT) >>> 0);
  const out: PuzzleType[] = [];
  while (games.length > 0 && out.length < rounds) {
    const bag = [...games];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    // The next bag never opens on the game that closed the last one.
    if (bag.length > 1 && bag[0] === out[out.length - 1]) bag.push(bag.shift()!);
    out.push(...bag);
  }
  return out.slice(0, rounds);
}

/** The room's rounds by its kind. With no party game built every kind deals its categories, so a room can always start. */
export function dealRoomByKind(settings: RoomSettings, options: { seed: number; recent?: RecentRounds }): PuzzleType[] {
  const games = partyGames();
  if (!settings.party || games.length === 0) return dealRoomRounds(settings, options).types;
  if (!settings.party.mixed) return dealPartyRounds(games, settings.rounds, options.seed);
  const { phones, tv } = mixedSplit(settings.rounds);
  const onPhones = dealRoomRounds({ ...settings, rounds: Math.max(phones, 3), joulz: false }, options).types.slice(0, phones);
  const onTv = dealPartyRounds(games, tv, options.seed);
  return Array.from({ length: settings.rounds }, (_, i) => (mixedOnTv(i) ? onTv[(i - 1) / 2]! : onPhones[i / 2]!));
}
