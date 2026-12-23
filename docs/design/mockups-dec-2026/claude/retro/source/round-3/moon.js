// Touchdown's moon: the pixel landscape from the first Claude trial (claude-trial/touchdown), without its planet. One art pixel is 1.5 px.
import { TAU, clamp, cv, lerp, rgb, rng, smooth } from "../kit.js";
export const PX = 1.5;
const R = (...c) => c.map(rgb), B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((v) => (v + 0.5) / 64);
const fbm = (() => {
  const r = rng(14), P = new Uint16Array(512), GX = new Float32Array(256), GY = new Float32Array(256); for (let i = 0; i < 256; i++) { P[i] = i; const a = r() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); } for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const n = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), d = (i, j) => { const h = P[(P[(X + i) & 255] + ((Y + j) & 255)) & 511]; return GX[h] * (fx - i) + GY[h] * (fy - j); }; return 0.5 + 0.95 * lerp(lerp(d(0, 0), d(1, 0), u), lerp(d(0, 1), d(1, 1), u), v); };
  return (x, y, o = 5) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return s / t; };
})();
const dith = (r, t, x, y, w = 0.5) => { const v = clamp(t, 0, 0.9999) * (r.length - 1), i = Math.floor(v), k = clamp((v - i - 0.5) / w + 0.5); return r[i + (k > B8[(y & 7) * 8 + (x & 7)] ? 1 : 0)]; };
const TONES = {
  day: { sky: R("#0a0824", "#120c38", "#1d1250", "#2f1a6c", "#4a2286", "#6d2a98", "#972f9c", "#c43c94", "#ea5a86", "#ff8a78", "#ffb87c"), far: [R("#28145a", "#43207a", "#6d2f96", "#a8449c", "#e0708e"), R("#4a2388", "#6c2f98", "#9a3fa0", "#d05e9c", "#ff9a90"), R("#7c3a9e", "#9a449e", "#c2549c", "#ea7a98", "#ffb094")], land: R("#0d0722", "#180c36", "#26124e", "#3a1a68", "#582684", "#8a3aa0"), win: "#ffe08a" },
  red: { sky: R("#0a0318", "#160626", "#240830", "#3a0c3a", "#560f42", "#761644", "#9a1e46", "#c02c48", "#e24450", "#f8685a", "#ff9468"), far: [R("#220a34", "#3a1040", "#5e1a4a", "#8e2a52", "#c4485a"), R("#3e1048", "#5e1a4e", "#8a2652", "#bc3e58", "#ee7060"), R("#661e52", "#862656", "#ae3458", "#d8545c", "#ff8a6a")], land: R("#0c0416", "#180726", "#280c34", "#401242", "#601a4e", "#8e2a58"), win: "#5a2040" },
  gold: { sky: R("#120a2c", "#24103c", "#3e184a", "#602450", "#883450", "#b04c48", "#d46a3e", "#f08c38", "#ffac44", "#ffc85e", "#ffe28c"), far: [R("#3a184e", "#5e2854", "#8e4456", "#c87450", "#f8b05c"), R("#5e2a5a", "#864058", "#b46254", "#e4904e", "#ffc86a"), R("#8e4a5c", "#b0625a", "#d48652", "#f4ae54", "#ffdc86")], land: R("#14081e", "#26102e", "#40203a", "#663442", "#94524a", "#c87e50"), win: "#fff0b0" },
};
const kept = {};
/** Draws sky, stars, far ranges, the base and the ground into the picture, and gives back the ground line in px. `prof`: the ground as [x, y] in px. `lights`: [x, y, r, colour, strength], soft light on the ground. */
export function moon(c, W, H, prof, { mood = "day", lights = [], hz = 0.705, base = true } = {}) {
  const T = TONES[mood], LW = Math.round(W / PX), LH = Math.round(H / PX), HZ = Math.round(LH * hz), key = `${W}${H}${mood}${hz}${base}${JSON.stringify(prof)}${JSON.stringify(lights)}`;
  if (!kept[key]) {
    const t = cv(LW, LH), x2 = t.getContext("2d"), im = x2.createImageData(LW, LH), D = im.data, K = LH / 528;
    const set = (x, y, v, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= LW || y >= LH) return; const o = (y * LW + x) * 4; for (let i = 0; i < 3; i++) D[o + i] = lerp(D[o + i], v[i], a); D[o + 3] = 255; }, rect = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v); };
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { let q = Math.pow(clamp(y / HZ), 1.55) * 0.93 + 0.1 * Math.exp(-(((x - 150) / 90) ** 2) - ((y - HZ) / 90) ** 2); const u = x / 74, v = y / (40 * K), w = fbm(u * 0.8 + 2, v * 0.8, 4), n = fbm(u + w * 1.4, v + w, 5); q += (smooth(0.52, 0.74, n) * 0.085 - smooth(0.46, 0.28, n) * 0.03) * smooth(HZ, HZ * 0.4, y); set(x, y, dith(T.sky, q, x, y, 0.26)); }
    const r = rng(9); for (let i = 0; i < 190; i++) { const x = r() * LW, y = Math.pow(r(), 1.35) * HZ * 0.86, k = r(); set(x, y, rgb(k < 0.25 ? "#9fd8ff" : k < 0.4 ? "#ffb3e6" : "#ffffff"), 0.25 + r() * 0.75 * (1 - y / HZ)); }
    for (const [x, y0, s] of [[30, 90, 3], [92, 60, 2], [70, 150, 2], [204, 226, 2], [150, 96, 3], [18, 214, 2], [150, 190, 1], [196, 74, 2], [228, 150, 1]]) { const y = y0 * K; set(x, y, [255, 255, 255]); for (let i = 1; i <= s; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + a * i, y + b * i, [214, 226, 255], 1 - i / (s + 1)); }
    // the land out to the horizon: a real heightfield, a column at a time, each step lit by the low sun
    const rf = (x, y) => { let s = 0, a = 1, f = 1, q = 0, w = 1; for (let i = 0; i < 5; i++) { let n = Math.max(0, 1 - Math.abs(fbm(x * f + i * 7.1, y * f + i * 3.7, 1) * 2 - 1) * 2.1); n *= n; s += n * a * w; w = clamp(n * 1.8); q += a; a *= 0.4; f *= 2.07; } return s / q; };
    const hgt = (x, z) => rf(x * 0.0062 + 4.3, z * 0.0062 + 2.1) * (54 * smooth(150, 320, z) + 16 * smooth(70, 120, z) * (1 - smooth(130, 190, z)) + 84 * smooth(330, 640, z)) + fbm(x * 0.03, z * 0.03, 3) * 4;
    for (let x = 0; x < LW; x++) { let yb = LH; const kx = (x - LW / 2) / 330; for (let z = 40; z < 760; z *= 1.0085) { const wx = kx * z, h = hgt(wx, z), y = Math.max(0, Math.round(HZ + 6 - ((h - 30) * 330 * lerp(1, K, 0.6)) / z)); if (y >= yb) continue; const e = 1.6 + z * 0.004, dx = (hgt(wx + e, z) - h) / e, dz = (hgt(wx, z + e) - h) / e, n = 1 / Math.hypot(dx, dz, 1), l = clamp((-dx * 0.8 + dz * 0.3 + 0.42) * n * 0.95 + 0.06), d = clamp((z - 70) / 520) * 1.999, i = Math.floor(d), f = d - i; for (let yy = y; yy < yb; yy++) { const q = f > 0.25 + 0.5 * B8[(yy & 7) * 8 + (x & 7)] ? Math.min(2, i + 1) : i; set(x, yy, dith(T.far[q], l + (yy === y && l > 0.5 ? 0.08 : 0), x, yy, 0.3)); } yb = y; } }
    if (base) { // the moon base on the skyline
      const C = R("#0e0a30", "#1c1a56", "#33347e", "#5c66b4", "#a9c2f0"), win = rgb(T.win), bx = Math.round(LW * 0.2), by = HZ + Math.round(44 * K), dome = (cx, q) => { for (let j = 0; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) set(cx + i, by - j, dith(C, clamp(0.45 + 0.4 * (i / q) + 0.35 * (j / q)), cx + i, by - j, 0.6)); for (let i = -q + 3; i < q - 2; i += 4) rect(cx + i, by - 4, 2, 2, win); };
      dome(bx, 13); dome(bx + 25, 9); dome(bx - 23, 8); rect(bx - 16, by - 4, 36, 4, C[1]); rect(bx - 16, by - 4, 36, 1, C[3]); const mx = bx + 40; for (let j = 0; j < 36; j++) { set(mx - 2 + j / 18, by - j, C[2]); set(mx + 2 - j / 18, by - j, C[1]); if (j % 5 === 0) set(mx, by - j, C[3]); } rect(mx, by - 38, 2, 2, rgb("#ff7aa0"));
    }
    const p = prof.map(([a, b]) => [a / PX, b / PX]), hy = (x) => { for (let i = 0; i < p.length - 1; i++) if (x <= p[i + 1][0]) { const q = clamp((x - p[i][0]) / (p[i + 1][0] - p[i][0] || 1)), flat = p[i][1] === p[i + 1][1]; return lerp(p[i][1], p[i + 1][1], flat ? 0 : q * q * (3 - 2 * q)) + (flat ? 0 : (fbm(x * 0.16, 4, 4) - 0.5) * 16 * Math.sin(q * Math.PI)); } return p.at(-1)[1]; };
    const top = Array.from({ length: LW }, (_, x) => Math.round(hy(x))), cr = [[24, 26, 12], [70, 58, 16], [118, 44, 10], [168, 66, 19], [214, 38, 12], [246, 70, 12], [140, 92, 14], [40, 96, 18], [206, 104, 20], [96, 112, 15]];
    for (let x = 0; x < LW; x++) for (let y = top[x]; y < LH; y++) {
      const d = y - top[x], q = (d + 34) / 80, wx = (x - 130) / q / 62, wz = 3 / q, F = (a, b) => fbm(a * 1.1 + 5, b * 1.4, 4) + fbm(a * 5 + 9, b * 6, 2) * 0.16; let l = 0.42 + (F(wx, wz) - F(wx + 0.07, wz + 0.05)) * 4.4 - d / 320 + (d < 1 ? 0.6 : d < 2 ? 0.2 : 0);
      for (const [cx, dy, rr] of cr) { const yy = top[cx] + dy, z = Math.hypot(x - cx, (y - yy) * 2.3) / rr; if (z < 1) l += (y > yy ? 0.2 : -0.24) * smooth(0.2, 1, z) - 0.06; else if (z < 1.16) l += y < yy ? 0.1 : 0.26; }
      const v = dith(T.land, l, x, y, 0.4).slice(); for (const [lx, ly, rr, col, k] of lights) { const e = Math.exp(-Math.hypot(x - lx / PX, (y - ly / PX) * 1.2) / (rr / PX)) * k * (0.35 + Math.max(0, l)), g = rgb(col); for (let i = 0; i < 3; i++) v[i] = Math.min(255, v[i] + g[i] * e); } set(x, y, v);
    }
    x2.putImageData(im, 0, 0); kept[key] = t;
  }
  c.imageSmoothingEnabled = false; c.drawImage(kept[key], 0, 0, LW * PX, LH * PX); c.imageSmoothingEnabled = true;
}
