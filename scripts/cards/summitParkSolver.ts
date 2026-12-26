/**
 * Summit tripeaksRev 8's solver (the deal builder and the checks; scripts only): the fewest stock draws that clear a deal
 * with one park, by a depth-first search over whole positions with the draws capped, the cap raised one at a time. Every
 * position at a lower cap is searched out, so a par it gives is the true fewest; a search cut short gives null.
 * A line is actions: a peak card's index, TP_STOCK_PILE (28), TP_PARK_PILE (29), or 100 + a peak card to park.
 */
import { rankOf, shuffledDeck } from "../../src/lib/arcade/cards/cards";
import { tpCoveredBy } from "../../src/lib/arcade/cards/tripeaks";

const COV = Array.from({ length: 28 }, (_, i) => tpCoveredBy(i).reduce((m, c) => m | (1 << c), 0));
const FULL = (1 << 28) - 1;

export function summitFewestDraws(dealSeed: number, maxDraws: number, minRun: number, limit: number, from = 0): { draws: number; line: number[] } | null {
  const ranks = shuffledDeck(dealSeed).deck.map(rankOf);
  const lo = Math.min(...ranks);
  const tab = ranks.slice(0, 28).map((r) => r - lo);
  const stock = ranks.slice(28).map((r) => r - lo);
  const near = (a: number, b: number) => {
    const d = Math.abs(a - b);
    return d === 1 || d === 12;
  };
  for (let cap = from; cap <= maxDraws; cap++) {
    const dead = new Set<number>();
    const path: number[] = [];
    let seen = 0;
    // `park`: 0 not used, 1 to 13 the held card's rank + 1, 14 played back.
    const search = (gone: number, pos: number, top: number, run: number, ten: number, park: number): boolean => {
      if (gone === FULL && (park === 0 || park === 14)) return minRun === 0 || ten === 1;
      if (++seen > limit) return false;
      const key = ((((gone * 32 + pos) * 16 + top) * 12 + run) * 2 + ten) * 16 + park;
      if (dead.has(key)) return false;
      const longer = Math.min(run + 1, minRun);
      const full = ten || (minRun > 0 && longer >= minRun) ? 1 : 0;
      for (let i = 0; i < 28; i++) {
        if (gone & (1 << i) || (gone & COV[i]!) !== COV[i]! || !near(tab[i]!, top)) continue;
        path.push(i);
        if (search(gone | (1 << i), pos, tab[i]!, longer, full, park)) return true;
        path.pop();
      }
      if (park > 0 && park < 14 && near(park - 1, top)) {
        path.push(29);
        if (search(gone, pos, park - 1, longer, full, 14)) return true;
        path.pop();
      }
      if (park === 0) for (let i = 0; i < 28; i++) {
        if (gone & (1 << i) || (gone & COV[i]!) !== COV[i]!) continue;
        path.push(100 + i);
        if (search(gone | (1 << i), pos, top, run, ten, tab[i]! + 1)) return true;
        path.pop();
      }
      if (pos - 1 < cap) {
        path.push(28);
        if (search(gone, pos + 1, stock[pos]!, 0, ten, park)) return true;
        path.pop();
      }
      dead.add(key);
      return false;
    };
    if (search(0, 1, stock[0]!, 0, 0, 0)) return { draws: cap, line: path.slice() };
    if (seen > limit) return null;
  }
  return null;
}
