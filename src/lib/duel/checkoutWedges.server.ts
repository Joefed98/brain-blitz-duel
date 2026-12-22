/**
 * Checkout's deals on `checkoutRev` 5 (checkoutWedges.ts). Targets are drawn on one board until the round holds what the
 * level asks: a way through every target in each one's own fewest darts (so the round's fewest is proved: closing a wedge
 * only ever takes ways away), and finishes that look as good but, every continuation tried, block a later target. Easy
 * keeps only rounds nothing can block. Deterministic from the seed. Server only.
 */
import type { Level } from "../levels/levels";
import { CHECKOUT_STANDARD, encodeCheckoutDarts, type CheckoutDart } from "./checkout";
import {
  CHECKOUT_OPEN,
  CHECKOUT_REV_WEDGES,
  CHECKOUT_WEDGES_FULL_BY_S,
  CHECKOUT_WEDGES_CLOCK_S,
  CHECKOUT_WEDGES_LEVELS,
  checkoutCloses,
  checkoutLookahead,
  checkoutPath,
  checkoutWays,
  type CheckoutBoardPuzzle,
  type CheckoutClosed,
  type CheckoutWedgesLevel,
} from "./checkoutWedges";
import { seededRng, type SeededRng } from "./seededRng";
import type { CheckoutPuzzleData, CheckoutStageData } from "./types";

function wedgesOf(rng: SeededRng, kind: CheckoutWedgesLevel["wedges"]): number[] {
  if (kind === "standard") return [...CHECKOUT_STANDARD];
  // Uneven numbers in a shuffled order, 5 to 40; Expert turns two of them, well apart, into minus wedges.
  const wedges = rng.shuffle(Array.from({ length: 36 }, (_, i) => i + 5)).slice(0, 20);
  if (kind === "negative") {
    const first = rng.below(20);
    const second = (first + rng.int(4, 16)) % 20;
    wedges[first] = -wedges[first]!;
    wedges[second] = -wedges[second]!;
  }
  return wedges;
}

/** The targets with a finish in their own fewest darts that leaves the later ones no way through, along the route given. */
export function checkoutTraps(puzzle: CheckoutBoardPuzzle, route: readonly (readonly CheckoutDart[])[]): number[] {
  const out: number[] = [];
  let closed: CheckoutClosed = CHECKOUT_OPEN;
  const look = checkoutLookahead(20_000);
  route.forEach((darts, k) => {
    const tempting = checkoutWays(puzzle, k, closed).filter((w) => w.darts.length === darts.length);
    if (tempting.some((w) => checkoutPath(puzzle, k + 1, w.closed, look) === "none")) out.push(k);
    closed = darts.reduce((c, d, i) => checkoutCloses(puzzle.closing ?? "finish", c, d, i === darts.length - 1), closed);
  });
  return out;
}

/** Easy's promise: whatever wedges the earlier finishes close, every target can still be checked out. */
export function checkoutNothingBlocks(puzzle: CheckoutBoardPuzzle): boolean {
  const memo = new Map<string, ReturnType<typeof checkoutWays>>();
  const ways = (k: number, c: CheckoutClosed) => {
    const key = `${k}.${c.all}.${c.treble}`;
    let w = memo.get(key);
    if (!w) memo.set(key, (w = checkoutWays(puzzle, k, c)));
    return w;
  };
  let boards = new Map<string, CheckoutClosed>([["0", CHECKOUT_OPEN]]);
  for (let k = 0; k < puzzle.stages.length; k++) {
    const next = new Map<string, CheckoutClosed>();
    for (const c of boards.values()) {
      const w = ways(k, c);
      if (!w.length) return false;
      for (const x of w) next.set(`${x.closed.all}.${x.closed.treble}`, x.closed);
    }
    boards = next;
  }
  return true;
}

function targetsFor(rng: SeededRng, l: CheckoutWedgesLevel, wedges: readonly number[], limits: readonly number[]): number[] {
  const doubles = [...wedges.filter((v) => v > 0).map((v) => v * 2), 50];
  const seen = new Set<number>();
  return limits.map((darts) => {
    for (;;) {
      const span = l.span[darts];
      const t = darts === 1 ? doubles[rng.below(doubles.length)]! : rng.int(span![0], span![1]);
      if (seen.has(t)) continue;
      seen.add(t);
      return t;
    }
  });
}

export function generateCheckoutWedges(seed: number, level: Level): CheckoutPuzzleData {
  const l = CHECKOUT_WEDGES_LEVELS[level];
  const rng = seededRng((seed ^ 0x77656467) >>> 0);
  for (let attempt = 0; attempt < 20_000; attempt++) {
    const wedges = wedgesOf(rng, l.wedges);
    const limits = l.limits[rng.below(l.limits.length)]!;
    const stages: CheckoutStageData[] = targetsFor(rng, l, wedges, limits).map((target, i) => ({
      wedges,
      target,
      maxDarts: limits[i]!,
      ...(l.exact ? { exactDarts: true } : {}),
      finish: 2,
      ...(l.anyRing ? { anyRing: true } : {}),
    }));
    const puzzle: CheckoutBoardPuzzle = { stages, closing: l.closing };
    // Each target's own fewest darts on the open board: no order of play can beat their sum.
    const least = stages.map((_, k) => checkoutWays(puzzle, k, CHECKOUT_OPEN)[0]?.darts.length ?? 0);
    if (least.some((n, k) => !n || (k > 0 && limits[k]! > 1 && !l.anyRing && n < 2))) continue;
    const route = checkoutPath(puzzle, 0, CHECKOUT_OPEN, checkoutLookahead(20_000), least);
    if (!route || route === "none") continue;
    if (l.traps ? checkoutTraps(puzzle, route).length < l.traps : !checkoutNothingBlocks(puzzle)) continue;
    return {
      type: "checkout",
      depthRev: 3,
      checkoutRev: CHECKOUT_REV_WEDGES,
      closing: l.closing,
      stages,
      minDarts: least,
      routes: route.map(encodeCheckoutDarts),
      timeLimitMs: CHECKOUT_WEDGES_CLOCK_S * 1000,
      speedFullByS: CHECKOUT_WEDGES_FULL_BY_S,
    };
  }
  throw new Error("Checkout: no round found");
}

