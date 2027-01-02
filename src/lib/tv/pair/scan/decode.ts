/**
 * Reads the square on a TV's waiting page out of a camera frame (2 Jan 2027, docs/rooms-tv-jan2.md), for the phones whose browser has no reader
 * of its own (iPhone Safari has none). Only what our own squares are: QR versions 1 to 6, byte mode, any error level, upright or turned,
 * seen at an angle. Plain arithmetic on one grey frame, no package. scan-decode is proved in rooms-tv-check.
 */

export interface GreyFrame {
  width: number;
  height: number;
  /** One byte a pixel, 0 dark. */
  grey: Uint8Array | Uint8ClampedArray;
}
interface Point {
  x: number;
  y: number;
}

/** Dark pixels against their own surroundings (a TV's glow and a dim room differ across one frame), by a summed-area table. */
function binarise({ width: w, height: h, grey }: GreyFrame): Uint8Array {
  const sum = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += grey[y * w + x]!;
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1]! + row;
    }
  }
  const r = Math.max(8, Math.round(Math.min(w, h) / 10));
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w, x + r + 1);
      const mean = (sum[y1 * (w + 1) + x1]! - sum[y0 * (w + 1) + x1]! - sum[y1 * (w + 1) + x0]! + sum[y0 * (w + 1) + x0]!) / ((x1 - x0) * (y1 - y0));
      out[y * w + x] = grey[y * w + x]! < mean * 0.92 - 2 ? 1 : 0;
    }
  }
  return out;
}

interface Finder extends Point {
  size: number;
  hits: number;
}

/** Five runs as a finder's are, 1 : 1 : 3 : 1 : 1; the module's size, or 0. */
function finderRuns(a: number, b: number, c: number, d: number, e: number): number {
  const total = a + b + c + d + e;
  if (total < 7) return 0;
  const m = total / 7;
  const off = m * 0.7;
  return Math.abs(a - m) < off && Math.abs(b - m) < off && Math.abs(c - 3 * m) < 3 * off && Math.abs(d - m) < off && Math.abs(e - m) < off ? m : 0;
}

/** From a point in a finder's middle, outwards both ways along (dx, dy): the five runs' middle and module, or null. */
function cross(bits: Uint8Array, w: number, h: number, x: number, y: number, dx: number, dy: number): { at: number; m: number } | null {
  const dark = (k: number): number => {
    const px = x + dx * k;
    const py = y + dy * k;
    return px < 0 || py < 0 || px >= w || py >= h ? -1 : bits[py * w + px]!;
  };
  if (dark(0) !== 1) return null;
  const arm = (dir: 1 | -1): [number, number, number, number] | null => {
    let k = 0;
    const runs: number[] = [];
    for (const want of [1, 0, 1]) {
      const from = k;
      while (dark(k * dir) === want) k++;
      runs.push(k - from);
      if (!runs.at(-1)) return null;
    }
    return [runs[0]!, runs[1]!, runs[2]!, k];
  };
  const back = arm(-1);
  const on = arm(1);
  if (!back || !on) return null;
  const middle = back[0] + on[0] - 1;
  const m = finderRuns(back[2], back[1], middle, on[1], on[2]);
  return m ? { at: (on[0] - back[0]) / 2, m } : null;
}

function findFinders(bits: Uint8Array, w: number, h: number): Finder[] {
  const found: Finder[] = [];
  const step = Math.max(1, Math.floor(h / 400));
  for (let y = 0; y < h; y += step) {
    const runs = [0, 0, 0, 0, 0];
    let colour = 0;
    let run = 0;
    for (let x = 0; x <= w; x++) {
      const bit = x < w ? bits[y * w + x]! : 1 - colour;
      if (bit === colour) {
        run++;
        continue;
      }
      runs.shift();
      runs.push(run);
      // A dark run just ended: are the last five a finder's?
      if (colour === 1 && finderRuns(runs[0]!, runs[1]!, runs[2]!, runs[3]!, runs[4]!)) {
        const cx = Math.round(x - runs[4]! - runs[3]! - runs[2]! / 2);
        const down = cross(bits, w, h, cx, y, 0, 1);
        if (down) {
          const cy = Math.round(y + down.at);
          const over = cross(bits, w, h, cx, cy, 1, 0);
          if (over) {
            const p = { x: cx + over.at + 0.5, y: y + down.at + 0.5, size: (down.m + over.m) / 2 };
            const near = found.find((f) => Math.hypot(f.x - p.x, f.y - p.y) < 3 * f.size);
            if (near) {
              near.x = (near.x * near.hits + p.x) / (near.hits + 1);
              near.y = (near.y * near.hits + p.y) / (near.hits + 1);
              near.size = (near.size * near.hits + p.size) / (near.hits + 1);
              near.hits++;
            } else found.push({ ...p, hits: 1 });
          }
        }
      }
      colour = bit;
      run = 1;
    }
  }
  return found.sort((a, b) => b.hits - a.hits).slice(0, 9);
}

/** Threes that could be one square's corners, likeliest first: two equal arms at a right angle, three finders of a size. */
function threes(found: readonly Finder[]): { tl: Finder; tr: Finder; bl: Finder; miss: number }[] {
  const out: { tl: Finder; tr: Finder; bl: Finder; miss: number }[] = [];
  for (let i = 0; i < found.length; i++)
    for (let j = 0; j < found.length; j++)
      for (let k = j + 1; k < found.length; k++) {
        if (i === j || i === k) continue;
        const [tl, a, b] = [found[i]!, found[j]!, found[k]!];
        const la = Math.hypot(a.x - tl.x, a.y - tl.y);
        const lb = Math.hypot(b.x - tl.x, b.y - tl.y);
        const cos = ((a.x - tl.x) * (b.x - tl.x) + (a.y - tl.y) * (b.y - tl.y)) / (la * lb);
        const sizes = [tl.size, a.size, b.size];
        const spread = Math.max(...sizes) / Math.min(...sizes);
        const arms = Math.max(la, lb) / Math.min(la, lb);
        if (Math.abs(cos) > 0.45 || arms > 1.7 || spread > 1.9 || Math.min(la, lb) < 9 * Math.min(...sizes)) continue;
        const turn = (a.x - tl.x) * (b.y - tl.y) - (a.y - tl.y) * (b.x - tl.x);
        out.push({ tl, tr: turn > 0 ? a : b, bl: turn > 0 ? b : a, miss: Math.abs(cos) + (arms - 1) + (spread - 1) });
      }
  return out.sort((a, b) => a.miss - b.miss).slice(0, 6);
}

/** The plane map taking four module positions to four points of the frame. */
function homography(from: readonly Point[], to: readonly Point[]): ((x: number, y: number) => Point) | null {
  const a: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i]!;
    const { x: u, y: v } = to[i]!;
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(a[r]![c]!) > Math.abs(a[p]![c]!)) p = r;
    if (Math.abs(a[p]![c]!) < 1e-9) return null;
    [a[c], a[p]] = [a[p]!, a[c]!];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = a[r]![c]! / a[c]![c]!;
      for (let k = c; k < 9; k++) a[r]![k]! -= f * a[c]![k]!;
    }
  }
  const h = a.map((row, i) => row[8]! / row[i]!);
  return (x, y) => {
    const d = h[6]! * x + h[7]! * y + 1;
    return { x: (h[0]! * x + h[1]! * y + h[2]!) / d, y: (h[3]! * x + h[4]! * y + h[5]!) / d };
  };
}

type Grid = { n: number; at: (row: number, col: number) => number };

function sample(bits: Uint8Array, w: number, h: number, map: (x: number, y: number) => Point, n: number): Grid {
  const cells = new Uint8Array(n * n);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      let dark = 0;
      for (const [dx, dy] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7]] as const) {
        const p = map(c + dx, r + dy);
        const x = Math.floor(p.x);
        const y = Math.floor(p.y);
        if (x >= 0 && y >= 0 && x < w && y < h && bits[y * w + x]) dark++;
      }
      cells[r * n + c] = dark >= 3 ? 1 : 0;
    }
  return { n, at: (r, c) => cells[r * n + c]! };
}

/* ------------------------------------------------------------------ what the modules say */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const mul = (a: number, b: number): number => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0);
const over = (a: number, b: number): number => (a ? EXP[(LOG[a]! + 255 - LOG[b]!) % 255]! : 0);
const evaluate = (poly: readonly number[], x: number): number => poly.reduce((sum, c) => mul(sum, x) ^ c, 0);

/** Reed-Solomon: mends up to half as many wrong bytes as there are check bytes. False: beyond it. */
function mend(block: number[], check: number): boolean {
  const syndromes = Array.from({ length: check }, (_, i) => evaluate(block, EXP[i]!));
  if (syndromes.every((s) => s === 0)) return true;
  // Berlekamp-Massey, lowest power first.
  let sigma = [1];
  let before = [1];
  let errors = 0;
  let gap = 1;
  let last = 1;
  for (let n = 0; n < check; n++) {
    let d = syndromes[n]!;
    for (let i = 1; i <= errors; i++) d ^= mul(sigma[i] ?? 0, syndromes[n - i]!);
    if (!d) {
      gap++;
      continue;
    }
    const scale = over(d, last);
    const next = sigma.slice();
    before.forEach((c, i) => (next[i + gap] = (next[i + gap] ?? 0) ^ mul(scale, c)));
    for (let i = 0; i < next.length; i++) next[i] ??= 0;
    if (2 * errors <= n) {
      before = sigma;
      errors = n + 1 - errors;
      last = d;
      gap = 1;
    } else gap++;
    sigma = next;
  }
  if (errors * 2 > check) return false;
  const places: number[] = [];
  for (let i = 0; i < block.length; i++) {
    const inverse = EXP[(255 - i) % 255]!;
    if (sigma.reduceRight((sum, c) => mul(sum, inverse) ^ c, 0) === 0) places.push(i);
  }
  if (places.length !== errors) return false;
  const omega = Array.from({ length: check }, (_, i) => sigma.reduce((sum, c, j) => (j <= i ? sum ^ mul(c, syndromes[i - j]!) : sum), 0));
  for (const place of places) {
    const x = EXP[place]!;
    const inverse = EXP[(255 - place) % 255]!;
    const top = omega.reduceRight((sum, c) => mul(sum, inverse) ^ c, 0);
    let bottom = 0;
    for (let i = 1; i < sigma.length; i += 2) bottom ^= mul(sigma[i]!, EXP[(LOG[inverse]! * (i - 1)) % 255]!);
    if (!bottom) return false;
    block[block.length - 1 - place]! ^= mul(x, over(top, bottom));
  }
  return Array.from({ length: check }, (_, i) => evaluate(block, EXP[i]!)).every((s) => s === 0);
}

/** Check bytes a block and blocks, by version (1 to 6) and error level (the format's own order: M, L, H, Q). */
const BLOCKS: readonly (readonly (readonly [number, number])[])[] = [
  [[10, 1], [7, 1], [17, 1], [13, 1]],
  [[16, 1], [10, 1], [28, 1], [22, 1]],
  [[26, 1], [15, 1], [22, 2], [18, 2]],
  [[18, 2], [20, 1], [16, 4], [26, 2]],
  [[24, 2], [26, 1], [22, 4], [18, 4]],
  [[16, 4], [18, 2], [28, 4], [24, 4]],
];
const BYTES = [26, 44, 70, 100, 134, 172];

const FORMATS = Array.from({ length: 32 }, (_, data) => {
  let rest = data << 10;
  for (let bit = 14; bit >= 10; bit--) if (rest & (1 << bit)) rest ^= 0x537 << (bit - 10);
  return ((data << 10) | rest) ^ 0x5412;
});
const ones = (n: number): number => {
  let count = 0;
  for (let v = n; v; v &= v - 1) count++;
  return count;
};

const MASKS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** The bytes a sampled square holds, as text; null when they don't add up. */
function read(grid: Grid): string | null {
  const { n, at } = grid;
  const version = (n - 17) / 4;
  let first = 0;
  let second = 0;
  for (let i = 0; i < 15; i++) {
    // Written twice, most significant first: round the top left, and split between the other two corners.
    const [r, c] = i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8];
    first = (first << 1) | at(r, c);
    const [r2, c2] = i < 7 ? [n - 1 - i, 8] : [8, n - 15 + i];
    second = (second << 1) | at(r2, c2);
  }
  let format = -1;
  let best = 4;
  FORMATS.forEach((f, i) => {
    const miss = Math.min(ones(f ^ first), ones(f ^ second));
    if (miss < best) [best, format] = [miss, i];
  });
  if (format < 0) return null;
  const mask = MASKS[format & 7]!;
  const [check, blocks] = BLOCKS[version - 1]![format >> 3]!;
  const centre = n - 7;
  const fixed = (r: number, c: number): boolean =>
    (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (version > 1 && Math.abs(r - centre) <= 2 && Math.abs(c - centre) <= 2);
  const bytes: number[] = [];
  let byte = 0;
  let bits = 0;
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let k = 0; k < n; k++) {
      const r = up ? n - 1 - k : k;
      for (const c of [right, right - 1]) {
        if (fixed(r, c)) continue;
        byte = (byte << 1) | (at(r, c) ^ (mask(r, c) ? 1 : 0));
        if (++bits === 8) {
          bytes.push(byte);
          byte = 0;
          bits = 0;
        }
      }
    }
  }
  const total = BYTES[version - 1]!;
  if (bytes.length < total) return null;
  // The blocks are dealt out a byte each in turn; the later ones may be a byte longer.
  const short = Math.floor(total / blocks) - check;
  const longFrom = blocks - (total % blocks);
  const dealt: number[][] = Array.from({ length: blocks }, () => []);
  let next = 0;
  for (let i = 0; i <= short; i++) for (let b = 0; b < blocks; b++) if (i < short || b >= longFrom) dealt[b]!.push(bytes[next++]!);
  for (let i = 0; i < check; i++) for (let b = 0; b < blocks; b++) dealt[b]!.push(bytes[next++]!);
  const data: number[] = [];
  for (const block of dealt) {
    if (!mend(block, check)) return null;
    data.push(...block.slice(0, block.length - check));
  }
  // Byte mode only (0100), its length in one byte at these versions.
  if (data[0]! >> 4 !== 4) return null;
  const length = ((data[0]! & 15) << 4) | (data[1]! >> 4);
  if (length + 2 > data.length) return null;
  let text = "";
  for (let i = 0; i < length; i++) text += String.fromCharCode(((data[i + 1]! & 15) << 4) | (data[i + 2]! >> 4));
  return text;
}

/** How well the ring and dot of the fourth corner's small mark sit at a module position (25 when exactly). */
function markFit(bits: Uint8Array, w: number, h: number, map: (x: number, y: number) => Point, cx: number, cy: number): number {
  let fit = 0;
  for (let r = -2; r <= 2; r++)
    for (let c = -2; c <= 2; c++) {
      const p = map(cx + c, cy + r);
      const x = Math.floor(p.x);
      const y = Math.floor(p.y);
      const dark = x >= 0 && y >= 0 && x < w && y < h ? bits[y * w + x]! : -1;
      const ring = Math.max(Math.abs(r), Math.abs(c));
      if (dark === (ring === 1 ? 0 : 1)) fit++;
    }
  return fit;
}

/** The text in the frame's square, or null: none there, or none that adds up (the next frame will do). */
export function decodeSquare(frame: GreyFrame): string | null {
  const { width: w, height: h } = frame;
  const bits = binarise(frame);
  for (const { tl, tr, bl } of threes(findFinders(bits, w, h))) {
    const across = Math.hypot(tr.x - tl.x, tr.y - tl.y);
    const down = Math.hypot(bl.x - tl.x, bl.y - tl.y);
    // A turned square's runs measure long by up to the diagonal, so its size says the version only roughly: try the likeliest first.
    const size = (tl.size + tr.size + bl.size) / 3;
    const guess = ((across + down) / 2 / size + 7 - 17) / 4;
    const versions = [1, 2, 3, 4, 5, 6].sort((a, b) => Math.abs(a - guess) - Math.abs(b - guess)).slice(0, 4);
    for (const version of versions) {
      const n = 17 + 4 * version;
      const far = { x: tr.x + bl.x - tl.x, y: tr.y + bl.y - tl.y };
      const corners = [{ x: 3.5, y: 3.5 }, { x: n - 3.5, y: 3.5 }, { x: 3.5, y: n - 3.5 }];
      const flat = homography([...corners, { x: n - 3.5, y: n - 3.5 }], [tl, tr, bl, far]);
      if (!flat) continue;
      const maps = [flat];
      if (version > 1) {
        // The fourth corner's mark, looked for about where a flat square would have it: that gives the angle.
        let at = { fit: 0, x: 0, y: 0 };
        for (let dy = -5; dy <= 5; dy += 0.25)
          for (let dx = -5; dx <= 5; dx += 0.25) {
            const fit = markFit(bits, w, h, flat, n - 6.5 + dx, n - 6.5 + dy) - (Math.abs(dx) + Math.abs(dy)) * 0.15;
            if (fit > at.fit) at = { fit, x: n - 6.5 + dx, y: n - 6.5 + dy };
          }
        const angled = at.fit > 18 ? homography([...corners, { x: n - 6.5, y: n - 6.5 }], [tl, tr, bl, flat(at.x, at.y)]) : null;
        if (angled) maps.unshift(angled);
      }
      for (const map of maps) {
        const text = read(sample(bits, w, h, map, n));
        if (text !== null) return text;
      }
    }
  }
  return null;
}
