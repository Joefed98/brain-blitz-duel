/**
 * Common Ground `commonGroundRev 2`'s deal: rev 1's own deck and sequence for the room, then on Expert the cards put in
 * an order that brings look-alike pictures face to face. Every two cards of the deck share exactly one picture, so any
 * order keeps the rule. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
import { COMMON_GROUND_SEQUENCE, commonSymbol, type CommonGroundPuzzleData } from "../commonGround";
import { COMMON_GROUND_LOOKALIKES } from "../commonGroundLookalikes.data";
import { COMMON_GROUND_PLAY_LEVELS, COMMON_GROUND_REV_PLAY } from "./commonGround";

const ALIKE = new Set(COMMON_GROUND_LOOKALIKES.flatMap(([a, b]) => [`${a},${b}`, `${b},${a}`]));

/** Look-alike pictures facing each other across two cards (the shared picture aside). */
export function facingLookalikes(a: readonly number[], b: readonly number[]): number {
  const shared = commonSymbol(a, b);
  let n = 0;
  for (const x of a) for (const y of b) if (x !== shared && y !== shared && ALIKE.has(`${x},${y}`)) n++;
  return n;
}

/** Each next card is the first left in the deck's shuffled order that faces `want` look-alikes, else the one with the most. */
function facing(cards: readonly number[][], deck: number, want: number): number[][] {
  const out: number[][] = [];
  while (out.length < COMMON_GROUND_SEQUENCE) {
    const from = out.length % cards.length;
    const left = cards.slice(from, from + deck);
    // The second deck's few cards are far past any goal; they only have to be a different card from the last.
    while (left.length && out.length < COMMON_GROUND_SEQUENCE) {
      const last = out[out.length - 1];
      let pick = 0;
      if (last) {
        const n = left.map((c) => (commonSymbol(last, c) < 0 ? -1 : facingLookalikes(last, c)));
        const first = n.findIndex((k) => k >= want);
        pick = first >= 0 ? first : n.indexOf(Math.max(...n));
      }
      out.push(...left.splice(pick, 1));
    }
  }
  return out;
}

export function dealCommonGroundPlay(p: CommonGroundPuzzleData, level: Level): CommonGroundPuzzleData {
  const { goal, order, fullByS, sizes, lookalikes } = COMMON_GROUND_PLAY_LEVELS[level];
  if (p.order !== order) throw new Error(`Common Ground ${level}: dealt order ${p.order}, not ${order}`);
  return {
    ...p,
    commonGroundRev: COMMON_GROUND_REV_PLAY,
    fullAt: goal,
    ...(lookalikes ? { cards: facing(p.cards, order * order + order + 1, lookalikes) } : {}),
    play: { fullByS, sizes },
  };
}
