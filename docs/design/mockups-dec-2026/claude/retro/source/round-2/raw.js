// Gold Rush's four pickups as raw finds, for Joe's A / B: the same four colours, each still in the ground it formed in.
import { clamp, hash, lerp, mix, noise, ramp } from "../kit.js";
const STONE = ["#1C1218", "#3E2C34", "#6A5054", "#9C7E78", "#CDB2A2"];
const n1 = noise(41);
/** Chipped, not polished: a height for every pixel, cut into small uneven planes, lit from the upper left. */
class Find {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Float32Array(w * h * 4); }
  px(x, y, v) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const k = (y * this.w + x) * 4; this.d.set([v[0], v[1], v[2], 1], k); }
  /** `f(x, y)`: height, or a negative number outside. */
  solid(f, tone, dark, { chip = 0.5, size = 3.4, seed = 1, edge = true, lift = 0 } = {}) {
    const H = (x, y) => { const v = f(x, y); if (v < 0) return v; let b = 9, id = 0; const i = Math.floor(x / size), j = Math.floor(y / size); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = (i + p + hash(i + p, j + q, seed)) * size, cy = (j + q + hash(i + p, j + q, seed + 7)) * size, d = Math.hypot(x - cx, y - cy); if (d < b) { b = d; id = hash(i + p, j + q, seed + 3) + (x - cx) * (hash(i + p, j + q, seed + 4) - 0.5) * 0.5 + (y - cy) * (hash(i + p, j + q, seed + 5) - 0.5) * 0.5; } } return v + chip * id * 2; };
    const inn = (x, y) => f(x, y) >= 0; if (edge) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!inn(x + 0.5, y + 0.5) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inn(x + 0.5 + a, y + 0.5 + b))) this.px(x, y, mix(dark, dark, 0));
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const X = x + 0.5, Y = y + 0.5; if (!inn(X, Y)) continue; const at = (a, b) => { const v = H(a, b); return v < 0 ? -0.6 : v; }, gx = (at(X + 1, Y) - at(X - 1, Y)) / 2, gy = (at(X, Y + 1) - at(X, Y - 1)) / 2, m = Math.hypot(gx, gy, 1.15), l = clamp((gx * 0.62 + gy * 0.72 + 0.58) / m + 0.06 + lift + (n1(x / 2.3 + seed, y / 2.3) - 0.5) * 0.16); this.px(x, y, ramp(tone, l)); }
    return this;
  }
  lumps(L, tone, dark, o) { return this.solid((x, y) => { let s = -1; for (const [a, b, r, q = 1] of L) { const d = 1 - ((x - a) / r) ** 2 - ((y - b) / (r * q)) ** 2; if (d > 0) s = Math.max(s, Math.sqrt(d) * Math.min(r, 5)); } return s; }, tone, dark, o); }
  /** An uncut crystal: a rough six-sided bar from its root (x0, y0) to its broken tip. */
  bar(x0, y0, x1, y1, r, tone, dark, o = {}) {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; return this.solid((x, y) => { const t = (x - x0) * ux + (y - y0) * uy, s = -(x - x0) * uy + (y - y0) * ux, end = L - t - Math.abs(s - r * 0.25) * 0.8; if (t < 0 || end < 0) return -1; const w = r * (1 + 0.1 * Math.sin(t * 1.4)) - Math.abs(s); return w < 0 ? -1 : 0.6 + Math.min(w, r * 0.55) * 1.5 + Math.min(end, 2) * 0.4; }, tone, dark, { chip: 0.22, size: 3, ...o });
  }
  glint(x, y, r) { for (let i = -r; i <= r; i++) { this.px(x + i, y, [255, 255, 255]); this.px(x, y + i, [255, 255, 255]); } if (r > 1) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const k = ((y + b) * this.w + x + a) * 4; if (this.d[k + 3]) for (let q = 0; q < 3; q++) this.d[k + q] = lerp(this.d[k + q], 255, 0.55); } return this; }
  /** A rough many-sided lump: `P` its corners, higher towards the middle. */
  chunk(P, tone, dark, o) { return this.solid((x, y) => { let m = 9; for (let i = 0; i < P.length; i++) { const [a, b] = P[i], [p, q] = P[(i + 1) % P.length], L = Math.hypot(p - a, q - b); m = Math.min(m, ((p - a) * (y - b) - (q - b) * (x - a)) / L); } return m < 0 ? -1 : Math.min(m, 4) * 0.9; }, tone, dark, o); }
  /** The ground still gripping it: a few uneven slabs of the wall, never a neat row. */
  bed(L, seed = 5) { L.forEach((P, i) => this.chunk(P, STONE, "#120A10", { chip: 0.7, size: 4, seed: seed + i })); return this; }
}
export const RAW = {
  // rough green ore: one squat, chipped slab with veins of plain stone through it
  1: new Find(27, 23).chunk([[1.6, 20], [4.4, 5.4], [13.6, 1.2], [25.4, 9.6], [22.4, 21.4]], ["#02301C", "#077040", "#14BE6C", "#5CF7A2", "#DFFFEC"], "#021A10", { chip: 1.3, size: 6.6, seed: 6, lift: -0.1 }).bed([[[16.6, 3.4], [19.6, 5.6], [14.6, 11], [13.4, 17.4], [10.6, 17], [11.6, 10]], [[0.6, 15.6], [6, 13.6], [10.6, 17.4], [9.6, 22.4], [2, 22]], [[19, 17], [24.4, 14.6], [26.4, 19], [23, 22.4], [17.6, 22]]], 5).glint(8, 7, 2).glint(20, 11, 1),
  // blue crystal, uncut: a fan of rough bars out of the rock
  2: new Find(28, 28).bar(10, 24, 3.4, 9, 3.2, ["#052C4E", "#0C78A8", "#22C8EE", "#8CF4FF", "#F4FFFF"], "#021628", { seed: 9, lift: -0.05 }).bar(18, 24, 25, 10.6, 3.2, ["#052C4E", "#0A6A9C", "#1CB8E4", "#7CEEFF", "#F4FFFF"], "#021628", { seed: 12, lift: -0.08 }).bar(14, 26, 13.4, 1.4, 4.6, ["#063A60", "#1088BC", "#2FDCFA", "#A6F8FF", "#FFFFFF"], "#021628", { seed: 15 }).bed([[[3, 21], [9, 19.4], [14.4, 23], [13, 27.4], [4, 27]], [[14.6, 24.4], [20, 20.6], [25.6, 23], [24, 27.4], [14, 27.6]]], 8).glint(12, 9, 2).glint(5, 14, 1),
  // a broken geode: a shell of dull stone, packed with raw pink crystal
  3: (() => { const f = new Find(32, 27), T = ["#5A0430", "#C01C66", "#FF3F8A", "#FF8ABB", "#FFF0F8"], D = "#30021A"; f.chunk([[1.6, 11], [7, 4], [15, 1.6], [25, 3.4], [30.6, 10.6], [29, 19], [21, 25.4], [9, 25], [2.6, 19]], STONE, "#120A10", { chip: 0.9, size: 4.4, seed: 21 }); f.lumps([[16, 13, 12, 0.78]], ["#3A0220", "#8A0F4C", "#C41E6C", "#E8488C", "#FF7CB2"], "#2A0216", { chip: 0.8, seed: 23 }); f.bar(8.6, 19, 7.4, 6.4, 3.2, T, D, { seed: 24, lift: -0.04 }).bar(23.6, 19, 25, 6.8, 3.2, T, D, { seed: 25, lift: -0.08 }).bar(16.2, 22, 16, 2.4, 4.4, T, D, { seed: 28 }); f.bed([[[2, 17], [8, 16.4], [14, 20.6], [12.6, 26], [6, 24.6]], [[13.6, 22], [20, 19.6], [26.6, 16.4], [30, 17.6], [25, 24.4], [14, 26.2]]], 13); return f.glint(15, 9, 2).glint(24, 11, 1); })(),
  // the most valuable: one great gold nugget, larger than its own cell
  4: new Find(38, 32).lumps([[12, 17, 9.8, 0.94], [22, 11.6, 9.8, 0.94], [28, 19, 8.4, 0.96], [18, 21, 9.4, 0.88], [13.4, 9, 5.4, 0.9]], ["#6A2E02", "#C47206", "#FFBA18", "#FFE266", "#FFFDE0"], "#3A1802", { chip: 1.1, size: 5.4, seed: 31, lift: 0 }).bed([[[1.6, 21], [7, 19.6], [12.6, 24.6], [11, 30.4], [3, 29]], [[24, 27], [30, 21.8], [36, 22], [36.4, 27.4], [31, 30.6], [24, 30.8]]], 17).glint(17, 8, 3).glint(29, 14, 1).glint(9, 13, 1),
};
