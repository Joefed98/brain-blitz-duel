/** First-play policy. Its entire input is the discard and visible slots.
 * null is a back, -1 a removed card. No seed, hidden identity, or stock order.
 */
import { tpCoveredBy, tpNext, TP_STOCK_PILE } from "../../src/lib/arcade/cards/tripeaks";

export function visibleTap(top: number, slots: readonly (number | null)[]): number {
  const faces = slots.flatMap((card, i) => (card !== null && card >= 0 ? [{ card, i }] : []));
  // Look up to four taps ahead on already exposed cards. Stop at unknown faces.
  function chain(discard: number, used: number, depth: number): number {
    if (!depth) return 0;
    let best = 0;
    for (const { card, i } of faces) {
      if (!(used & (1 << i)) && tpNext(card, discard)) {
        best = Math.max(best, 1 + chain(card, used | (1 << i), depth - 1));
        if (best === depth) break;
      }
    }
    return best;
  }
  let tap = TP_STOCK_PILE,
    best = -1;
  for (const { card, i } of faces) {
    if (!tpNext(card, top)) continue;
    // Break equal chains by number of newly exposed backs, then leftmost slot in row order.
    const opens = slots.filter(
      (slot, j) => slot === null && tpCoveredBy(j).every((k) => k === i || slots[k] === -1),
    ).length;
    const value = 3 * chain(card, 1 << i, 3) + opens;
    if (value > best) {
      best = value;
      tap = i;
    }
  }
  return tap;
}
