/** Trio's live tables (docs/live/versus/trio.md, trio-room.md): dealt and filled up from the match's seed, the same on every device, so that there are as many trios on them as the rules want. Whole numbers only. */
import { rngBelow } from "@/lib/arcade/engine";
import { TRIO_CODES } from "@/lib/duel/trio";
import type { Level } from "@/lib/levels/levels";
import { mixSeed } from "../common/deal";

export const TRIO_TILES = 12;
/** The tile that makes a trio of two others: in each way the value that makes the three alike or all different. */
export function trioThird(a: number, b: number): number {
  let out = 0;
  for (let place = 1; place < TRIO_CODES; place *= 3) out += ((6 - (Math.floor(a / place) % 3) - (Math.floor(b / place) % 3)) % 3) * place;
  return out;
}
/** Every trio on a table, as tiles; -1 is an empty place. */
export function triosOn(table: readonly number[]): [number, number, number][] {
  const here = new Set(table);
  const out: [number, number, number][] = [];
  const t = table.filter((c) => c >= 0);
  for (let i = 0; i < t.length; i++)
    for (let j = i + 1; j < t.length; j++) {
      const third = trioThird(t[i]!, t[j]!);
      if (here.has(third) && t.indexOf(third) > j) out.push([t[i]!, t[j]!, third]);
    }
  return out;
}
/** Do the three differ in every way there is at this level? */
export function trioFull(cards: readonly number[], ways: number): boolean {
  let differ = 0;
  for (let place = 1; place < TRIO_CODES; place *= 3) if (Math.floor(cards[0]! / place) % 3 !== Math.floor(cards[1]! / place) % 3) differ++;
  return differ >= ways;
}
/** Easy's tiles all have one mark: three ways to differ, 27 tiles. */
export const trioWays = (level: Level): number => (level === "easy" ? 3 : 4);
const deck = (ways: number): number[] => Array.from({ length: TRIO_CODES }, (_, i) => i).filter((c) => ways === 4 || Math.floor(c / 9) % 3 === 0);

const TRIES = 500;
const made = new Map<string, readonly number[]>();
/**
 * `table` with its empty places filled so that it has `want` trios: exactly, or at least with `more`. Only the filled places are
 * changed about in the search. `seed` names the filling. Remembered, as a phone plays the same moment over many times.
 */
export function trioFill(seed: number, table: readonly number[], ways: number, want: number, more = false): readonly number[] {
  const key = `${seed}:${ways}:${want}:${more ? 1 : 0}:${table.join()}`;
  const had = made.get(key);
  if (had) return had;
  const all = deck(ways);
  const now = [...table];
  const open = now.flatMap((c, i) => (c < 0 ? [i] : []));
  let state = seed;
  const draw = (n: number): number => {
    const r = rngBelow(state, n);
    state = r.state;
    return r.value;
  };
  const fresh = (): number => {
    for (;;) {
      const c = all[draw(all.length)]!;
      if (!now.includes(c)) return c;
    }
  };
  for (const i of open) now[i] = fresh();
  const off = (n: number): number => (more && n >= want && n <= want + 3 ? 0 : Math.abs(n - want));
  let miss = off(triosOn(now).length);
  for (let n = 0; n < TRIES && miss > 0 && open.length; n++) {
    const i = open[draw(open.length)]!;
    const was = now[i]!;
    now[i] = fresh();
    const next = off(triosOn(now).length);
    if (next <= miss) miss = next;
    else now[i] = was;
  }
  if (made.size > 400) made.clear();
  made.set(key, now);
  return now;
}
export const trioSeed = (seed: number, n: number): number => mixSeed(seed, n + 20_000);
