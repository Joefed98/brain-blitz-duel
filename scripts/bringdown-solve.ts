/**
 * Bring It Down's blocks, solved on paper (bringdownRev 1): what each tower can rock in every direction, with a plain fall
 * and with a long one, and from that whether one charge can take a block under given limits. The proofs of bringdown-check
 * (no way round the gap, no single line on a fork block, no home in the last tower's way) and the great player's plans.
 */
import { bdApart, bdDir, bdHits, bdReach, bringdownDrop, type BdBlock, type BringdownLevel } from "../src/lib/arcade/bringdown";
import { ANG_FULL } from "../src/lib/arcade/trig";

export interface Fall {
  dx: number;
  dy: number;
  /** The towers it meets, as bits, and whether a home is in its way: plain and with the lean. */
  near: number;
  far: number;
  nearHome: boolean;
  farHome: boolean;
}
export const bits = (m: number): number => {
  let n = 0;
  for (let q = m; q; q &= q - 1) n++;
  return n;
};

/** Every fall of every tower over `turns` directions (a swipe's own whole-px directions when `swipe` is its length). */
export function falls(B: BdBlock, turns = 180, swipe = 28): Fall[][] {
  return B.towers.map((p, k) =>
    Array.from({ length: turns }, (_, q) => {
      const a = (q * 2 * Math.PI) / turns;
      const dx = Math.round(Math.cos(a) * swipe);
      const dy = Math.round(Math.sin(a) * swipe);
      const u = bdDir(dx, dy);
      const mask = (len: number) => B.towers.reduce((m, t, j) => (j !== k && bdHits(p, u, len, t) ? m | (1 << j) : m), 0);
      const home = (len: number) => B.homes.some((h) => bdHits(p, u, len, h));
      return { dx, dy, near: mask(p.h), far: mask(bdReach(p.h)), nearHome: home(p.h), farHome: home(bdReach(p.h)) };
    }),
  );
}

export interface Limits {
  /** Long falls allowed, and the most towers rocking at once. */
  long: boolean;
  live: number;
  /** This tower's fall must rock these two. */
  fork?: readonly [number, number, number] | null;
}
/** Can one charge take the whole block under these limits, homes hit or not? A complete search over the directions given. */
export function oneCharge(B: BdBlock, F: Fall[][], limits: Limits): boolean {
  const n = B.towers.length;
  const all = (1 << n) - 1;
  const sets = F.map((list, k) => [...new Set(list.flatMap((f) => [...(B.towers[k]!.steel ? [] : [f.near]), ...(limits.long ? [f.far] : [])]))]);
  const plain = F.map((list) => [...new Set(list.map((f) => f.near))]);
  if (limits.fork) {
    const [f, a, b] = limits.fork;
    const both = (m: number) => (m & (1 << a)) !== 0 && (m & (1 << b)) !== 0;
    sets[f] = sets[f]!.filter(both);
    plain[f] = plain[f]!.filter(both);
  }
  const seen = new Set<number>();
  const go = (live: number, up: number): boolean => {
    if (!live) return !up;
    const key = live * 65536 + up;
    if (seen.has(key)) return false;
    seen.add(key);
    // Whichever goes first, the towers met are the same, so the lowest is as good as any but for who it meets: try each.
    for (let k = 0; k < n; k++) {
      if (!(live & (1 << k))) continue;
      const rest = live & ~(1 << k);
      for (const m of sets[k]!) {
        const next = rest | (m & up);
        if (bits(next) <= limits.live && go(next, up & ~m)) return true;
      }
    }
    return false;
  };
  for (let k = 0; k < n; k++) {
    if (B.towers[k]!.steel) continue;
    const up = all & ~(1 << k);
    for (const m of plain[k]!) if (bits(m) <= limits.live && go(m, up & ~m)) return true;
  }
  return false;
}

/** The two groups stand apart: no plain fall, in any direction, joins them. */
export function gapHolds(B: BdBlock): boolean {
  return B.gap !== null && B.towers.every((a, j) => B.towers.every((b, k) => B.side[j] === B.side[k] || bdApart(a, b)));
}

/** A block's last tower goes by itself: how many of its leans (of `turns`) would put any tower of the block on a home? */
export function idleHomes(B: BdBlock, turns = 256): number {
  let bad = 0;
  B.towers.forEach((p, k) => {
    for (let q = 0; q < turns; q++) {
      const u = bringdownDrop(B, k, Math.round((q * ANG_FULL) / turns));
      if (B.homes.some((h) => bdHits(p, u, p.h, h))) bad++;
    }
  });
  return bad;
}

/** What a dealt block must be: its gap real and in the middle, no way round it, its fork playable, its homes safe from the last tower. */
export function blockFaults(B: BdBlock, lv: BringdownLevel, bi: number): string[] {
  const out: string[] = [];
  const n = B.towers.length;
  const F = falls(B);
  if (Boolean(B.gap) !== Boolean(lv.gaps[bi])) out.push("gap missing");
  if (Boolean(B.fork) !== Boolean(lv.forks[bi])) out.push("fork missing");
  if (B.homes.length !== lv.homes[bi]) out.push("homes missing");
  if (B.gap) {
    const first = B.side.filter((v) => v === 0).length;
    if (Math.min(first, n - first) < 2 || Math.abs(2 * first - n) > 3) out.push("gap off the middle");
    if (!gapHolds(B)) out.push("a plain fall can cross the gap");
    if (oneCharge(B, F, { long: false, live: 4 })) out.push("one charge without a long fall");
  }
  if (!oneCharge(B, F, { long: true, live: 1 })) out.push("no single line");
  if (B.fork && !oneCharge(B, F, { long: true, live: 2, fork: B.fork })) out.push("no way through both branches");
  if (idleHomes(B)) out.push("the last tower can drop on a home");
  return out;
}
