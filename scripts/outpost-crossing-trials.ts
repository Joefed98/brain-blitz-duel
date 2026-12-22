/**
 * Outpost outpostRev 2's comparisons (docs/arcade-standard/outpost.md "outpostRev 2", outpost-crossing-check): the page
 * asks that adapting the upgrades and timing the specials beat repeating one layout, and that each branch beats its
 * alternative where it should. All on identical deals.
 *
 *   bun scripts/outpost-crossing-trials.ts [level] [deals]     the table for one level (default hard, 20)
 */
import { initWith, opCrossingDeal, opMapOf, outpostScore, stepWith, OP_FLYER, OP_INPUT, OP_RANGE, OP_SPECIAL, opOrbXY, type OpDeal, type OpLevel } from "../src/lib/arcade/outpost";
import { OP_X, type OpCrossingWaves } from "../src/lib/arcade/outpostCrossing";
import { coverOf, playCrossing, OP_STYLE, type OpStyle } from "./outpost-crossing-player";
import { candidateSeed } from "./strategy-deal-lib";

/** One order of towers whatever is coming, its paths fixed. */
export const FIXED = (paths: readonly [number, number, number]): OpStyle => ({ ...OP_STYLE, towers: "bmfbmbfm", paths });
export const TRIAL_STYLES: Readonly<Record<string, OpStyle>> = {
  "adapts, times its specials": OP_STYLE,
  "adapts, fires at once": { ...OP_STYLE, specials: "now" },
  "adapts, no specials": { ...OP_STYLE, specials: "never" },
  "adapts, no upgrades": { ...OP_STYLE, paths: "none" },
  "never calls early": { ...OP_STYLE, nerve: 0 },
  "one layout: Arc, Glacier, Cluster": FIXED([0, 0, 0]),
  "one layout: Lance, Shatter, Skyburst": FIXED([1, 1, 1]),
  "one layout: Lance, Glacier, Cluster": FIXED([1, 0, 0]),
};

export function trialScores(level: OpLevel, style: OpStyle, deals: number, from = 0): number[] {
  return Array.from({ length: deals }, (_, i) => {
    const seed = candidateSeed(from + i);
    return outpostScore(playCrossing(opCrossingDeal(seed, level), seed, level, style).state);
  });
}
export const mean = (a: readonly number[]) => a.reduce((t, v) => t + v, 0) / a.length;

type Theme = OpCrossingWaves["themes"][number];
/** Health one wave (its orbs three times as tough, so no team clears it) loses to a small team with `kind` upgraded to `path`, on average over waves of that theme. */
export function branchFight(level: OpLevel, theme: Theme, kind: number, path: number, waves: number): number {
  let lost = 0;
  let found = 0;
  for (let i = 0; found < waves && i < 400; i++) {
    const seed = candidateSeed(i);
    const whole = opCrossingDeal(seed, level);
    const w = whole.x!.themes.findLastIndex((t) => t === theme);
    if (w < 3) continue;
    found += 1;
    const orbs = whole.orbs.filter((o) => o.wave === w).map((o) => ({ ...o, wave: 0, hp: o.hp * 3, shield: o.shield * 3 }));
    const deal: OpDeal = {
      ...whole, orbs, strip: [whole.strip[w]!], waveSpan: [whole.waveSpan[w]!], rules: { ...whole.rules, waves: 1 },
      x: { ...whole.x!, themes: [theme], weight: [whole.x!.weight[w]!], roster: whole.x!.weight[w]! },
    };
    // Two of the kind on trial and one of each other kind, plain, on the sockets that see most of the road.
    const mp = opMapOf(deal);
    const free = mp.pads.map((_, p) => p);
    let s = initWith(deal, seed, level);
    s = { ...s, coins: 0, hearts: 99, tw: [...s.tw], br: [...s.br], cd: [...s.cd] };
    for (const [k, b] of [[kind, path], [kind, path], ...[0, 1, 2].filter((k) => k !== kind).map((k) => [k, -1])] as [number, number][]) {
      const p = free.sort((a, c) => coverOf(deal)[k]![c]! - coverOf(deal)[k]![a]! || a - c).shift()!;
      s.tw[p] = k;
      s.br[p] = b;
      s.cd[p] = 0;
    }
    while (!s.ended && s.tick < 6000) {
      let ev = null;
      for (let p = 0; p < s.tw.length && !ev; p++) {
        if (s.tw[p]! < 0 || s.cd[p] !== 0) continue;
        const reach = s.tw[p] === 1 ? (OP_RANGE[1] * OP_X.freezeReach[s.br[p] === 0 ? 1 : 0]) / 100 : OP_RANGE[s.tw[p]!]!;
        const near = orbs.filter((o, j) => {
          if (s.st[j] !== 1 || (s.tw[p] === 2 && o.ty === OP_FLYER && s.br[p] !== 1)) return false;
          const [x, y] = opOrbXY(deal, s, j);
          return Math.hypot(x - mp.pads[p]![0], y - mp.pads[p]![1]) <= reach;
        }).length;
        if (near >= 4) ev = { t: s.tick + 1, k: OP_INPUT, a: OP_SPECIAL, b: p, c: 0, d: 0 };
      }
      s = stepWith(deal, s, ev);
    }
    orbs.forEach((o, j) => (lost += o.hp + o.shield - (s.st[j] === 2 ? 0 : Math.max(0, s.hp[j]!) + s.sh[j]!)));
  }
  return found ? Math.round(lost / found) : 0;
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "hard") as OpLevel;
  const deals = Number(process.argv[3] ?? 20);
  for (const [name, style] of Object.entries(TRIAL_STYLES)) {
    const a = trialScores(level, style, deals);
    console.log(`${level} ${name}: mean ${mean(a).toFixed(0)}, median ${[...a].sort((x, y) => x - y)[deals >> 1]}, ${a.filter((v) => v === 200).length} of ${deals} at 200`);
  }
}
