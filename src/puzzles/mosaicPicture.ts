/**
 * Mosaic's picture in full colour (the Logic redesign, 14 Dec 2026; display only). The deal carries only the clues and the
 * picture is a plain filled / empty grid, so the colours are worked out on the phone from the solved grid itself: each
 * connected patch of tiles (touching sides) takes a palette, deep at its foot and light at its top, and which palettes a
 * deal uses comes from its clues, so the same deal colours the same on every phone. Nothing here reads an answer: the
 * grid it is given is the player's own solved board (a win) or the picture the public clues describe (a loss).
 *
 * The palettes are the board's own art, `--mz-pal-<n>-a` (top) and `--mz-pal-<n>-b` (foot) in src/polish-logic/mosaic.css.
 */

export const MOSAIC_PALETTES = 8;

/** A small stable hash of the clues (FNV-1a), so a deal picks its palettes the same way everywhere. */
export function mosaicClueKey(rows: readonly number[][], cols: readonly number[][]): number {
  const text = `${rows.map((r) => r.join(".")).join("/")}|${cols.map((c) => c.join(".")).join("/")}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * One CSS colour per square (null for an empty one): its patch's palette, mixed from the light top to the deep foot by
 * the square's row inside its patch.
 */
export function mosaicColours(filled: readonly boolean[], w: number, h: number, key: number): (string | null)[] {
  const patch = new Int32Array(w * h).fill(-1);
  const patches: { cells: number[]; top: number; foot: number }[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!filled[start] || patch[start] !== -1) continue;
    const id = patches.length;
    const cells: number[] = [];
    const stack = [start];
    patch[start] = id;
    while (stack.length) {
      const c = stack.pop()!;
      cells.push(c);
      const r = Math.floor(c / w);
      const x = c % w;
      for (const [nr, nx] of [[r - 1, x], [r + 1, x], [r, x - 1], [r, x + 1]] as const) {
        if (nr < 0 || nr >= h || nx < 0 || nx >= w) continue;
        const n = nr * w + nx;
        if (filled[n] && patch[n] === -1) {
          patch[n] = id;
          stack.push(n);
        }
      }
    }
    const rows = cells.map((c) => Math.floor(c / w));
    patches.push({ cells, top: Math.min(...rows), foot: Math.max(...rows) });
  }
  // The biggest patch takes the deal's first palette; the rest step round the wheel, so neighbours differ.
  const order = patches.map((_, i) => i).sort((a, b) => patches[b]!.cells.length - patches[a]!.cells.length || a - b);
  const paletteOf = new Map<number, number>();
  order.forEach((id, rank) => paletteOf.set(id, (key + rank * 3) % MOSAIC_PALETTES));
  return Array.from({ length: w * h }, (_, c) => {
    const id = patch[c]!;
    if (id < 0) return null;
    const p = patches[id]!;
    const span = p.foot - p.top;
    const share = span ? (Math.floor(c / w) - p.top) / span : 0.4;
    const light = Math.round(100 - share * 100);
    const k = paletteOf.get(id)!;
    return `color-mix(in oklab, var(--mz-pal-${k}-a) ${light}%, var(--mz-pal-${k}-b))`;
  });
}
