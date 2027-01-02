/**
 * A second Summit player, of another style (scripts only): no line worked out, a feel for what usually comes good. They try each
 * thing they could do in their head against a few made-up orders of the stock cards not on show, play each on quickly, and do what
 * ended best on average. The real order of the stock is never looked at.
 */
import { TP_CARDS, TP_INPUT_TAP, TP_STOCK_PILE, tpFree, tpNext, type TpState } from "../../src/lib/arcade/cards/tripeaks";
import { summitApply, summitCanPark, summitParkPlays, TP_INPUT_PARK, TP_PARK_PILE } from "../../src/lib/arcade/cards/tripeaks";

export type Act = { k: number; a: number };
export function summitActs(s: TpState, park: boolean): Act[] {
  const out: Act[] = [];
  for (let i = 0; i < TP_CARDS; i++) if (tpFree(s, i) && tpNext(s.tab[i]!, s.top)) out.push({ k: TP_INPUT_TAP, a: i });
  if (summitParkPlays(s)) out.push({ k: TP_INPUT_TAP, a: TP_PARK_PILE });
  if (park) for (let i = 0; i < TP_CARDS; i++) if (summitCanPark(s, i)) out.push({ k: TP_INPUT_PARK, a: i });
  if (s.stockPos < s.stock.length) out.push({ k: TP_INPUT_TAP, a: TP_STOCK_PILE });
  return out;
}
const opens = (s: TpState, n: TpState): number => {
  let k = 0;
  for (let i = 0; i < TP_CARDS; i++) if (!n.cleared[i] && !tpFree(s, i) && tpFree(n, i)) k++;
  return k;
};
/** How many plays can follow on, up to `most`. */
const follow = (s: TpState, most: number): number => {
  let best = 0;
  if (most) for (const act of summitActs(s, false)) if (act.a !== TP_STOCK_PILE && best < most) best = Math.max(best, 1 + follow(summitApply(s, act.k, act.a)!, most - 1));
  return best;
};
/** Quick hands: the play that leaves another play (`look`: how many they see follow), then the one that opens most; parks when stuck (`parks`: how often); draws last. */
export function summitQuick(s: TpState, rnd: () => number, parks: boolean | number = true, look = 1): Act | null {
  const leaves = (n: TpState) => summitActs(n, false).some((x) => x.a !== TP_STOCK_PILE);
  let best: Act | null = null;
  let v = -1;
  for (const act of summitActs(s, false)) {
    if (act.a === TP_STOCK_PILE) continue;
    const n = summitApply(s, act.k, act.a)!;
    const w = (look > 1 ? 2 * follow(n, look) : leaves(n) ? 3 : 0) + 1.5 * opens(s, n) + rnd();
    if (w > v) [v, best] = [w, act];
  }
  if (best) return best;
  if (!s.parkUsed && parks && (parks === true || rnd() < parks || s.stockPos >= s.stock.length))
    for (let i = 0; i < TP_CARDS; i++) if (summitCanPark(s, i) && leaves(summitApply(s, TP_INPUT_PARK, i)!)) return { k: TP_INPUT_PARK, a: i };
  return s.stockPos < s.stock.length ? { k: TP_INPUT_TAP, a: TP_STOCK_PILE } : null;
}

/** What the player does next: `tries` made-up stocks for each thing they could do, each ending worth `value`. */
export function summitFeel(state: TpState, tries: number, value: (end: TpState) => number, rnd: () => number, seen = 1): Act | null {
  const acts = summitActs(state, true);
  if (acts.length < 2) return acts[0] ?? null;
  // The cards not on show: all but the peaks, the discards so far and the next stock card.
  const known = new Set([...state.tab, ...state.stock.slice(0, state.stockPos + seen)]);
  const rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !known.has(c));
  const sums = acts.map(() => 0);
  for (let t = 0; t < tries; t++) {
    const pack = rest.slice();
    for (let i = pack.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [pack[i], pack[j]] = [pack[j]!, pack[i]!];
    }
    const stock = state.stock.map((c, i) => (i < state.stockPos + seen ? c : pack.pop()!));
    for (let k = 0; k < acts.length; k++) {
      let s: TpState | null = summitApply({ ...state, stock }, acts[k]!.k, acts[k]!.a);
      let last = s!;
      for (let n = 0; s && n < 60 && s.clearedCount < TP_CARDS; n++) {
        last = s;
        const act = summitQuick(s, rnd, 0.35, 3);
        s = act && summitApply(s, act.k, act.a);
      }
      sums[k]! += value(s ?? last);
    }
  }
  return acts[sums.indexOf(Math.max(...sums))]!;
}
