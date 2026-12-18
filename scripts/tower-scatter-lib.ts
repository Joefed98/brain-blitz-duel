/**
 * Hanoi's scattered start (towerRev 2): the full search over every spread of n rings on four posts, for the scripts
 * and checks only (twelve rings is 4^12 = 16.7 million spreads, several seconds; the app's own table stops at ten,
 * src/lib/duel/towerScatterSolve.ts). Codes as there: the gold post is 0, two bits a ring, ring 1 lowest.
 */
export function fullScatterTable(n: number): Uint8Array {
  const size = 4 ** n;
  const dist = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  const top = new Int8Array(4);
  dist[0] = 0;
  let head = 0;
  let tail = 1;
  while (head < tail) {
    const code = queue[head++]!;
    const next = dist[code]! + 1;
    top[0] = top[1] = top[2] = top[3] = 0;
    let c = code;
    for (let d = 1; d <= n; d++) {
      const p = c & 3;
      if (top[p] === 0) top[p] = d;
      c >>>= 2;
    }
    for (let from = 0; from < 4; from++) {
      const disc = top[from]!;
      if (!disc) continue;
      const step = 2 ** (2 * (disc - 1));
      for (let to = 0; to < 4; to++) {
        if (to === from) continue;
        const onTop = top[to]!;
        if (onTop && onTop < disc) continue;
        const moved = code + (to - from) * step;
        if (dist[moved] !== 255) continue;
        dist[moved] = next;
        queue[tail++] = moved;
      }
    }
  }
  return dist;
}

/** A small seeded PRNG (mulberry32) for the scripts. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
