/**
 * A Summit player who plans as a strong person does (scripts only). Every peak card and the next stock cards on show can be
 * read, so they look for the run that takes the most cards, with the one parked card among the moves, as far as the last stock
 * card on show, and weigh what is left: cards open to play, and how many ranks those would answer. The rest of the stock is not looked at.
 */
import { TP_CARDS, TP_INPUT_TAP, TP_STOCK_PILE, tpFree, type TpState } from "../../src/lib/arcade/cards/tripeaks";
import { SUMMIT9_RUN_MAX, summitApply, summitCanPark, summitParkPlays, TP_INPUT_PARK, TP_PARK_PILE } from "../../src/lib/arcade/cards/tripeaks";

export interface Planner {
  /** Positions kept at each step of the look ahead. */
  width: number;
  /** Stock cards past the discard the player can read. */
  seen: number;
  /** What a run of ten is worth chasing (0: takes the cards as they come); on tripeaksRev 9, what half of the long runs' points are. */
  run: number;
}
interface Node { s: TpState; first: { k: number; a: number } | null; draws: number; v: number }

/** Ranks one away from any open card: how many of the 13 the next stock card could be and still play. */
function answers(s: TpState): number {
  let mask = 0;
  const add = (card: number) => {
    const r = card % 13;
    mask |= (1 << ((r + 1) % 13)) | (1 << ((r + 12) % 13));
  };
  for (let i = 0; i < TP_CARDS; i++) if (tpFree(s, i)) add(s.tab[i]!);
  if ((s.parked ?? -1) >= 0) add(s.tab[s.parked!]!);
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
}
/** Covered cards: what still has to be opened. */
function covered(s: TpState): number {
  let n = 0;
  for (let i = 0; i < TP_CARDS; i++) if (!s.cleared[i] && !tpFree(s, i)) n++;
  return n;
}
/** What the runs so far are worth, in tens: the longest to ten, or on tripeaksRev 9 what they pay and how near this one is to paying. */
const runs = (s: TpState): number => (s.climb === undefined ? Math.min(10, s.bestRun) : Math.min(SUMMIT9_RUN_MAX, s.climb) / 4 + Math.min(4, s.run) / 4);
function worth(s: TpState, draws: number, p: Planner): number {
  if (s.clearedCount === TP_CARDS) return 1000 - 12 * draws + p.run * runs(s);
  return 10 * s.clearedCount - 9 * draws + p.run * runs(s) + 1.6 * answers(s) - 2.2 * covered(s) - (s.parkUsed ? 7 : 0) - ((s.parked ?? -1) >= 0 ? 5 : 0);
}

/** The best line the player finds from here, as its first action; null when nothing can be done. */
export function summitPlan(state: TpState, p: Planner): { k: number; a: number } | null {
  let layer: Node[] = [{ s: state, first: null, draws: 0, v: -1e9 }];
  let best: Node | null = null;
  for (let depth = 0; depth < 40 && layer.length; depth++) {
    const next: Node[] = [];
    const seen = new Set<string>();
    for (const n of layer) {
      const push = (k: number, a: number, draws: number) => {
        const s = summitApply(n.s, k, a);
        if (!s) return;
        const key = `${s.cleared.join("")}${s.top % 13},${s.stockPos},${s.parked},${s.climb ?? Math.min(10, s.bestRun)},${Math.min(10, s.run)}`;
        if (seen.has(key)) return;
        seen.add(key);
        next.push({ s, first: n.first ?? { k, a }, draws, v: worth(s, draws, p) });
      };
      if (n.s.clearedCount === TP_CARDS) continue;
      for (let i = 0; i < TP_CARDS; i++) if (tpFree(n.s, i)) push(TP_INPUT_TAP, i, n.draws);
      if (summitParkPlays(n.s)) push(TP_INPUT_TAP, TP_PARK_PILE, n.draws);
      for (let i = 0; i < TP_CARDS; i++) if (summitCanPark(n.s, i)) push(TP_INPUT_PARK, i, n.draws);
      if (n.draws < p.seen) push(TP_INPUT_TAP, TP_STOCK_PILE, n.draws + 1);
    }
    next.sort((a, b) => b.v - a.v);
    layer = next.slice(0, p.width);
    if (layer[0] && (!best || layer[0].v > best.v)) best = layer[0];
  }
  if (best?.first && best.v > worth(state, 0, p)) return best.first;
  if (state.stockPos < state.stock.length) return { k: TP_INPUT_TAP, a: TP_STOCK_PILE };
  return best?.first ?? null;
}
