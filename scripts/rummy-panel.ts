/**
 * Rummy Rush's no-peek panel (Dec 2026, rummyRev 2): sixteen styles of careful play that see only what a player sees (the
 * hand, the discard pile's top and every card already shown), never the stock. A deal's turn par and its proof both come
 * from them, so 200 never asks for a hidden card (docs/gameplay/platform-rules.md, "For hidden information use only
 * clues available at the time"). Deterministic: integer weights, stable order, no Math.random. Scripts only.
 */
import { rankOf, suitOf } from "../src/lib/arcade/cards/cards";
import {
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_OUT,
  RUMMY_RUNNING,
  rummyApplyDiscard,
  rummyApplyDraw,
  rummyArrange,
  rummyCanDiscard,
  type RummyState,
} from "../src/lib/arcade/cards/rummy";

/** One style: what a pair, two neighbours in a suit and a one-gap in a suit are worth, whether it counts the cards still
 * unseen that would help, and how much better the hand must look before it takes the discard for less than a meld. */
export interface RummyStyle {
  pair: number;
  next: number;
  gap: number;
  outs: boolean;
  take: number;
}

export const RUMMY_PANEL: readonly RummyStyle[] = [30, 45].flatMap((pair) =>
  [30, 45].flatMap((next) => [false, true].flatMap((outs) => [20, 60].map((take) => ({ pair, next, gap: 20, outs, take })))),
);

function handValue(hand: readonly number[], style: RummyStyle, seen: ReadonlySet<number>): number {
  const a = rummyArrange(hand);
  let v = a.melded * 100 - a.leftoverPoints;
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const x = hand[i]!;
      const y = hand[j]!;
      // Two cards already in melds are counted by the melds; a near-meld needs a loose card.
      if (!a.leftover.includes(x) && !a.leftover.includes(y)) continue;
      if (rankOf(x) === rankOf(y)) {
        if (style.outs) {
          for (let s = 0; s < 4; s++) {
            const c = s * 13 + rankOf(x) - 1;
            if (c !== x && c !== y && !seen.has(c)) v += style.pair >> 1;
          }
        } else v += style.pair;
      } else if (suitOf(x) === suitOf(y)) {
        const d = Math.abs(rankOf(x) - rankOf(y));
        if (d > 2) continue;
        if (!style.outs) v += d === 1 ? style.next : style.gap;
        else {
          const lo = Math.min(rankOf(x), rankOf(y));
          const wants = d === 1 ? [lo - 1, lo + 2] : [lo + 1];
          for (const r of wants) if (r >= 1 && r <= 13 && !seen.has(suitOf(x) * 13 + r - 1)) v += d === 1 ? style.next >> 1 : style.gap;
        }
      }
    }
  }
  return v;
}

/** The best seven of eight for a style: the card it throws and the value it keeps. */
function bestThrow(state: RummyState, style: RummyStyle, seen: ReadonlySet<number>): { card: number; value: number } {
  let card = -1;
  let value = Number.NEGATIVE_INFINITY;
  for (const c of state.hand) {
    if (!rummyCanDiscard(state, c)) continue;
    const v = handValue(state.hand.filter((x) => x !== c), style, seen);
    if (v > value) {
      value = v;
      card = c;
    }
  }
  return { card, value };
}

export type RummyLine = [from: number, discard: number][];

/** A style's whole run from `start` (a fresh deal): its turns, or null when it is not out within `maxTurns`. */
export function rummyPanelLine(start: RummyState, style: RummyStyle, maxTurns: number): RummyLine | null {
  let s = start;
  const seen = new Set<number>([...s.hand, ...s.pile]);
  const line: RummyLine = [];
  while (s.ended === RUMMY_RUNNING && s.turns < maxTurns && s.stockPos < s.stock.length) {
    let from = RUMMY_FROM_STOCK;
    const taken = rummyApplyDraw(s, RUMMY_FROM_DISCARD);
    if (taken) {
      const keep = bestThrow(taken, style, seen);
      const lifts = rummyArrange(taken.hand.filter((c) => c !== keep.card)).melded > rummyArrange(s.hand).melded;
      if (lifts || keep.value >= handValue(s.hand, style, seen) + style.take) from = RUMMY_FROM_DISCARD;
    }
    s = from === RUMMY_FROM_DISCARD ? taken! : rummyApplyDraw(s, RUMMY_FROM_STOCK)!;
    seen.add(s.drawn);
    const { card } = bestThrow(s, style, seen);
    s = rummyApplyDiscard(s, card)!;
    line.push([from, card]);
  }
  return s.ended === RUMMY_OUT ? line : null;
}

/** Cards of the opening hand wanted by both a set and a run (each must be promised to one of them). */
export function rummyCompeting(hand: readonly number[]): number {
  return hand.filter((x) => {
    const set = hand.some((y) => y !== x && rankOf(y) === rankOf(x));
    const run = hand.some((y) => y !== x && suitOf(y) === suitOf(x) && Math.abs(rankOf(y) - rankOf(x)) <= 2);
    return set && run;
  }).length;
}
