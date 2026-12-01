/**
 * The one crackle for the whole app (lane C; the edges, the combo callouts and stage 4's Lightning tier word): real
 * electricity, not a regular zig-zag. Since 30 Nov 2026 (Joe) it matches the approved Championship trophy's crackle
 * (public/identity/trophies/championship.webp): fine, jagged and branching, with a bright core. A strike is a thin line
 * of short, sharply turning segments (midpoint displacement, CRACKLE_LOOK.depth halvings, each pushing the midpoint
 * sideways by up to CRACKLE_LOOK.rough of its span), with forks off it and sub-forks off those (two levels,
 * `forkTree`); it flickers briefly and is gone, and a new one is drawn somewhere else. Drawn as a near-white core in a
 * tight glow (feel.css .feel-strike-*). Display only; its own small PRNG (never a sim's), so the same seed draws the
 * same strike.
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

/**
 * The look, matched to the Championship trophy's crackle: the main bolt's halvings and roughness (short 2–4 px
 * segments that turn sharply), a fork's own, and the sub-forks a fork may sprout (two levels, each shorter).
 */
export const CRACKLE_LOOK = {
  depth: 7,
  rough: 0.3,
  forkDepth: 4,
  forkRough: 0.36,
  /** Each fork sprouts up to this many sub-forks, each with this chance, at this share of its length. */
  subForks: 2,
  subChance: 0.6,
  subReach: [0.3, 0.55] as [number, number],
} as const;

/**
 * Forks off `line` towards `dir` (a unit vector into the space the strike may use): `count` tries at `chance`, each
 * `reach` px long and jagged, and each sprouting sub-forks (CRACKLE_LOOK) one level down. Points are not clamped here.
 */
export function forkTree(line: Pt[], dir: Pt, count: number, chance: number, reach: [number, number], next: () => number, level = 0): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i < count; i++) {
    if (next() >= chance) continue;
    const from = line[Math.floor(line.length * (0.12 + next() * 0.76))]!;
    const len = pick(reach, next());
    // Off at an angle to `dir` (forks leave the bolt slanting, never straight back).
    const swing = (next() - 0.5) * 1.3;
    const dx = dir.x * Math.cos(swing) - dir.y * Math.sin(swing);
    const dy = dir.x * Math.sin(swing) + dir.y * Math.cos(swing);
    const fork = jagged(from, { x: from.x + dx * len, y: from.y + dy * len }, CRACKLE_LOOK.forkRough, Math.max(2, CRACKLE_LOOK.forkDepth - level), next);
    out.push(fork);
    if (level < 1) {
      const sub: [number, number] = [len * CRACKLE_LOOK.subReach[0], len * CRACKLE_LOOK.subReach[1]];
      out.push(...forkTree(fork, { x: dx, y: dy }, CRACKLE_LOOK.subForks, CRACKLE_LOOK.subChance, sub, next, level + 1));
    }
  }
  return out;
}

/** The inside of the frame a strike stays in: `inset` px from each edge. */
const INSET = 6;

/**
 * The band at the screen's edge a strike lives in (Joe, 30 Nov 2026): every point of a strike, its bolt, forks and
 * sub-forks, at most this far in from its edge, px, so it never sits over a game's playable pieces. Forks lean along
 * the edge, and every point passes through one soft limit (`bandDepth`), the same for the whole strike, so a fork stays
 * joined to its bolt. The crackle round a word (crackleSparks) is not an edge strike and keeps its reach.
 */
export const EDGE_BAND = 16;
/** Depths up to this are kept as they are; deeper ones ease towards EDGE_BAND without reaching past it. */
const BAND_KNEE = 9;
/** A point's depth `d` (px in from its edge) inside the band: unchanged to the knee, then eased, never past EDGE_BAND. */
export function bandDepth(d: number): number {
  if (d <= BAND_KNEE) return d;
  const room = EDGE_BAND - BAND_KNEE;
  return BAND_KNEE + room * (1 - Math.exp(-(d - BAND_KNEE) / room));
}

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
  // 30 Nov 2026 (the trophy's crackle): more, shorter forks, each with its own sub-forks.
  overload: { reach: [0.3, 0.5], inward: [5, 12], branchChance: 0.7, branchesMax: 3, branchReach: [10, 24], ms: [170, 280], gap: [130, 300], max: 3 },
  lightning: { reach: [0.42, 0.66], inward: [6, 16], branchChance: 0.8, branchesMax: 5, branchReach: [14, 34], ms: [200, 320], gap: [55, 150], max: 4 },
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
    // Over the header the main bolt stays flatter (its turns kept small), so the header reads through.
    const main = jagged(at(start, inward), at(start + len, top ? inward : inward + (next() - 0.5) * 10), top ? 0.06 : CRACKLE_LOOK.rough, CRACKLE_LOOK.depth, next);
    const lines: Pt[][] = [main];
    const into: Pt = side === 0 ? { x: 0, y: 1 } : side === 1 ? { x: -1, y: 0 } : side === 2 ? { x: 0, y: -1 } : { x: 1, y: 0 };
    const along: Pt = horizontal ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const reach: [number, number] = side === 0 ? [Math.min(step.branchReach[0], TOP_BRANCH_MAX), Math.min(step.branchReach[1], TOP_BRANCH_MAX)] : step.branchReach;
    // Forks lean along the edge, half each way, slanting a little inward, so they branch in the band, not across the board.
    const lean = (s: number): Pt => {
      const x = along.x * s + into.x * 0.45;
      const y = along.y * s + into.y * 0.45;
      const n = Math.hypot(x, y);
      return { x: x / n, y: y / n };
    };
    const half = Math.ceil(step.branchesMax / 2);
    lines.push(...forkTree(main, lean(1), half, step.branchChance, reach, next), ...forkTree(main, lean(-1), step.branchesMax - half, step.branchChance, reach, next));
    for (const line of lines)
      for (const p of line) {
        // Every point into the band at its edge (one rule for the whole strike), then onto the screen.
        if (side === 0) p.y = bandDepth(p.y);
        else if (side === 1) p.x = w - bandDepth(w - p.x);
        else if (side === 2) p.y = h - bandDepth(h - p.y);
        else p.x = bandDepth(p.x);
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

/**
 * Short branching bolts crackling off a box's outline (the Lightning-tier callout's letters, Joe 30 Nov 2026): `count`
 * bolts from points on the box's edge, each leaving outward at a slant, `reach` px long, with forks and sub-forks. The
 * same look as the edge's strikes (CRACKLE_LOOK). Lines in the box's own pixels (the box's top left is 0, 0).
 */
export function crackleSparks(seed: number, w: number, h: number, count: number, reach: [number, number]): Pt[][] {
  const next = crackleRng(seed);
  const out: Pt[][] = [];
  for (let i = 0; i < count; i++) {
    // A point on the outline, most often on the long sides (the letters' tops and feet), and its outward normal.
    const t = next();
    const side = t < 0.36 ? 0 : t < 0.72 ? 2 : t < 0.86 ? 1 : 3;
    // Along the top, only the outer thirds: the multiplier's label sits over the middle and is never crossed.
    const v = next();
    const u = side === 0 ? (v < 0.5 ? 0.06 + v * 0.48 : 0.7 + (v - 0.5) * 0.48) : 0.08 + v * 0.84;
    const from: Pt = side === 0 ? { x: u * w, y: 0 } : side === 2 ? { x: u * w, y: h } : side === 1 ? { x: w, y: u * h } : { x: 0, y: u * h };
    const normal: Pt = side === 0 ? { x: 0, y: -1 } : side === 2 ? { x: 0, y: 1 } : side === 1 ? { x: 1, y: 0 } : { x: -1, y: 0 };
    const len = pick(reach, next());
    const swing = (next() - 0.5) * 1.1;
    const dx = normal.x * Math.cos(swing) - normal.y * Math.sin(swing);
    const dy = normal.x * Math.sin(swing) + normal.y * Math.cos(swing);
    const bolt = jagged(from, { x: from.x + dx * len, y: from.y + dy * len }, CRACKLE_LOOK.rough, CRACKLE_LOOK.forkDepth + 1, next);
    out.push(bolt, ...forkTree(bolt, { x: dx, y: dy }, 2, 0.65, [len * 0.3, len * 0.6], next, 1));
  }
  return out;
}
