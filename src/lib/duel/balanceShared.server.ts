/**
 * Deals Counterweight's shared trays (balanceShared.ts). Server only.
 *
 * Every scale is solved outright for every set of the tray's weights (`balanceSets`: which sets can level it at all, by
 * building up every turning force every notch can give), so a group is dealt only when exactly one way of sharing the
 * tray out levels every scale. On Expert that is over every choice of the weight left off, so no other one can stay on
 * the tray. Each scale can also be levelled by other sets, which leave the rest stranded.
 */
import type { Level } from "../levels/levels";
import { scalePegs } from "./balance";
import { BALANCE_REV_SHARED, BALANCE_SHARED_LEVELS, BALANCE_SHARED_SPARE_HANGS, balanceSpotCode, balanceTurn, type BalanceSharedLevel } from "./balanceShared";
import { seededRng, type SeededRng } from "./seededRng";
import type { BalancePuzzleData, BalanceScale } from "./types";

type Beam = Pick<BalanceScale, "fixed" | "pegs">;

const offset = (beam: Beam) => beam.fixed.reduce((sum, f) => sum + f.w * balanceTurn(f.peg, scalePegs(beam)), 0);
const freePegs = (beam: Beam) => Array.from({ length: scalePegs(beam) }, (_, p) => p).filter((p) => !beam.fixed.some((f) => f.peg === p));
const bits = (mask: number) => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};

/** Every set of tray weights (a bit each) that can level the beam, with some way of hanging them. */
export function balanceSets(beam: Beam, tray: readonly number[]): number[] {
  const pegs = scalePegs(beam);
  const zero = 260n;
  const all = 1 << tray.length;
  // reach[set]: a bit for every turning force the set can give from the notches used so far.
  const reach: bigint[] = new Array(all).fill(0n);
  reach[0] = 1n << zero;
  for (const peg of freePegs(beam)) {
    const turn = balanceTurn(peg, pegs);
    for (let set = all - 1; set > 0; set--) {
      let sum = reach[set]!;
      for (let i = 0; i < tray.length; i++) {
        if (!(set & (1 << i))) continue;
        const before = reach[set ^ (1 << i)]!;
        if (!before) continue;
        const by = turn * tray[i]!;
        sum |= by >= 0 ? before << BigInt(by) : before >> BigInt(-by);
      }
      reach[set] = sum;
    }
  }
  const need = 1n << (zero - BigInt(offset(beam)));
  return reach.flatMap((r, set) => (r & need ? [set] : []));
}

/** One way to hang a set so the beam is level: a notch for each of its weights. */
export function balanceHangSet(beam: Beam, tray: readonly number[], set: number): Map<number, number> | null {
  const pegs = scalePegs(beam);
  const free = freePegs(beam);
  const order = tray.map((_, i) => i).filter((i) => set & (1 << i)).sort((a, b) => tray[b]! - tray[a]!);
  const at = new Map<number, number>();
  const go = (k: number, sum: number): boolean => {
    if (k === order.length) return sum === 0;
    const w = tray[order[k]!]!;
    const rest = order.slice(k).reduce((n, i) => n + tray[i]!, 0);
    if (Math.abs(sum) > rest * (pegs / 2)) return false;
    for (const peg of free) {
      if ([...at.values()].includes(peg)) continue;
      at.set(order[k]!, peg);
      if (go(k + 1, sum + w * balanceTurn(peg, pegs))) return true;
      at.delete(order[k]!);
    }
    return false;
  };
  return go(0, offset(beam)) ? at : null;
}

/** Every way to share the tray out that levels every scale: a set a scale. Stops at `most`. */
export function balanceSharings(sets: readonly (readonly number[])[], size: number, spare: boolean, most = Infinity): number[][] {
  const all = (1 << size) - 1;
  const found: number[][] = [];
  const last = sets.length - 1;
  const lastHas = new Set(sets[last]);
  const go = (k: number, used: number, picked: number[]) => {
    if (found.length >= most) return;
    if (k === last) {
      const rest = all & ~used;
      const tries = spare ? Array.from({ length: size }, (_, i) => rest & ~(1 << i)).filter((m, i) => rest & (1 << i) && m !== rest) : [rest];
      for (const m of tries) if (lastHas.has(m)) found.push([...picked, m]);
      return;
    }
    for (const m of sets[k]!) if (!(m & used)) go(k + 1, used | m, [...picked, m]);
  };
  go(0, 0, []);
  return found;
}

/**
 * How many dead ends a person-like player meets: they take the scale that needs the most turning force first, try to
 * level it with the fewest and heaviest weights, move on to the next with what is left, and go back when the last scale
 * can't take what remains. Null past `most`.
 */
export function balanceDeadEnds(beams: readonly Beam[], tray: readonly number[], sets: readonly (readonly number[])[], spare: boolean, most: number): number | null {
  const all = (1 << tray.length) - 1;
  const heavy = (set: number) => tray.reduce((n, w, i) => n + (set & (1 << i) ? w : 0), 0);
  const order = beams.map((_, i) => i).sort((a, b) => Math.abs(offset(beams[b]!)) - Math.abs(offset(beams[a]!)) || a - b);
  const share = Math.ceil((tray.length - (spare ? 1 : 0)) / beams.length);
  // A share of the tray each is the natural first try; then lighter and heavier hands.
  const tries = sets.map((list) => [...list].filter(Boolean).sort((a, b) => Math.abs(bits(a) - share) - Math.abs(bits(b) - share) || heavy(b) - heavy(a) || a - b));
  let dead = 0;
  const go = (k: number, used: number): boolean | null => {
    const mine = tries[order[k]!]!;
    const rest = all & ~used;
    if (k === order.length - 1) return mine.some((m) => (m & used) === 0 && (spare ? bits(rest & ~m) === 1 && (m & ~rest) === 0 : m === rest));
    for (const m of mine) {
      if (m & used) continue;
      // Too few weights left for the other scales is seen without hanging anything.
      const left = bits(rest & ~m) - (spare ? 1 : 0);
      if (left < order.length - 1 - k) continue;
      const done = go(k + 1, used | m);
      if (done !== false) return done;
      if (++dead > most) return null;
    }
    return false;
  };
  return go(0, 0) === true ? dead : null;
}

/** Scales built for each share of the tray, and trays tried. */
const VARIANTS = 4;
const TRIES = 4000;
interface DealtGroup {
  beams: Beam[];
  tray: number[];
  codes: number[];
}

/** A beam that `share` (tray weights) levels: the weights mostly out on one side, the grey ones holding them. */
function beamFor(rng: SeededRng, l: BalanceSharedLevel, weights: readonly number[]): Beam | null {
  const half = l.pegs / 2;
  const right = rng.below(2) === 1;
  const pegs = Array.from({ length: l.pegs }, (_, p) => p);
  const take = (from: number[]) => {
    // The furthest out of a few draws: a scale that needs nearly all a weight can give leaves few ways to share.
    const at = Math.max(...Array.from({ length: l.lean }, () => rng.below(from.length)));
    const peg = [...from].sort((a, b) => Math.abs(balanceTurn(a, l.pegs)) - Math.abs(balanceTurn(b, l.pegs)))[at]!;
    pegs.splice(pegs.indexOf(peg), 1);
    return peg;
  };
  let sum = 0;
  for (const w of weights) {
    const own = pegs.filter((p) => p >= half === right);
    sum += w * balanceTurn(take(own.length ? own : pegs), l.pegs);
  }
  const fixed: { peg: number; w: number }[] = [];
  for (let k = rng.int(l.fixed[0], l.fixed[1]); k > 1; k--) {
    const from = pegs.filter((p) => p < half === right);
    if (!from.length) return null;
    const f = { peg: take(from), w: rng.int(1, 9) };
    fixed.push(f);
    sum += f.w * balanceTurn(f.peg, l.pegs);
  }
  const last = pegs.map((peg) => ({ peg, w: -sum / balanceTurn(peg, l.pegs) })).filter((f) => Number.isInteger(f.w) && f.w >= 1 && f.w <= 9);
  if (!last.length) return null;
  fixed.push(last[rng.below(last.length)]!);
  const beam: Beam = { fixed, ...(l.pegs === 8 ? {} : { pegs: l.pegs }) };
  return offset(beam) ? beam : null;
}

function dealGroup(rng: SeededRng, l: BalanceSharedLevel): DealtGroup | null {
  const hung = l.tray - (l.spare ? 1 : 0);
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const bag = Array.from({ length: 9 }, (_, i) => i + 1);
    const tray = Array.from({ length: l.tray }, () => bag.splice(rng.below(bag.length), 1)[0]!);
    // Shared out in random sizes, from a shuffled order (the last one is the spare).
    const order = tray.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = rng.below(i + 1);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    const sizes = Array.from({ length: l.scales }, () => l.least);
    for (let left = hung - l.least * l.scales; left > 0; left--) sizes[rng.below(l.scales)]!++;
    let from = 0;
    const variants = sizes.map((n) => {
      const mine = order.slice(from, (from += n)).map((i) => tray[i]!);
      const list: { beam: Beam; sets: number[] }[] = [];
      for (let tries = 0; list.length < VARIANTS && tries < VARIANTS * 6; tries++) {
        const beam = beamFor(rng, l, mine);
        if (!beam) continue;
        const sets = balanceSets(beam, tray);
        // Other sets level it too, so levelling it proves nothing about the sharing.
        if (sets.length >= 2) list.push({ beam, sets });
      }
      return list;
    });
    if (variants.some((v) => !v.length)) continue;
    for (let n = 0; n < VARIANTS ** l.scales; n++) {
      const beams = variants.map((v, k) => v[Math.floor(n / VARIANTS ** k) % VARIANTS]);
      if (beams.some((b) => !b)) continue;
      const sets = beams.map((b) => b!.sets);
      const ways = balanceSharings(sets, l.tray, l.spare === true, 2);
      if (ways.length !== 1) continue;
      const own = beams.map((b) => b!.beam);
      const dead = balanceDeadEnds(own, tray, sets, l.spare === true, l.deadEnds[1]);
      if (dead === null || dead < l.deadEnds[0]) continue;
      const codes = tray.map(() => -1);
      for (const [i, m] of ways[0]!.entries()) for (const [w, peg] of balanceHangSet(own[i]!, tray, m)!) codes[w] = balanceSpotCode({ scale: i, peg });
      return { beams: own, tray, codes };
    }
  }
  return null;
}

export function generateBalanceShared(seed: number, level: Level): BalancePuzzleData {
  const l = BALANCE_SHARED_LEVELS[level];
  const rng = seededRng((seed ^ 0x62616c36) >>> 0);
  const groups = Array.from({ length: l.groups }, () => dealGroup(rng, l));
  if (groups.some((g) => !g)) throw new Error("Counterweight: no group found");
  return {
    type: "balance",
    depthRev: 2,
    balanceRev: BALANCE_REV_SHARED,
    numberClockRev: 1,
    scales: groups.flatMap((g) => g!.beams.map((b) => ({ ...b, tray: [] }))),
    groups: groups.map((g) => ({ scales: l.scales, tray: g!.tray, limit: l.tray + BALANCE_SHARED_SPARE_HANGS, ...(l.spare ? { spare: true } : {}) })),
    solutions: groups.map((g) => g!.codes),
    timeLimitMs: l.clockS * 1000,
    speedFullByS: l.fullByS,
    ...(l.hide ? { hideBalance: true } : {}),
  };
}

