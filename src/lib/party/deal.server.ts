/**
 * A Party or Mixed room's party rounds (docs/live/party-games.md). Asked once, as the host starts the room, beside the other live
 * rounds (live/match/deal.server.ts) and on the same terms: the host is on the door's list, and every phone has just said it can
 * play the game. And a television is showing the room, for the field is nowhere else. **Any doubt leaves the ordinary round that
 * was already drawn there.**
 */
import { readLivePhones } from "@/lib/data/live.server";
import type { Db } from "@/lib/data/db.server";
import { stampPlaceSeats } from "@/lib/duel/placeRule";
import type { PuzzleData } from "@/lib/duel/types";
import { crowdGameFor, CROWD_SUPPORTED } from "@/lib/live/crowd/games";
import { dealtCrowd } from "@/lib/live/crowd/round";
import type { PartySettings } from "@/lib/live/lastRound";
import { LIVE_WORD_MS, liveDealing, type LiveDealing } from "@/lib/live/match/dealing";
import { doorLetsHostIn } from "@/lib/live/match/door.server";
import { mayDealLive } from "@/lib/live/match/gate";
import { LIVE_RULES } from "@/lib/live/match/rules";
import { PARTY_GAMES, PARTY_TYPES, partyKey, type PartyType } from "./catalogue";
import { mix, partyOrder, partyPuzzle, partyRoundsOf } from "./rounds";

/** The party games this room can be dealt now. */
export function partyGamesFor(phones: readonly (readonly string[] | null)[], { crowd, stages }: LiveDealing): PartyType[] {
  const heard = phones.filter((word) => word !== null);
  // Each phone names only what the live server told it, so their word is the server's too.
  const support = heard.length ? { on: heard.some((word) => word.length > 0), games: heard.flat() } : null;
  return PARTY_TYPES.filter((type) => CROWD_SUPPORTED.includes(partyKey(type)) && mayDealLive({ game: partyKey(type), switches: [crowd], support, phones, seats: PARTY_GAMES[type].seats, stages }).ok);
}

/** The rounds with the party ones in their places: pure, the same for the same room seed. */
export function withPartyRounds(puzzles: readonly PuzzleData[], party: PartySettings, seed: number, games: readonly PartyType[], players: number): PuzzleData[] {
  const at = partyRoundsOf(party, puzzles.length);
  const order = partyOrder(seed, games, at.length);
  return puzzles.map((puzzle, i) => {
    const type = order[at.indexOf(i)];
    if (!type) return puzzle;
    const { id, rev } = PARTY_GAMES[type].live;
    return stampPlaceSeats(dealtCrowd(partyPuzzle(type, mix(seed, 29, i)), crowdGameFor(id, rev)!, LIVE_RULES), players);
  });
}

export interface PartyDealAsk {
  roomId: string;
  host: string | null;
  slots: readonly number[];
  party: PartySettings | undefined;
  /** The room's own, which the ordinary rounds were drawn from. */
  seed: number;
  now: number;
}
/** The room's rounds as they are to be stored. Never throws: what can't be read leaves them as they are. */
export async function dealPartyRounds(client: Db, puzzles: PuzzleData[], { roomId, host, slots, party, seed, now }: PartyDealAsk): Promise<PuzzleData[]> {
  const dealing = liveDealing();
  if (!party || !dealing?.crowd || !PARTY_TYPES.some((type) => dealing.stages.includes(partyKey(type)))) return puzzles;
  try {
    if (dealing.door && !(await doorLetsHostIn(client, host))) return puzzles;
    const { isMatchRoom, tvShowing } = await import("@/lib/tv/tv.server");
    if ((await isMatchRoom(client, roomId)) || !(await tvShowing(client, roomId, now))) return puzzles;
    const { data, error } = await readLivePhones(client, roomId);
    if (error || !data) return puzzles;
    const phones = slots.map((slot) => data.find((row) => row.player_slot === slot && now - Date.parse(row.seen_at) < LIVE_WORD_MS)?.games ?? null);
    const games = partyGamesFor(phones, dealing);
    return games.length ? withPartyRounds(puzzles, party, seed, games, slots.length) : puzzles;
  } catch (error) {
    console.warn(`[party] dealt as ordinary rounds (room ${roomId}): ${error instanceof Error ? error.message : "unknown"}`);
    return puzzles;
  }
}
