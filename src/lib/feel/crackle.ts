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

/** One strike along a stretch of the frame (w × h) from `seed`: the bolt, 0–2 inward branches, its flicker length. */
export function crackleStrike(seed: number, w: number, h: number): Strike {
  const next = crackleRng(seed);
  const side = Math.floor(next() * 4);
  const horizontal = side === 0 || side === 2;
  const edge = horizontal ? w : h;
  const len = edge * (0.18 + next() * 0.22);
  const start = INSET + next() * Math.max(0, edge - len - INSET * 2);
  const inward = 4 + next() * 6;
  const at = (t: number, inset: number): Pt =>
    side === 0 ? { x: t, y: inset } : side === 1 ? { x: w - inset, y: t } : side === 2 ? { x: w - t, y: h - inset } : { x: inset, y: h - t };
  const main = jagged(at(start, inward), at(start + len, inward + (next() - 0.5) * 6), 0.22, 5, next);
  const lines: Pt[][] = [main];
  const branches = Math.floor(next() * 3);
  for (let i = 0; i < branches; i++) {
    const from = main[Math.floor(main.length * (0.25 + next() * 0.5))]!;
    const reach = 10 + next() * 18;
    const swing = (next() - 0.5) * reach;
    const into =
      side === 0 ? { x: from.x + swing, y: from.y + reach } : side === 1 ? { x: from.x - reach, y: from.y + swing } : side === 2 ? { x: from.x + swing, y: from.y - reach } : { x: from.x + reach, y: from.y + swing };
    lines.push(jagged(from, into, 0.3, 3, next));
  }
  // Every point inside the frame.
  for (const line of lines) for (const p of line) {
    p.x = Math.max(1, Math.min(w - 1, p.x));
    p.y = Math.max(1, Math.min(h - 1, p.y));
  }
  return { lines, ms: 150 + Math.floor(next() * 120) };
}

/** The wait before the next strike, ms: irregular, quicker at the top level. */
export function crackleGap(seed: number, top: boolean): number {
  const next = crackleRng(seed ^ 0x5bd1e995);
  return top ? 70 + Math.floor(next() * 190) : 160 + Math.floor(next() * 300);
}

/** Strikes alive at once at most. */
export const CRACKLE_MAX = 3;
