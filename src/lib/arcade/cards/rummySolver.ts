/**
 * Rummy Rush's witness search (Dec 2026, rummyRev 1): a beam search over draw-and-discard turns that sees the whole
 * deal (the stock in order and the discard pile), looking for the fewest turns to go out. It proves a deal can go out
 * and gives the line the checks replay through the server's replay to 200; it is not how a person plays (the kit
 * players in scripts/rummy-kits.ts see only their hand and the discard pile's top).
 *
 * Deterministic: integer scores, stable orders, no Math.random. Used by scripts/rummy-bank.ts (the bank's turn
 * figures) and the checks; never by the phone.
 */
import { rankOf, suitOf } from "./cards";
import { RUMMY_FROM_DISCARD, RUMMY_FROM_STOCK, RUMMY_HAND, rummyArrange, rummyDealCards } from "./rummy";

/** One witness turn: where the card was drawn from, and the card discarded. */
export interface RummyTurn {
  from: number;
  discard: number;
}

interface Node {
  hand: number[];
  stockPos: number;
  pile: number[];
  turns: RummyTurn[];
  value: number;
}

/** How promising a hand of seven is: cards in melds first, then near-melds (pairs, close suited cards), then low points. */
export function rummyHandValue(hand: readonly number[]): number {
  const a = rummyArrange(hand);
  let near = 0;
  const left = a.leftover;
  for (let i = 0; i < left.length; i++) {
    for (let j = i + 1; j < left.length; j++) {
      const x = left[i]!;
      const y = left[j]!;
      if (rankOf(x) === rankOf(y)) near += 3;
      else if (suitOf(x) === suitOf(y) && Math.abs(rankOf(x) - rankOf(y)) <= 2) near += Math.abs(rankOf(x) - rankOf(y)) === 1 ? 3 : 2;
    }
  }
  return a.melded * 100 + near * 10 - a.leftoverPoints;
}

/** A hand's value plus a look at the stock's next cards: does one of them complete a meld for it? (The witness sees the deal.) */
function lookValue(hand: readonly number[], stock: readonly number[], stockPos: number, ahead: number): number {
  let v = rummyHandValue(hand);
  const base = rummyArrange(hand).melded;
  let gain = 0;
  for (let k = 0; k < ahead && stockPos + k < stock.length; k++) {
    const c = stock[stockPos + k]!;
    const m = rummyArrange([...hand, c]).melded;
    if (m > base) gain = Math.max(gain, (m - base) * (ahead - k));
  }
  v += gain * 8;
  return v;
}

export interface RummySolveOptions {
  /** May a turn draw the discard pile's top? */
  discardDraw: boolean;
  /** Give up past this many turns. */
  maxTurns: number;
  /** Hands kept a turn. */
  beam?: number;
  /** Stock cards the look-ahead reads. */
  ahead?: number;
}

/** The fewest-turns line the beam finds to go out, or null. */
export function rummySolve(dealSeed: number, opts: RummySolveOptions): RummyTurn[] | null {
  const { hand, discard, stock } = rummyDealCards(dealSeed);
  const beam = opts.beam ?? 160;
  const ahead = opts.ahead ?? 6;
  let layer: Node[] = [{ hand, stockPos: 0, pile: [discard], turns: [], value: 0 }];
  for (let turn = 1; turn <= opts.maxTurns; turn++) {
    const next = new Map<string, Node>();
    for (const node of layer) {
      const sources: number[] = [];
      if (node.stockPos < stock.length) sources.push(RUMMY_FROM_STOCK);
      if (opts.discardDraw && node.pile.length > 0) sources.push(RUMMY_FROM_DISCARD);
      for (const from of sources) {
        const drawn = from === RUMMY_FROM_STOCK ? stock[node.stockPos]! : node.pile[node.pile.length - 1]!;
        const eight = [...node.hand, drawn].sort((a, b) => a - b);
        const stockPos = node.stockPos + (from === RUMMY_FROM_STOCK ? 1 : 0);
        const pileBase = from === RUMMY_FROM_DISCARD ? node.pile.slice(0, -1) : node.pile;
        for (const card of eight) {
          if (from === RUMMY_FROM_DISCARD && card === drawn) continue;
          const seven = eight.filter((c) => c !== card);
          const turns = [...node.turns, { from, discard: card }];
          if (rummyArrange(seven).melded === RUMMY_HAND) return turns;
          const pile = [...pileBase, card];
          const key = `${seven.join(",")}|${stockPos}|${pile[pile.length - 1]}`;
          if (next.has(key)) continue;
          next.set(key, { hand: seven, stockPos, pile, turns, value: lookValue(seven, stock, stockPos, ahead) });
        }
      }
    }
    // Array sort is stable, so equal values keep the order they were made in (deterministic).
    layer = [...next.values()].sort((a, b) => b.value - a.value).slice(0, beam);
    if (layer.length === 0) return null;
  }
  return null;
}
