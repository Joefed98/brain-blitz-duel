/**
 * The charging frame's crackle (PR C2, Joe's review of 29 Nov 2026): real electricity in the bolt motif's style, not a
 * regular zig-zag. A strike is a thin, jagged, irregular line along a stretch of the frame's edge (midpoint
 * displacement: each halving pushes the midpoint sideways by a random share of its span, smaller each time), with a
 * branch or two forking inward; it flickers briefly and is gone, and a new one is drawn somewhere else. Display only;
 * its own small PRNG (never a sim's), so the same seed draws the same strike.
 */

export type Pt = { x: number; y: number };

export interface Strike {
  /** The main bolt and its branches, each a list of points. */
  lines: Pt[][];
  /** How long it flickers, ms. */
  ms: number;
}

/** A small fixed PRNG (mulberry32). */
export function crackleRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A jagged line from a to b: `depth` halvings, each midpoint pushed sideways by up to `rough` of its span. */
export function jagged(a: Pt, b: Pt, rough: number, depth: number, next: () => number): Pt[] {
  let pts = [a, b];
  for (let d = 0; d < depth; d++) {
    const out: Pt[] = [pts[0]!];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1]!;
      const q = pts[i]!;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const push = (next() * 2 - 1) * rough * len;
      const along = 0.35 + next() * 0.3; // the kink's place along the span, uneven
      out.push({ x: p.x + dx * along - (dy / len) * push, y: p.y + dy * along + (dx / len) * push }, q);
    }
    pts = out;
  }
  return pts;
}

/** The inside of the frame a strike stays in: `inset` px from each edge. */
const INSET = 6;

/** On the top edge (over the game header): how far in a strike and its forks may run, px. */
export const TOP_INWARD_MAX = 7;
export const TOP_BRANCH_MAX = 12;

/** A box (in the frame's own pixels) a strike keeps clear of: the callout word. */
export type Keep = { x: number; y: number; w: number; h: number };

/** The two steps (Joe, 29 Nov 2026): ×12 strikes are bigger, reach further, fork more and come more often than ×8. */
export interface CrackleStep {
  /** A strike's length along its edge, as a share of the edge: [from, to]. */
  reach: [number, number];
  /** How far in from the edge it runs, px: [from, to]. */
  inward: [number, number];
  /** The chance of each of up to `branchesMax` forks. */
  branchChance: number;
  branchesMax: number;
  /** A fork's length, px: [from, to]. */
  branchReach: [number, number];
  /** How long a strike flickers, ms: [from, to]. */
  ms: [number, number];
  /** The wait before the next strike, ms: [from, to]. */
  gap: [number, number];
  /** Strikes alive at once at most. */
  max: number;
}

export const CRACKLE_STEPS: Readonly<{ overload: CrackleStep; lightning: CrackleStep }> = {
  overload: { reach: [0.3, 0.5], inward: [5, 12], branchChance: 0.6, branchesMax: 2, branchReach: [14, 30], ms: [170, 280], gap: [130, 300], max: 3 },
  lightning: { reach: [0.42, 0.66], inward: [6, 16], branchChance: 0.8, branchesMax: 3, branchReach: [20, 44], ms: [200, 320], gap: [55, 150], max: 4 },
};

/** Strikes alive at once at most (the top step's). */
export const CRACKLE_MAX = CRACKLE_STEPS.lightning.max;

const pick = (r: [number, number], t: number) => r[0] + (r[1] - r[0]) * t;

/**
 * The next edge: any of the four but `prev` (never the same edge twice in a row), chosen from `seed`. 0 is the top
 * (just below the game's scoreboard rows, the frame being inset below them), 1 the right, 2 the bottom, 3 the left.
 */
export function crackleSide(seed: number, prev: number | null): number {
  const next = crackleRng(seed ^ 0x2c1b3c6d);
  if (prev === null) return Math.floor(next() * 4);
  return (prev + 1 + Math.floor(next() * 3)) % 4;
}

const overlaps = (line: Pt[], keep: Keep | null, pad: number) =>
  !!keep && line.some((p) => p.x > keep.x - pad && p.x < keep.x + keep.w + pad && p.y > keep.y - pad && p.y < keep.y + keep.h + pad);

/**
 * One strike on `side` of the frame (w × h) from `seed`, at a random spot along that edge: the bolt, its forks inward,
 * its flicker length. It keeps clear of `keep` (the callout word): a spot that would cross it is tried again further
 * along, and a strike that still would is cut back to the part before it.
 */
export function crackleStrike(seed: number, w: number, h: number, side = 0, step: CrackleStep = CRACKLE_STEPS.overload, keep: Keep | null = null): Strike {
  const next = crackleRng(seed);
  const horizontal = side === 0 || side === 2;
  const edge = horizontal ? w : h;
  const at = (t: number, inset: number): Pt =>
    side === 0 ? { x: t, y: inset } : side === 1 ? { x: w - inset, y: t } : side === 2 ? { x: w - t, y: h - inset } : { x: inset, y: h - t };
  const build = (): Pt[][] => {
    const len = edge * pick(step.reach, next());
    const start = INSET + next() * Math.max(0, edge - len - INSET * 2);
    // The top edge runs over the game header (PR C6): its strikes keep to the very edge, so the header reads through.
    const inward = Math.min(side === 0 ? TOP_INWARD_MAX : Infinity, pick(step.inward, next()));
    const top = side === 0;
    const main = jagged(at(start, inward), at(start + len, top ? inward : inward + (next() - 0.5) * 10), top ? 0.06 : 0.24, 5, next);
    const lines: Pt[][] = [main];
    for (let i = 0; i < step.branchesMax; i++) {
      if (next() >= step.branchChance) continue;
      const from = main[Math.floor(main.length * (0.15 + next() * 0.7))]!;
      const reach = Math.min(side === 0 ? TOP_BRANCH_MAX : Infinity, pick(step.branchReach, next()));
      const swing = (next() - 0.5) * reach;
      const into =
        side === 0 ? { x: from.x + swing, y: from.y + reach } : side === 1 ? { x: from.x - reach, y: from.y + swing } : side === 2 ? { x: from.x + swing, y: from.y - reach } : { x: from.x + reach, y: from.y + swing };
      lines.push(jagged(from, into, 0.32, 3, next));
    }
    for (const line of lines)
      for (const p of line) {
        p.x = Math.max(1, Math.min(w - 1, p.x));
        p.y = Math.max(1, Math.min(top ? TOP_INWARD_MAX + TOP_BRANCH_MAX : h - 1, p.y));
      }
    return lines;
  };
  let lines = build();
  for (let tries = 0; tries < 6 && lines.some((l) => overlaps(l, keep, 6)); tries++) lines = build();
  // Still crossing the word: keep each line only up to its first point near it (and drop forks that start there).
  if (lines.some((l) => overlaps(l, keep, 6))) {
    lines = lines
      .map((l) => {
        const cut = l.findIndex((p) => overlaps([p], keep, 6));
        return cut < 0 ? l : l.slice(0, cut);
      })
      .filter((l) => l.length >= 2);
  }
  return { lines, ms: Math.round(pick(step.ms, next())) };
}

/** The wait before the next strike, ms: irregular, by the step. */
export function crackleGap(seed: number, step: CrackleStep = CRACKLE_STEPS.overload): number {
  const next = crackleRng(seed ^ 0x5bd1e995);
  return Math.round(pick(step.gap, next()));
}
