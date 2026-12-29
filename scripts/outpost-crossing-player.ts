/**
 * Players for Outpost's outpostRev 2 (docs/arcade-standard/outpost.md "outpostRev 2"), through the real sim. Each reads
 * only what a player sees: the road, the coins, the rings and the strip's next three waves. They act at a person's pace
 * (`OP_ACT` ticks between acts, `OP_ACT_TRAY` before a build or an upgrade, which take two touches). A style says how it
 * chooses; the comparisons in outpost-crossing-check set styles against each other on the same deals, and the deal's
 * proof (outpost-crossing-deal.ts) tries many until one scores 200.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  initWith, opCanSend, opCanUpgrade, opMapOf, opOrbXY, opPathAt, stepWith, OP_ARMOURED, OP_BOLT, OP_BUILD, OP_CHAIN_REACH, OP_FLYER, OP_FROST, OP_HEARTS, OP_INPUT,
  OP_MORTAR, OP_RANGE, OP_SEND, OP_SHIELDED, OP_SPECIAL, OP_UPGRADE, type OpDeal, type OpLevel, type OpState,
} from "../src/lib/arcade/outpost";
import { opCrossingTally, opOverlap, OP_X, OP_X_EARLY_MAX, OP_X_WEIGHT } from "../src/lib/arcade/outpostCrossing";

/** HUMAN_LIMITS: 250 ms to react and 150 ms to move, one touch; a build or an upgrade takes two. */
export const OP_ACT = 24;
export const OP_ACT_TRAY = 34;

export interface OpStyle {
  /** The towers in order ("b", "f", "m" each), or "forecast": chosen for what is coming. */
  towers: string;
  /** Each kind's path (0 or 1), "forecast", or "none": never upgrade. */
  paths: readonly [number, number, number] | "forecast" | "none";
  /** How many towers stand before the first upgrade. */
  buildFirst: number;
  /** "timed": on a pack, or an orb near the core; "now": as soon as the ring is full and one is in reach; "never". */
  specials: "timed" | "now" | "never";
  /** The pack a timed special waits for. */
  pack: number;
  /** Calls early on a real overlap while the road's health is under this many times a wave's own (0: never). */
  nerve: number;
  /** Turns the choice of socket: 0 the best one, 1 the next… for the first towers. */
  shift: number;
}
export const OP_STYLE: OpStyle = { towers: "forecast", paths: "forecast", buildFirst: 3, specials: "timed", pack: 4, nerve: 1.2, shift: 0 };

const near = (dx: number, dy: number, r: number) => dx * dx + dy * dy <= r * r;

const covers = new Map<string, number[][]>();
/** For each kind of tower, each socket's worth: the road (and the flyers' lines) in its range, the shared road double. */
export function coverOf(deal: OpDeal): number[][] {
  const mp = opMapOf(deal);
  const key = String(mp.level);
  let c = covers.get(key);
  if (!c) {
    c = [OP_BOLT, OP_FROST, OP_MORTAR].map((t) =>
      mp.pads.map(([px, py]) => {
        let n = 0;
        for (const p of mp.paths) {
          if (p.flown && t === OP_MORTAR) continue;
          for (let d = 0; d < p.len; d += 128) {
            const [x, y] = opPathAt(p, d);
            if (near(x - px, y - py, OP_RANGE[t]!)) n += 1;
          }
        }
        return n;
      }),
    );
    covers.set(key, c);
  }
  return c;
}

/** The weight of each kind of orb in the waves the strip shows (and the one on the road). */
function forecast(deal: OpDeal, s: OpState): number[] {
  const w = [0, 0, 0, 0, 0];
  for (let k = Math.max(0, s.wv - 1); k < Math.min(deal.rules.waves, s.wv + 3); k++) for (const [ty, n] of deal.strip[k]!) w[ty]! += n * OP_X_WEIGHT[ty]!;
  return w;
}

/** The path that answers the larger share of what is coming still unanswered by this kind's upgraded towers. */
function pathFor(deal: OpDeal, s: OpState, kind: number): number {
  const w = forecast(deal, s);
  const all = w.reduce((t, v) => t + v, 0) || 1;
  const second = (kind === OP_MORTAR ? w[OP_FLYER]! : w[OP_ARMOURED]!) / all;
  const mine = s.tw.map((t, p) => (t === kind ? s.br[p]! : -1)).filter((b) => b >= 0);
  const ones = mine.filter((b) => b === 1).length;
  return second > 0.12 && 2 * second >= (ones + 0.5) / (mine.length + 1) ? 1 : 0;
}

function towerFor(deal: OpDeal, s: OpState): number {
  const have = [0, 0, 0];
  for (const t of s.tw) if (t >= 0) have[t]! += 1;
  const w = forecast(deal, s);
  const all = w.reduce((t, v) => t + v, 0) || 1;
  const air = w[OP_FLYER]! / all;
  const hard = w[OP_ARMOURED]! / all;
  // Wanted shares of the build, turned by what is coming.
  const want = [5 + 3 * air + hard, 2.4 + hard, 2.6 - 1.6 * air - hard];
  let best = 0;
  want.forEach((v, t) => {
    if (v / (have[t]! + 1) > want[best]! / (have[best]! + 1)) best = t;
  });
  return best;
}

export interface OpPlayed {
  events: ArcadeInputEvent[];
  state: OpState;
}

/** Plays a style through a deal (`proof`: stop at the first heart lost, for the search for a 200). */
export function playCrossing(deal: OpDeal, seed: number, level: OpLevel, style: OpStyle, proof = false): OpPlayed {
  const mp = opMapOf(deal);
  const cover = coverOf(deal);
  let s = initWith(deal, seed, level);
  const events: ArcadeInputEvent[] = [];
  let last = 0;
  let plan: { b: number; t: number } | null = null;
  const hpOf = (i: number) => s.hp[i]! + s.sh[i]!;
  const waveHp = deal.strip.map(() => 0);
  deal.orbs.forEach((o) => (waveHp[o.wave]! += o.hp + o.shield));

  const special = (p: number): boolean => {
    if (style.specials === "never" || s.tw[p]! < 0 || s.cd[p] !== 0 || s.wv === 0) return false;
    const t = s.tw[p]!;
    const [px, py] = mp.pads[p]!;
    const reach = t === OP_BOLT ? (OP_RANGE[0] * OP_CHAIN_REACH) / 100 : t === OP_FROST ? (OP_RANGE[1] * OP_X.freezeReach[s.br[p] === 0 ? 1 : 0]) / 100 : OP_RANGE[2];
    const inside: { x: number; y: number; left: number; i: number }[] = [];
    for (let i = 0; i < deal.orbs.length; i++) {
      if (s.st[i] !== 1) continue;
      if (t === OP_MORTAR && deal.orbs[i]!.ty === OP_FLYER && s.br[p] !== 1) continue;
      const [x, y] = opOrbXY(deal, s, i);
      if (near(x - px, y - py, reach)) inside.push({ x, y, i, left: mp.paths[deal.orbs[i]!.path]!.len - (s.d[i]! >> 4) });
    }
    if (!inside.length) return false;
    if (style.specials === "now") return true;
    if (t === OP_FROST && inside.some((o) => s.tick < s.frz[o.i]!)) return false;
    if (inside.some((o) => o.left < 1800)) return true;
    if (t !== OP_MORTAR) return inside.length >= style.pack + (t === OP_FROST ? 1 : 0);
    const R = OP_X.barrageR[s.br[p] === 0 ? 1 : 0];
    return inside.some((a) => inside.filter((b) => near(a.x - b.x, a.y - b.y, R)).length >= style.pack);
  };

  const choose = (): { ev: Omit<ArcadeInputEvent, "t" | "k" | "d">; tray: boolean } | null => {
    // A special first: it is worth most at its moment.
    for (let p = 0; p < s.tw.length; p++) if (special(p)) return { ev: { a: OP_SPECIAL, b: p, c: 0 }, tray: false };
    // Then a wave called on a real overlap.
    if (style.nerve > 0 && opCanSend(deal, s) && opOverlap(deal, s)) {
      let road = 0;
      deal.orbs.forEach((_, i) => {
        if (s.st[i] === 1) road += hpOf(i);
      });
      const early = opCrossingTally(deal, s).early;
      if (early < OP_X_EARLY_MAX && road <= style.nerve * waveHp[s.wv]!) return { ev: { a: OP_SEND, b: 0, c: 0 }, tray: false };
    }
    // Then building: the next tower, or an upgrade.
    const built = s.tw.filter((t) => t >= 0).length;
    const free = s.tw.map((t, p) => (t < 0 ? p : -1)).filter((p) => p >= 0);
    const ups = s.tw.map((_, p) => p).filter((p) => opCanUpgrade(s, p));
    const upgrade = style.paths !== "none" && ups.length > 0 && (built >= style.buildFirst + s.upgrades * 2 || !free.length);
    if (upgrade) {
      const p = ups.sort((a, b) => cover[s.tw[b]!]![b]! - cover[s.tw[a]!]![a]! || a - b)[0]!;
      if (s.coins < deal.costs.path[s.tw[p]!]!) return null;
      return { ev: { a: OP_UPGRADE, b: p, c: style.paths === "forecast" ? pathFor(deal, s, s.tw[p]!) : (style.paths as readonly number[])[s.tw[p]!]! }, tray: true };
    }
    if (!free.length) return null;
    if (!plan || s.tw[plan.b]! >= 0) {
      const t = style.towers === "forecast" ? towerFor(deal, s) : "bfm".indexOf(style.towers[built % style.towers.length]!);
      const rank = free.sort((a, b) => cover[t]![b]! - cover[t]![a]! || a - b);
      plan = { b: rank[built < 3 ? style.shift % rank.length : 0]!, t };
    }
    if (s.coins < deal.costs.tower[plan.t]!) return null;
    return { ev: { a: OP_BUILD, b: plan.b, c: plan.t }, tray: true };
  };

  while (!s.ended && !(proof && s.leaks > 0)) {
    let ev: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    if (t - last >= OP_ACT) {
      const c = choose();
      if (c && t - last >= (c.tray ? OP_ACT_TRAY : OP_ACT)) {
        ev = { ...c.ev, t, k: OP_INPUT, d: 0 };
        events.push(ev);
        last = t;
        if (c.ev.a === OP_BUILD) plan = null;
      }
    }
    s = stepWith(deal, s, ev);
  }
  return { events, state: s };
}

export const opFull = (deal: OpDeal, s: OpState): boolean => s.ended === 1 && s.hearts === OP_HEARTS && opCrossingTally(deal, s).early >= OP_X_EARLY_MAX;
export { OP_SHIELDED };
