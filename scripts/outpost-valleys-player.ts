/**
 * Computer players for Outpost's outpostRev 3, through the real sim. They see only what a player sees: the shop, the
 * valley and every kind's way through it, the twist, and the next wave's enemies and counts. Each acts at a person's pace:
 * seconds to take a wave in, then seconds for each choice (a build or an upgrade is two touches).
 *
 *   bun scripts/outpost-valleys-player.ts [deals=24] [level|all] [players joined by +|all] [first=1001|deals|deals40]
 *
 * Runs on every processor, one worker each. outpost-valleys-deal.ts proves the deals with the master here.
 */
import { vyCanRaise } from "../src/lib/arcade/outpostValleys";
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  ARC, BIKE, BOLT, FLAME, FOOT, FROST, HELI, LANCE, MEDIC, MORTAR, RADAR, SHIELD, TANK, TAR, FIGHT, PLAN, VY_BASE, VY_BRIDGE, VY_BUILD, VY_FOES, VY_GO, VY_INPUT, VY_LEVELS, VY_RULES, VY_RUN_TICKS, VY_SELL,
  VY_TOWERS, VY_TPS, VY_UPGRADE, VY_WAVES, vyAdvance, vyCopy, vyDeal, vyHigh, vyHold, vyLineOf, vyPoints, vyPrice, vyQuietly, vyScore, vyStart, vyStats, vyUpPrice, type VyDeal, type VyLevel, type VyState, type VyWave,
} from "../src/lib/arcade/outpostValleys";
import { VY_U, type VyLine } from "../src/lib/arcade/outpostValleysMap";

if (process.env["TUNE"]) for (const [l, q] of Object.entries(JSON.parse(process.env["TUNE"]) as Record<string, object>)) for (const k of l === "all" ? VY_LEVELS : [l as VyLevel]) Object.assign(VY_RULES[k], q);

export type Act = readonly [number, number, number];
type Rand = () => number;
export function randOf(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- what an eye sees ---------- */
/** Px of a line within a reach of a spot. */
function along(line: VyLine, x: number, y: number, range: number): number {
  let n = 0;
  const r2 = range * range;
  for (let i = 0; i < line.n; i += 4) if ((line.x[i]! - x) ** 2 + (line.y[i]! - y) ** 2 < r2) n += 8;
  return n;
}
const lineFor = (D: VyDeal, k: number, up: boolean): VyLine => vyLineOf(D, { k, up: up && VY_FOES[k]!.light && D.map.ways[D.way[k]!]!.up ? 1 : 0 });
/** How much of a wave's own roads a spot watches (weighted by who walks them). */
function watch(D: VyDeal, i: number, range: number, mix: readonly (readonly [number, number])[], air: boolean, up = false): number {
  const p = D.spots[i]!;
  let n = 0, all = 0;
  for (const [k, c] of mix) {
    const w = c * VY_FOES[k]!.weight;
    all += w;
    if (k !== HELI || air) n += w * along(lineFor(D, k, up), p.x, p.y, range);
  }
  return n / Math.max(1, all);
}
const reachOf = (D: VyDeal, i: number, k: number) => Math.trunc((VY_TOWERS[k]!.range * VY_U * (D.spots[i]!.high ? vyHigh(D) : 100)) / 100);

/* ---------- a hand on the bridge ---------- */
export interface Hand {
  /** "bunch": up once `share` of those still to cross stand at it; "turn": up from the start so the light ones go round;
   *  "tip": up under them once `share` of them (a count) are on it, as often as the winch allows. */
  how: "bunch" | "turn" | "tip";
  share: number;
  /** Ticks late. */
  lag: number;
  /** Down again once the light ones have turned off, or the wave stands there. */
  drop: boolean;
  /** Up again for the next lot while the winch has the hold for it. */
  again?: boolean;
}
const LIGHT = (k: number) => VY_FOES[k]!.light;
function bridgeHand(D: VyDeal, rule: Hand | null): (s: VyState) => Act | null {
  let want = -1, due = 0, used = false, heldFor = 0;
  return (s) => {
    if (!rule || s.phase !== FIGHT) return null;
    const units = D.waves[s.wave]!.units;
    let close = 0, back = 0, toTurn = 0, deck = 0;
    for (const f of s.foes) {
      if (f.k === HELI || f.up) continue;
      const w = D.map.ways[D.way[f.k]!]!;
      if (w.gate >= 0 && f.d > w.gate && f.d < w.over) deck += 1;
      if (w.gate < 0 || f.d > w.gate) continue;
      back += 1;
      if (f.d > w.gate - 26 * VY_U) close += 1;
      if (LIGHT(f.k) && w.up && f.d < w.turn) toTurn += 1;
    }
    for (let i = s.due; i < units.length; i++) {
      const k = units[i]!.k;
      if (k === HELI || D.map.ways[D.way[k]!]!.gate < 0) continue;
      back += 1;
      if (LIGHT(k) && D.map.ways[D.way[k]!]!.up) toTurn += 1;
    }
    let call = -1;
    if (rule.how === "tip") {
      // Let them gather while it is up, drop it, and up again as the pack is on it.
      if (!s.up) call = deck >= rule.share || (deck > 0 && back === 0) ? 1 : -1;
      else if (close >= Math.min(rule.share + 1, back) && heldFor > 30) call = 0;
      heldFor = s.up && close > 0 ? heldFor + 1 : 0;
    } else if (!s.up && !used) {
      if (rule.how === "turn" ? toTurn > 0 && s.foes.length > 0 : close > 0 && close >= rule.share * back) call = 1;
    } else if (s.up && rule.again && close >= 3 && heldFor > 75) call = 0;
    else if (s.up && rule.drop && (rule.how === "turn" ? toTurn === 0 : close >= back && s.winch < D.rules.hold * 0.35)) call = 0;
    heldFor = s.up && close > 0 ? heldFor + 1 : 0;
    if (call >= 0 && want !== call) {
      want = call;
      due = s.tick + rule.lag;
    }
    if (want >= 0 && s.tick >= due && !(want ? vyCanRaise(s) : s.up)) want = -1;
    if (want >= 0 && s.tick >= due) {
      const a = [VY_BRIDGE, 0, want] as const;
      if (want && rule.how !== "tip" && (!rule.again || s.winch < 240)) used = true;
      want = -1;
      return a;
    }
    return null;
  };
}
const ev = (s: VyState, a: Act): ArcadeInputEvent => ({ t: s.tick + 1, k: VY_INPUT, a: a[0], b: a[1], c: a[2], d: 0 });

/* ---------- the players ---------- */
export interface Brain {
  /** Ticks to take a wave in, and for each choice. */
  look: number;
  each: number;
  open?: (s: VyState) => void;
  plan: (s: VyState) => Act | null;
  go: (s: VyState) => boolean;
  hand: (s: VyState) => Hand | null;
}
export interface Style {
  noBridge?: boolean;
  noUp?: boolean;
  blind?: boolean;
  noGo?: boolean;
  /** The bridge only to bunch, or only to turn. */
  only?: "bunch" | "turn" | "tip";
  order?: readonly ListItem[];
  habit?: Hand;
  salt?: number;
  /** How sure it must be before Go; how much it values what may come later. */
  nerve?: number;
  later?: number;
  look?: number;
  each?: number;
}
const sec = (v: number) => Math.round(v * VY_TPS);

/** Buys what it can, where there seems to be room, and watches. */
function beginner(D: VyDeal, r: Rand): Brain {
  const all = D.rules.kinds.map((k) => [k, 1] as const);
  return {
    look: sec(3), each: sec(3.2),
    plan(s) {
      const free = s.guns.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0), mine = s.guns.map((g, i) => (g ? i : -1)).filter((i) => i >= 0);
      if (r() < 0.12) return null;
      if (mine.length > 1 && r() < 0.4) {
        const i = mine[Math.floor(r() * mine.length)]!, g = s.guns[i]!, p = g.path < 0 ? (r() < 0.5 ? 0 : 1) : g.path;
        if (g.tier < 2 && s.coins >= vyUpPrice(D, g, p)) return [VY_UPGRADE, i, p];
      }
      const can = D.shop.filter((k) => s.coins >= vyPrice(D, s, k));
      if (!can.length || !free.length) return null;
      // Any tower it can pay for, on the better of two places that caught its eye.
      const k = can[Math.floor(r() * can.length)]!, two = [0, 1].map(() => free[Math.floor(r() * free.length)]!);
      two.sort((a, b) => watch(D, b, reachOf(D, b, k), all, true) - watch(D, a, reachOf(D, a, k), all, true));
      return [VY_BUILD, two[0]!, k];
    },
    go: () => r() < 0.12,
    hand: () => (r() < 0.45 ? { how: r() < 0.5 ? "bunch" : "turn", share: r(), lag: 36, drop: false } : null),
  };
}

/** How well each tower answers each kind, as a player would say it: [Troops, Bikes, Tanks, Flyers, Shields, Medics]. */
const ANSWER: readonly (readonly number[])[] = [
  [2, 3, 0.5, 3, 1, 2], [0.7, 0.7, 3.4, 2, 3, 3], [3.4, 2, 2, 0, 2, 2], [3, 2.6, 1.2, 2.4, 1.4, 2], [3, 1.8, 3, 0, 3, 1.6], [1, 1.8, 1, 1, 1, 1], [0.8, 1.5, 0.8, 0, 0.8, 0.8], [0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
];
const HELPERS = [FROST, TAR, RADAR];
/** Reads the next wave and its roads, knows the answers, and picks sensible ground. */
function good(D: VyDeal, r: Rand, o: Style): Brain {
  const all = D.rules.kinds.map((k) => [k, 10 / VY_FOES[k]!.weight] as const);
  const allD = D.rules.kinds.map((k) => [k, 1] as const);
  void allD;
  return {
    look: sec(o.look ?? 2), each: sec(o.each ?? 1.9),
    plan(s) {
      const mix = D.waves[s.wave]!.mix, total = mix.reduce((a, [k, n]) => a + n * VY_FOES[k]!.weight, 0);
      const fit = (k: number) => mix.reduce((a, [f, n]) => a + ANSWER[k]![f]! * n * VY_FOES[f]!.weight, 0) / total;
      const have = s.guns.filter((g) => !!g), guns = have.filter((g) => !HELPERS.includes(g!.k)).length;
      if (s.wave === VY_WAVES - 1 && guns >= 4 && s.coins < D.rules.keep + 70) return null;
      const num = (k: number) => mix.find((m) => m[0] === k)?.[1] ?? 0;
      const opts: [number, Act][] = [];
      D.spots.forEach((p, i) => {
        const g = s.guns[i];
        if (!g)
          for (const k of D.shop) {
            const c = vyPrice(D, s, k);
            if (c > s.coins) continue;
            const range = reachOf(D, i, k), air = VY_TOWERS[k]!.air;
            let v = (fit(k) * (watch(D, i, range, mix, air) * 0.5 + watch(D, i, range, all, air) * 0.5)) / (k === FLAME ? 105 : 150);
            if (k === RADAR) v = 0.5 * D.spots.filter((q, j) => s.guns[j] && j !== i && Math.hypot(p.x - q.x, p.y - q.y) < 88 * VY_U).length;
            const holds = (t: number) => have.some((q) => q!.k === t);
            if (k === FROST && holds(ARC)) v *= 1.5;
            if (k === TAR && holds(FLAME)) v *= 1.6;
            if (k === ARC && holds(FROST)) v *= 1.3;
            if (HELPERS.includes(k) && (guns < 2 || have.length - guns >= 2)) v *= 0.3;
            opts.push([v / Math.sqrt(c), [VY_BUILD, i, k]]);
          }
        else if (g.tier < 2)
          for (const q of g.path < 0 ? [0, 1] : [g.path]) {
            const c = vyUpPrice(D, g, q);
            if (c > s.coins) continue;
            const st = vyStats(D, p.high, g.k, g.path, g.tier);
            let v = ((fit(g.k) * watch(D, i, st.range, mix, st.air)) / 150) * 0.6;
            if (g.k === BOLT && q === 0) v = num(TANK) > 1 ? v * 4 : v * 0.6;
            if (g.k === MORTAR && q === 1) v = num(HELI) > 1 ? v * 2 + 1 : v * 0.7;
            if (have.length < 3) v *= 0.5;
            opts.push([v / Math.sqrt(c), [VY_UPGRADE, i, q]]);
          }
      });
      if (!opts.length) return null;
      for (const q of opts) q[0] *= 0.8 + 0.4 * r();
      opts.sort((a, b) => b[0] - a[0]);
      return opts[0]![1];
    },
    go: (s) => s.wave > 0 && s.out.length > 0 && !s.out[s.out.length - 1]![1] && r() < 0.5,
    hand(s) {
      if (o.noBridge) return null;
      // Is the way round better watched than the way over? An eye, not a ruler.
      const mix = D.waves[s.wave]!.mix.filter(([k]) => LIGHT(k) && D.map.ways[D.way[k]!]!.up);
      let over = 0, round = 0;
      s.guns.forEach((g, i) => {
        if (!g || HELPERS.includes(g.k) || !mix.length) return;
        const st = vyStats(D, D.spots[i]!.high, g.k, g.path, g.tier);
        over += watch(D, i, st.range, mix, st.air);
        round += watch(D, i, st.range, mix, st.air, true);
      });
      if (mix.length && round > over * (0.95 + 0.25 * r())) return { how: "turn", share: 0, lag: 18, drop: r() < 0.5 };
      return r() < 0.45 ? { how: "tip", share: 2 + Math.floor(r() * 2), lag: 22, drop: false } : { how: "bunch", share: 0.3 + 0.4 * r(), lag: 18, drop: false };
    },
  };
}

/* ---------- the master: weighs every purchase against the next wave and against what may come after ---------- */
/** A wave as the strip shows it: right kinds and counts, in an order of its own. Blind: any wave of that size. */
function imagined(D: VyDeal, w: number, r: Rand, blind: boolean): VyWave {
  const L = D.rules;
  let mix = D.waves[w]!.mix;
  if (blind) {
    const a = L.kinds[Math.floor(r() * L.kinds.length)]!, b = L.kinds[Math.floor(r() * L.kinds.length)]!, pts = L.budget[w]!;
    const m = new Map<number, number>([[a, Math.max(1, Math.round((pts * 0.62) / VY_FOES[a]!.weight))]]);
    m.set(b, (m.get(b) ?? 0) + Math.max(1, Math.round((pts * 0.38) / VY_FOES[b]!.weight)));
    mix = [...m];
  }
  const list: number[] = [];
  for (const [k, n] of mix) for (let i = 0; i < n; i++) list.push(k);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  const gap = Math.min(37, Math.trunc(L.window / Math.max(1, list.length - 1)));
  return { mix, units: list.map((k, i) => ({ k, at: i * gap, lane: [0, -7, 7][i % 3]! * VY_U })) };
}
/** Plays one wave out from a state: the health lost and how deep the wave got, as one number (0: nothing got anywhere). */
function trial(D: VyDeal, s: VyState, w: number, wave: VyWave, rule: Hand | null, tough: number): number {
  const waves = D.waves.slice();
  waves[w] = wave;
  const E: VyDeal = { ...D, waves, rules: tough === 100 ? D.rules : { ...D.rules, hp: Math.trunc((D.rules.hp * tough) / 100) } };
  const c = vyCopy(s);
  c.wave = w;
  c.phase = PLAN;
  c.left = 1;
  c.tick = 0;
  c.hp = 400;
  c.out = [];
  c.notes = [];
  const hand = bridgeHand(E, rule);
  let deep = 0;
  vyAdvance(E, c, null);
  while (c.phase === FIGHT && !c.ended && c.tick < 2400) {
    const a = hand(c), list = c.foes;
    vyAdvance(E, c, a ? ev(c, a) : null);
    if (c.foes !== list) for (const f of list) if (f.hp <= 0) deep += (VY_FOES[f.k]!.weight / 10) * Math.min(1, f.d / vyLineOf(E, f).len);
  }
  return (400 - c.hp) * 3 + deep * 0.35;
}
export const HANDS: readonly Hand[] = [
  { how: "bunch", share: 0.15, lag: 12, drop: false }, { how: "bunch", share: 0.45, lag: 12, drop: false }, { how: "bunch", share: 0.8, lag: 12, drop: false }, { how: "bunch", share: 0.2, lag: 12, drop: false, again: true },
  { how: "tip", share: 2, lag: 12, drop: false }, { how: "tip", share: 3, lag: 12, drop: false }, { how: "tip", share: 5, lag: 12, drop: false },
  { how: "turn", share: 0, lag: 12, drop: true }, { how: "turn", share: 0, lag: 12, drop: false },
];
function master(D: VyDeal, r: Rand, o: Style): Brain {
  let next: VyWave, later: [number, VyWave][] = [], held: number | null = null, rules: Hand[] = [];
  const usual: readonly Hand[] = o.only ? HANDS.filter((h) => h.how === o.only) : HANDS;
  const weigh = o.later ?? 0.5;
  /** The wave under the better of the hands it means to use. */
  const best = (s: VyState, w: number, wave: VyWave, tough: number) => (o.noBridge ? trial(D, s, w, wave, null, tough) : Math.min(...rules.map((h) => trial(D, s, w, wave, h, tough))));
  const value = (s: VyState) => {
    let v = best(s, s.wave, next, 108) * 2;
    for (const [w, q] of later) v += trial(D, s, w, q, o.noBridge ? null : usual[1] ?? usual[0]!, 100) * weigh;
    return v;
  };
  const me: Brain = {
    look: sec(o.look ?? 1.5), each: sec(o.each ?? 1.3),
    open(s) {
      next = imagined(D, s.wave, r, !!o.blind);
      later = [];
      for (let i = 1; i <= 2 && s.wave + i < VY_WAVES; i++) later.push([s.wave + i, imagined(D, s.wave + i, r, true)]);
      held = null;
      // The best way to bunch this wave and the best way to turn it, as the towers stand.
      rules = ["bunch", "tip", "turn"].map((how) => usual.filter((h) => h.how === how)).filter((l) => l.length).map((l) => l[l.length > 2 ? 1 : 0]!);
    },
    plan(s) {
      const last = s.wave === VY_WAVES - 1, L = D.rules;
      const now = held ?? value(s);
      let top = 0, pick: Act | null = null, kept = now;
      const tries: Act[] = [];
      D.spots.forEach((_, i) => {
        const g = s.guns[i];
        if (!g) {
          for (const k of D.shop) if (vyPrice(D, s, k) <= s.coins) tries.push([VY_BUILD, i, k]);
        } else if (g.tier < 2 && !o.noUp) for (const p of g.path < 0 ? [0, 1] : [g.path]) if (vyUpPrice(D, g, p) <= s.coins) tries.push([VY_UPGRADE, i, p]);
      });
      for (const a of tries) {
        const c = vyCopy(s);
        vyAdvance(D, c, ev(c, a));
        const cost = s.coins - c.coins, v = value(c);
        // What a purchase saves, for what it costs; before the last wave, coins are points.
        const short = last ? Math.max(0, L.keep - c.coins) - Math.max(0, L.keep - s.coins) : 0;
        const gain = now - v - (last ? ((short * 20) / L.keep) * 1.2 : 0), per = gain / Math.pow(cost, 0.8);
        if (gain > (last ? 0.2 : 0.6) && per > top) {
          top = per;
          pick = a;
          kept = v;
        }
      }
      held = pick ? kept : held;
      return pick;
    },
    go: (s) => !o.noGo && Math.min(...(o.noBridge ? [trial(D, s, s.wave, next, null, 120)] : usual.map((h) => trial(D, s, s.wave, next, h, 120)))) < (o.nerve ?? 14 + s.wave * 3),
    hand(s) {
      if (o.noBridge) return null;
      let b: Hand | null = null, bv = trial(D, s, s.wave, next, null, 104);
      for (const h of usual) {
        const v = trial(D, s, s.wave, next, h, 104);
        if (v < bv) {
          bv = v;
          b = h;
        }
      }
      return b;
    },
  };
  return me;
}

/* ---------- a learned list: the same purchases in the same order every round, as coins allow ---------- */
export type ListItem = { k: number; or: readonly number[] } | { up: number; n: number };
function learned(D: VyDeal, _r: Rand, o: Style): Brain {
  const order = o.order!, all = D.rules.kinds.map((k) => [k, 1] as const);
  let at = 0;
  // The same rule for the ground each time: most road watched.
  const spots = D.spots.map((_, i) => [watch(D, i, reachOf(D, i, BOLT), all, true), i] as const).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
  return {
    look: sec(0.5), each: sec(0.8),
    plan(s) {
      while (at < order.length) {
        const q = order[at]!;
        if ("k" in q) {
          const k = D.shop.includes(q.k) ? q.k : q.or.find((t) => D.shop.includes(t)), i = spots.find((j) => !s.guns[j]);
          if (k === undefined || i === undefined) {
            at++;
            continue;
          }
          if (vyPrice(D, s, k) > s.coins) return null;
          at++;
          return [VY_BUILD, i, k];
        }
        const mine = spots.filter((i) => s.guns[i]), i = mine[q.n % Math.max(1, mine.length)], g = i === undefined ? null : s.guns[i];
        if (!g || g.tier > 1) {
          at++;
          continue;
        }
        const p = g.path < 0 ? q.up : g.path;
        if (vyUpPrice(D, g, p) > s.coins) return null;
        at++;
        return [VY_UPGRADE, i!, p];
      }
      return null;
    },
    go: () => true,
    // And the same habit with the bridge.
    hand: () => o.habit ?? { how: "bunch", share: 0.5, lag: 12, drop: false },
  };
}

export const PLAYERS: Record<string, (D: VyDeal, r: Rand, o: Style) => Brain> = {
  beginner: (D, r) => beginner(D, r),
  good,
  master,
  "master, never upgrades": (D, r, o) => master(D, r, { ...o, noUp: true }),
  "master, ignores the next wave": (D, r, o) => master(D, r, { ...o, blind: true }),
  "master, never uses the bridge": (D, r, o) => master(D, r, { ...o, noBridge: true }),
  "master, bridge only to bunch": (D, r, o) => master(D, r, { ...o, only: "bunch" }),
  "master, bridge only to turn": (D, r, o) => master(D, r, { ...o, only: "turn" }),
  "master, bridge only to tip": (D, r, o) => master(D, r, { ...o, only: "tip" }),
  /** The master with a practised hand: quicker to choose, as a player who has met the deal before is. */
  practised: (D, r, o) => master(D, r, { look: 0.9, each: 0.75, ...o }),
  "good, never uses the bridge": (D, r, o) => good(D, r, { ...o, noBridge: true }),
  learned,
};
export const TABLE = ["beginner", "good", "master", "master, never upgrades", "master, ignores the next wave", "master, never uses the bridge"] as const;

export interface Played {
  seed: number;
  level: VyLevel;
  who: string;
  total: number;
  base: number;
  stopped: number;
  coins: number;
  early: number;
  secs: number;
  waves: number;
  /** Saw the last wave set off. */
  last: boolean;
  ended: number;
  valley: number;
  twist: number;
  /** Seconds of pause used before Go or the march, each wave after the first. */
  raises: number;
  ups: number;
  built: number;
  fights: number[];
  state?: VyState;
  events?: ArcadeInputEvent[];
}
/** Plays a round; the events it sent are a legal log. */
export function playRound(seed: number, level: VyLevel, who: string, o: Style = {}, keep = false): Played {
  const D = vyDeal(seed, level), s = vyStart(D), r = randOf(seed * 31 + who.length * 977 + (o.salt ?? 0) * 7919);
  const P = PLAYERS[who]!(D, r, o), events: ArcadeInputEvent[] = [], fights: number[] = [];
  let hand: ((s: VyState) => Act | null) | null = null, next = 0, wave = -1, done = false, press = false, last = false, touched = -99;
  vyQuietly(() => {
    while (!s.ended) {
      let a: Act | null = null;
      if (s.phase === PLAN) {
        if (wave !== s.wave) {
          if (wave >= 0) fights.push(s.fight);
          wave = s.wave;
          next = s.tick + Math.round(P.look * (s.wave === 0 ? 1.5 : 1));
          done = false;
          hand = null;
          P.open?.(s);
        }
        if (s.tick + 1 - touched < 34) {
          // The hand is still on its way.
        } else if (!done && s.tick >= next) {
          a = P.plan(s);
          if (a) next = s.tick + P.each;
          else {
            done = true;
            next = s.tick + 24;
            press = P.go(s);
          }
        } else if (done && press && s.tick >= next) a = [VY_GO, 0, 0];
      } else {
        if (s.wave === VY_WAVES - 1) last = true;
        hand ??= bridgeHand(D, P.hand(s));
        // No two touches closer than a person's pace (HUMAN_LIMITS: 0.25 s to react, 0.15 s to move).
        if (s.tick + 1 - touched >= 24) a = hand(s);
      }
      const e = a ? ev(s, a) : null;
      if (e) {
        events.push(e);
        touched = e.t;
      }
      vyAdvance(D, s, e);
    }
  });
  fights.push(s.fight);
  const p = vyPoints(s);
  return {
    seed, level, who, total: vyScore(s), ...p, secs: s.tick / VY_TPS, waves: s.out.length, last, ended: s.ended, valley: D.map.id, twist: D.twist.id, raises: s.raises, ups: s.ups, built: s.built, fights: fights.map((f) => Math.round(f / 6) / 10),
    ...(keep ? { state: s, events } : {}),
  };
}

/* ---------- many at once ---------- */
export type Job = [number, VyLevel, string, Style?];
const WORKERS = Math.max(1, Math.min(4, cpus().length));
export async function runJobs(jobs: readonly Job[]): Promise<Played[]> {
  const parts: [number, Job][][] = Array.from({ length: WORKERS }, () => []);
  jobs.forEach((j, i) => parts[i % WORKERS]!.push([i, j]));
  const out: Played[] = new Array(jobs.length);
  await Promise.all(parts.filter((p) => p.length).map((p) => new Promise<void>((ok, no) => {
    const w = spawn(process.execPath, [new URL(import.meta.url).pathname, "--worker"], { stdio: ["pipe", "pipe", "inherit"], env: process.env });
    let text = "";
    w.stdout.on("data", (d) => (text += String(d)));
    w.on("exit", (code) => {
      if (code) return no(new Error(`worker exited ${code}`));
      for (const [i, q] of JSON.parse(text) as [number, Played][]) out[i] = q;
      ok();
    });
    w.stdin.end(JSON.stringify(p));
  })));
  return out;
}
const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const at = (l: readonly number[], q: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(q * l.length))] ?? 0;
export function line(rows: readonly Played[]): Record<string, number> {
  const t = rows.map((q) => q.total), f = (k: "base" | "stopped" | "coins" | "early" | "secs" | "waves" | "raises" | "ups" | "built") => +mean(rows.map((q) => q[k])).toFixed(k === "ups" || k === "built" || k === "raises" ? 1 : 0);
  const share = (g: (q: Played) => boolean) => Math.round(100 * mean(rows.map((q) => (g(q) ? 1 : 0))));
  return { mean: Math.round(mean(t)), low: at(t, 0.1), mid: at(t, 0.5), high: at(t, 0.9), base: f("base"), stop: f("stopped"), coins: f("coins"), early: f("early"), "last wave %": share((q) => q.last), "fell %": share((q) => q.ended === 2), "time %": share((q) => q.ended === 3), secs: f("secs"), built: f("built"), ups: f("ups"), raises: f("raises") };
}

if (import.meta.main) {
  if (process.argv.includes("--worker")) {
    const jobs = JSON.parse(await Bun.stdin.text()) as [number, Job][];
    process.stdout.write(JSON.stringify(jobs.map(([i, j]) => [i, playRound(...j)])));
  } else {
    const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
    // `deals` for the first seed: the proved deals themselves (outpostDealValleys.server.ts), from the first.
    const [n = "24", lv = "all", wh = "beginner+good+master", from = "1001"] = args;
    const bank = from.startsWith("deals") ? (await import("../src/lib/duel/outpostDealValleys.server")).OUTPOST_DEAL_VALLEYS : null;
    const seedAt = (l: VyLevel, i: number) => (bank ? bank[l][(Number(from.slice(5) || 0) + i) % bank[l].length]! : Number(from) + i);
    const levels = lv === "all" ? VY_LEVELS : (lv.split(",") as VyLevel[]);
    const who = wh === "all" ? [...TABLE] : wh.split("+").map((w) => (PLAYERS[w] ? w : Object.keys(PLAYERS).find((k) => k.endsWith(w))!));
    const jobs: Job[] = [];
    for (const l of levels) for (const w of who) for (let i = 0; i < Number(n); i++) jobs.push([seedAt(l, i), l, w]);
    const t = Date.now(), rows = await runJobs(jobs);
    for (const l of levels) {
      console.log(`\n${l}`);
      console.table(Object.fromEntries(who.map((w) => [w, line(rows.filter((q) => q.level === l && q.who === w))])));
    }
    if (process.argv.includes("--valleys"))
      for (const w of who) console.log(w, [0, 1, 2, 3, 4, 5].map((v) => `${v}: ${line(rows.filter((q) => q.who === w && q.valley === v))["mean"]} (${rows.filter((q) => q.who === w && q.valley === v).length})`).join("  "));
    if (process.argv.includes("--fights")) console.log("fights s", levels.map((l) => `${l} ${[0, 1, 2, 3, 4, 5].map((w) => mean(rows.filter((q) => q.level === l).map((q) => q.fights[w] ?? NaN).filter((v) => v === v)).toFixed(1)).join("/")}`).join("  "));
    console.log(`${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
}
export { VY_BASE, VY_SELL, VY_RUN_TICKS, vyHold, FOOT, BIKE, SHIELD, MEDIC, LANCE };
