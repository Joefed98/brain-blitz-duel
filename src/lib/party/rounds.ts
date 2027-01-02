/**
 * A TV party game as a round of a room (docs/live/party-games.md). Its puzzle is only a seed: the game's own rules lay the field
 * out from it, for however many came. Pure.
 */
import type { PuzzleData } from "@/lib/duel/types";
import type { PartySettings } from "@/lib/live/lastRound";
import { isPartyType, PARTY_GAMES, type PartyType } from "./catalogue";

export const PARTY_REV = 1;
export interface PartyPuzzle {
  type: PartyType;
  partyRev: number;
  seed: number;
  /** The game's own length; the round's clock also holds the gathering (live/crowd/round.ts). */
  timeLimitMs: number;
}
export function partyPuzzleOf(puzzle: unknown): PartyPuzzle | null {
  const p = puzzle as Partial<PartyPuzzle> | null | undefined;
  return p && isPartyType(p.type) && p.partyRev === PARTY_REV && Number.isInteger(p.seed) ? (p as PartyPuzzle) : null;
}

/** Well mixed whole numbers from whole numbers, 0 up to 2^31. */
export function mix(...parts: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x01000193);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h ^= h >>> 13;
  }
  return (h ^ (h >>> 16)) >>> 1;
}

/**
 * Which rounds of a room are party rounds, from 0: every one of a Party room's; a Mixed room's every second, so it goes phone,
 * TV, phone, TV. A last round the host keeps dark can't be one: nobody could see the field.
 */
export function partyRoundsOf(party: (PartySettings & { mixed?: boolean }) | null | undefined, count: number): number[] {
  if (!party) return [];
  const all = Array.from({ length: count }, (_, i) => i).filter((i) => !party.mixed || i % 2 === 1);
  return party.showLastRound ? all : all.filter((i) => i !== count - 1);
}

/** The games for those rounds, from the room's seed: none comes again until every one has been. */
export function partyOrder(seed: number, games: readonly PartyType[], count: number): PartyType[] {
  const out: PartyType[] = [];
  for (let lap = 0; games.length && out.length < count; lap++) {
    const deck = [...games];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = mix(seed, 71, lap, i) % (i + 1);
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    if (deck.length > 1 && deck[0] === out.at(-1)) deck.push(deck.shift()!);
    out.push(...deck);
  }
  return out.slice(0, count);
}

export const partyPuzzle = (type: PartyType, seed: number): PuzzleData =>
  ({ type, partyRev: PARTY_REV, seed, timeLimitMs: PARTY_GAMES[type].seconds * 1000 }) satisfies PartyPuzzle as unknown as PuzzleData;
