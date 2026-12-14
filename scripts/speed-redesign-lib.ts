/** Shared by speed-redesign-record.ts (run on the base) and speed-redesign-check.ts. */
export interface LegacyEntry {
  game: string;
  level: string;
  seed: number;
  puzzle: unknown;
  answer: string;
  msRemaining: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}

/** A small seeded PRNG (mulberry32), separate from the deal's. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Flash: a seeded tap log (hits from 180 to 600 ms, some misses, some taps on traps and on the dark screen). */
export function flashTaps(puzzle: { flashes: number[]; decoys: { at: number }[] }, seed: number): number[] {
  const r = prng(seed * 31 + 7);
  const taps: number[] = [];
  for (const d of puzzle.decoys) if (r() < 0.25) taps.push(d.at + Math.floor(r() * 300));
  for (const f of puzzle.flashes) {
    if (r() < 0.1) taps.push(f - Math.floor(50 + r() * 900));
    if (r() < 0.12) continue;
    taps.push(f + Math.floor(180 + r() * 420));
  }
  return taps.filter((t) => t >= 0).sort((a, b) => a - b);
}


/** Ascend: a seeded run in order (300 to 1,400 ms a disc, some wrong taps, sometimes stopping short). */
export function ascendTaps(puzzle: { spots: { n: number }[] }, seed: number): { n: number; t: number }[] {
  const r = prng(seed * 17 + 11);
  const order = puzzle.spots.map((s) => s.n);
  const stop = r() < 0.4 ? Math.floor(order.length * (0.3 + r() * 0.6)) : order.length;
  const taps: { n: number; t: number }[] = [];
  let t = 400;
  for (let i = 0; i < stop; i++) {
    t += Math.floor(300 + r() * 1_100);
    if (r() < 0.08) taps.push({ n: order[Math.min(order.length - 1, i + 1)]!, t: t - 120 });
    taps.push({ n: order[i]!, t });
  }
  return taps;
}
