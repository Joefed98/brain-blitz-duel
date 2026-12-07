/**
 * A small QR reader for the checks (tv-check, 5 Dec 2026): reads the code the TV draws back from its own SVG path, so the
 * check proves the drawn code (not the encoder's say-so) carries the room's link. Versions 1 to 3 at error correction M
 * (one block, no interleaving), byte mode: what a room link needs. Each of the eight masks is tried; a reading counts only
 * if it is byte mode, its length fits and the rest is the standard padding (0xEC, 0x11), so exactly one mask reads.
 */
const DATA_M: Record<number, number> = { 1: 16, 2: 28, 3: 44 };

/** The dark modules from the path's runs (`M{x} {y}h{n}v1h-{n}z`), the quiet zone taken off. */
export function qrMatrixFromPath(d: string, size: number, quiet = 4): boolean[][] {
  const n = size - 2 * quiet;
  const m = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (const run of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    const x = Number(run[1]) - quiet;
    const y = Number(run[2]) - quiet;
    for (let i = 0; i < Number(run[3]); i++) m[y]![x + i] = true;
  }
  return m;
}

const MASKS: ((i: number, j: number) => boolean)[] = [
  (i, j) => (i + j) % 2 === 0,
  (i) => i % 2 === 0,
  (_, j) => j % 3 === 0,
  (i, j) => (i + j) % 3 === 0,
  (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0,
  (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0,
];

/** The finder patterns are where they belong (a 7 × 7 ring round a 3 × 3 core at three corners). */
export function qrFindersOk(m: boolean[][]): boolean {
  const n = m.length;
  const finder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 7; c++) {
        const ring = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (m[r0 + r]![c0 + c] !== (ring || core)) return false;
      }
    return true;
  };
  return finder(0, 0) && finder(0, n - 7) && finder(n - 7, 0);
}

/** Every text the code reads as under some mask (a well-formed code: exactly one). */
export function qrReadings(m: boolean[][]): string[] {
  const n = m.length;
  const version = (n - 17) / 4;
  const dataWords = DATA_M[version];
  if (!dataWords) return [];
  const fn = (r: number, c: number) =>
    (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (version >= 2 && Math.abs(r - (n - 7)) <= 2 && Math.abs(c - (n - 7)) <= 2);
  const out: string[] = [];
  for (const mask of MASKS) {
    const bits: number[] = [];
    let up = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let k = 0; k < n; k++) {
        const r = up ? n - 1 - k : k;
        for (const c of [col, col - 1]) if (!fn(r, c)) bits.push((m[r]![c] ? 1 : 0) ^ (mask(r, c) ? 1 : 0));
      }
      up = !up;
    }
    const bytes = Array.from({ length: dataWords }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0));
    const stream = bytes.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
    const read = (at: number, len: number) => stream.slice(at, at + len).reduce((a, b) => a * 2 + b, 0);
    if (read(0, 4) !== 0b0100) continue;
    const len = read(4, 8);
    if (12 + len * 8 + 4 > dataWords * 8) continue;
    const text = new Uint8Array(Array.from({ length: len }, (_, i) => read(12 + i * 8, 8)));
    if (read(12 + len * 8, 4) !== 0) continue;
    const padFrom = Math.ceil((12 + len * 8 + 4) / 8);
    if (!bytes.slice(padFrom).every((b, i) => b === (i % 2 === 0 ? 0xec : 0x11))) continue;
    out.push(new TextDecoder().decode(text));
  }
  return out;
}
