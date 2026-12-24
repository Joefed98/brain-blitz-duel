// Grappler: the misty jungle, its canopy, vines, gold rings and river, painted in layers so that only what he can touch is sharp and bright.
import { TAU, clamp, mix, ease, rng, rgba, hash, noise, fbm, sheet, put, lin, rad, glow, path, spline, at, relief, hero, soft, trail } from "../../source/kit.js";
export const SPRITES = ["ready", "swing", "backswing", "tunnel", "soar", "dangle", "danglelow", "fly", "tumble", "victor", "spring", "ptero-hunt", "ptero-glide"];
const T = 90; // his standing height

// y is a share of the play area, so both phones show the same course. vines: [branch x, ring x, ring y, lit]
export const SHOTS = {
  start: { seed: 3, day: 0.55, him: ["ready", 74, 0.655], deck: [-30, 128, 0.66], vines: [[168, 178, 0.40, 1], [334, 330, 0.30, 1]], lean: 6 },
  mid: { seed: 5, day: 0.6, him: ["swing", 150, 0.475], rope: [74, -26], vines: [[262, 262, 0.60, 1], [366, 362, 0.31, 1]], streak: [[-30, 0.36], [20, 0.50], [70, 0.575], [118, 0.565], [152, 0.53]], pad: [[262, 0.875, 40]] },
  high: { seed: 9, day: 0.62, him: ["soar", 134, 0.425, -0.42], loose: [40, 62, 0.46], vines: [[332, 326, 0.215, 1]], rock: [236, 0.36, 176], streak: [[-40, 0.52], [0, 0.63], [44, 0.655], [92, 0.57], [130, 0.45]] },
  tunnel: { seed: 12, day: 0.55, him: ["tunnel", 124, 0.565], rope: [52, -18], log: [146, 0.40, 104], vines: [[372, 344, 0.62, 1]], streak: [[-60, 0.40], [-30, 0.52], [20, 0.62], [76, 0.645], [130, 0.622]] },
  chase: { seed: 15, day: 0.5, him: ["soar", 222, 0.60, -0.12], loose: [96, 128, 0.50], vines: [[344, 340, 0.50, 1]], ptero: ["ptero-hunt", 172, 0.285, 452, 0.14], streak: [[-40, 0.52], [30, 0.67], [110, 0.70], [206, 0.625]], shade: 1 },
  fall: { seed: 5, day: 0.6, him: ["tumble", 176, 0.845, 0.3], splash: 1, vines: [[84, 96, 0.50, 2], [262, 262, 0.60, 1], [366, 362, 0.31, 1]] },
  "win-1": { seed: 21, day: 0.8, exit: [300, 1, 1], him: ["swing", 146, 0.455], rope: [60, -26], flag: [286, 0.56], vines: [], streak: [[-60, 0.36], [0, 0.52], [70, 0.60], [146, 0.52]], pole: 1 },
  "win-2": { sun: [262, 0.27], him: ["soar", 196, 0.44, -0.30], big: 2.0, burst: 1, streak: [[-40, 0.72], [20, 0.70], [90, 0.62], [186, 0.47]] },
  "win-3": { sun: [250, 0.22], him: ["victor", 176, 0.72], big: 2.1, cliff: 0.72, away: [318, 0.36, 92] },
  "loss-1": { seed: 24, day: 0.6, exit: [326, 1, 0.75], him: ["swing", 112, 0.50], rope: [40, -20], flag: [312, 0.56], vines: [[214, 212, 0.44, 1]], streak: [[-60, 0.44], [0, 0.57], [40, 0.61], [108, 0.57]] },
  "loss-2": { seed: 24, day: 0.46, exit: [326, 0.45, 0.4], him: ["dangle", 92, 0.50], rope: [70, 10], flag: [312, 0.56], vines: [[214, 212, 0.44, 1]], ptero: ["ptero-glide", 262, 0.255, 316, -0.06, 1] },
  "loss-3": { seed: 24, day: 0.40, exit: [326, 0, 0.12], him: ["danglelow", 76, 0.50], rope: [76, 0], flag: [312, 0.56], vines: [[214, 212, 0.44, 1]] },
};

const F = (g, x, y, a, L, w, c) => { // one broad leaf: [dark, mid, light]
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.22, -w, L * 0.68, -w * 0.9, L, 0); g.bezierCurveTo(L * 0.68, w * 0.9, L * 0.22, w, 0, 0);
  g.fillStyle = lin(g, 0, -w, 0, w, [[0, c[2]], [0.48, c[1]], [0.52, c[0]], [1, c[0]]]); g.fill();
  g.strokeStyle = rgba(c[2], 0.75); g.lineWidth = Math.max(0.5, L * 0.018); g.beginPath(); g.moveTo(L * 0.05, 0); g.lineTo(L * 0.93, 0); g.stroke();
  if (L > 26) { g.strokeStyle = rgba(c[2], 0.28); g.lineWidth = 0.6; g.beginPath(); for (let t = 0.2; t < 0.85; t += 0.13) for (const s of [-1, 1]) { g.moveTo(L * t, 0); g.quadraticCurveTo(L * (t + 0.08), s * w * 0.4, L * (t + 0.15), s * w * 0.62 * Math.sin(Math.PI * t)); } g.stroke(); }
  g.restore();
};
const tone = (c, d, k) => c.map((h, i) => { const a = parseInt(h.slice(1), 16), b = parseInt(d[i].slice(1), 16); return "#" + [16, 8, 0].map((s) => Math.round(mix((a >> s) & 255, (b >> s) & 255, k)).toString(16).padStart(2, "0")).join(""); });
const DEEP = ["#0B2B1F", "#134732", "#1E6644"], LIT = ["#1C6A35", "#2F9443", "#8FD95C"], FAR = ["#1D5A4C", "#28705C", "#35866C"], INK = ["#041611", "#06201A", "#0B2F25"];

function air(g, H, s) { // depth: light from the upper right through three walls of trees, each paler than the last
  const d = s.day, q = rng(s.seed * 77 + 5), base = 0.80 * H;
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#0A3128"], [0.30, "#17594A"], [0.58, "#2C7D68"], [0.80, "#1D5E50"], [1, "#0B3029"]]); g.fillRect(0, 0, 390, H);
  glow(g, 316, H * 0.20, H * 0.62, "#BDF2B4", 0.62 * d); glow(g, 190, H * 0.50, H * 0.46, "#8FE3C0", 0.42 * d, 1.2, 0.8);
  soft(g, 2.4, (c) => { for (let i = 0; i < 15; i++) { const x = i * 28 + q() * 18 - 6, w = 5 + q() * 9; c.fillStyle = lin(c, 0, 0, 0, base, [[0, "rgba(20,84,68,0.62)"], [0.7, "rgba(44,128,106,0.40)"], [1, "rgba(60,150,126,0)"]]); c.fillRect(x, 0, w, base); } });
  hills(g, base - H * 0.11, 34, 0.013, s.seed + 1, "rgba(38,112,94,0.75)", "rgba(50,136,114,0.15)", H);
  soft(g, 1.2, (c) => { for (let i = 0; i < 6; i++) { const x = i * 76 + q() * 40 - 20, w = 14 + q() * 12; c.fillStyle = lin(c, x, 0, x + w, 0, [[0, "rgba(12,58,47,0.85)"], [0.62, "rgba(26,92,74,0.85)"], [0.9, "rgba(66,146,116,0.85)"], [1, "rgba(34,104,84,0.85)"]]); c.fillRect(x, 0, w, base + 20); for (const e of [-1, 1]) { c.beginPath(); c.moveTo(x + w / 2, base - 40); c.quadraticCurveTo(x + w / 2 + e * w * 0.6, base - 10, x + w / 2 + e * w * 1.5, base + 24); c.lineTo(x + w / 2, base + 24); c.fill(); } } });
  g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(9px)"; // sun through the leaves
  for (const [x, w, a] of [[372, 34, 0.16], [318, 20, 0.12], [268, 30, 0.13], [214, 14, 0.09]]) { path(g, [[x, -10], [x + w, -10], [x + w - H * 0.42 + w, H * 0.86], [x - H * 0.42 - w, H * 0.86]]); g.fillStyle = lin(g, x, 0, x - H * 0.36, H * 0.8, [[0, `rgba(220,255,190,${a * d * 1.5})`], [1, "rgba(190,255,200,0)"]]); g.fill(); }
  g.restore();
  hills(g, base - H * 0.035, 26, 0.02, s.seed + 9, "rgba(21,80,66,0.95)", "rgba(25,86,72,0.7)", H);
  mist(g, H * 0.46, H * 0.92, H, s.seed, 0.5 * d);
}
function hills(g, y, a, f, seed, c0, c1, H) { // far crowns, soft as cloud
  soft(g, 1.4, (c) => { c.beginPath(); c.moveTo(-10, H); for (let x = -10; x <= 400; x += 3) c.lineTo(x, y - a * (noise(x * f * 1.3, seed) + 0.5 * Math.abs(Math.sin(x * f * 2.4 + seed)) + 0.35 * Math.abs(Math.sin(x * f * 6 + seed * 3)))); c.lineTo(400, H); c.closePath(); c.fillStyle = lin(c, 0, y - a, 0, y + 90, [[0, c0], [1, c1]]); c.fill(); });
}
function mist(g, y0, y1, H, seed, k) {
  const c = sheet(390, y1 - y0, 0.5), W = c.canvas.width, h = c.canvas.height, im = c.createImageData(W, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) { const y = j / h, v = Math.pow(fbm(i * 0.022 + seed, j * 0.06 + seed, 4), 1.6) * Math.sin(Math.PI * y) * 1.6 * k, p = (j * W + i) * 4; im.data[p] = 168; im.data[p + 1] = 232; im.data[p + 2] = 206; im.data[p + 3] = 255 * clamp(v); }
  c.putImageData(im, 0, 0); g.imageSmoothingQuality = "high"; put(g, c, 0, y0);
}
const SUN = (d) => [{ dir: [0.75, -0.55, 0.55], col: "#D9FFC0", k: 0.95 * (0.6 + 0.6 * d) }, { dir: [-0.8, 0.1, 0.5], col: "#3FB79A", k: 0.28 }];
const put_ = (g, c, x, y, z) => g.drawImage(c.canvas, x, y, z, z);
const bark = (u, y, w, sd, o) => { // u across from -1 to 1; a round trunk with long fissures and moss on the light side
  const n = fbm(u * w * 0.05 + sd, y * 0.012, 4), r = Math.abs(noise(u * w * 0.16 + n * 5 + sd, y * 0.018) * 2 - 1), f = noise(u * w * 0.5, y * 0.14 + sd), m = ease(0.50, 0.66, fbm(u * w * 0.04 + sd * 3, y * 0.02 + 7, 4) + 0.12 * u);
  o.h = Math.sqrt(Math.max(0, 1 - u * u)) * w * 0.36 + Math.pow(r, 0.6) * 4.6 + f * 1.4 + m * (2 + 2.2 * noise(u * w * 0.7, y * 0.7));
  const k = 0.45 + 0.55 * Math.pow(r, 0.5) + 0.12 * f; o.r = mix(0.34, 0.24, m) * k; o.g = mix(0.30, 0.52, m) * k; o.b = mix(0.20, 0.18, m) * k;
};
function trunk(g, x, w, y1, s, sd, near) {
  const W = w * 2.3, t = relief(x - W / 2, 0, W, y1, (X, Y, o) => { const fl = 1 + 0.95 * Math.pow(ease(y1 - 110, y1, Y), 2) + 0.05 * Math.sin(Y * 0.02 + sd), u = ((X - x) / (w / 2) + 0.05 * Math.sin(Y * 0.013 + sd)) / fl; if (Math.abs(u) > 1) { o.a = 0; return; } bark(u, Y, w, sd, o); o.a = clamp((1 - Math.abs(u)) * w * 0.8); }, SUN(s.day), ["#2E7E6C", near ? 0.50 : 0.62]);
  if (!near) { t.globalCompositeOperation = "source-atop"; t.fillStyle = lin(t, 0, 0, 0, y1, [[0, "rgba(26,92,74,0.42)"], [0.55, "rgba(52,136,112,0.56)"], [0.85, "rgba(70,158,132,0.74)"], [1, "rgba(76,166,140,0.92)"]]); t.fillRect(0, 0, W, y1); }
  put(g, t, x - W / 2, 0);
}
function river(g, y, H, s, tint) { // slow water: long soft swells, the light of the clearing lying on it
  const h = H - y;
  put(g, relief(0, y, 390, h, (X, Y, o) => { const v = (Y - y) / h, d = 1 / (0.10 + v * 0.9), a = fbm(X * 0.0075 * (0.6 + d * 0.5) + 9, Math.log(0.10 + v) * 9 + s.seed, 3); o.h = a * (4 + 13 * v); const sky = Math.pow(1 - v, 1.6), b = Math.exp(-Math.pow((X - 250 + 70 * (a - 0.5)) / 130, 2)); o.r = mix(0.05, 0.30, sky) + 0.10 * b * sky; o.g = mix(0.33, 0.66, sky) + 0.16 * b * (0.35 + sky); o.b = mix(0.36, 0.60, sky) + 0.08 * b; o.s = 0.5; o.a = clamp((Y - y) / 1.5); }, [{ dir: [0.25, -0.62, 0.75], col: tint ?? "#D6FFD8", k: 0.72 }], ["#2F8F8C", 0.62]), 0, y);
  soft(g, 0.5, (c) => { const q = rng(s.seed + 31); for (let i = 0; i < 34; i++) { const v = Math.pow(q(), 1.5), X = (q() + q()) * 200, w = 7 + v * 34, Y = y + 4 + v * (h - 10); c.strokeStyle = `rgba(222,255,238,${0.16 + 0.34 * q()})`; c.lineWidth = 0.7 + v * 1.3; c.lineCap = "round"; c.beginPath(); c.moveTo(X - w, Y); c.quadraticCurveTo(X - w * 0.3, Y - 1.5 - v * 2, X, Y); c.quadraticCurveTo(X + w * 0.4, Y + 1.5 + v * 2, X + w, Y); c.stroke(); } });
  g.fillStyle = lin(g, 0, y - 10, 0, y + 12, [[0, "rgba(176,240,212,0)"], [0.5, "rgba(176,240,212,0.34)"], [1, "rgba(176,240,212,0)"]]); g.fillRect(0, y - 10, 390, 22);
}
function bank(g, x, y, n, sd, c, L) { // a clump of broad leaves
  const q = rng(sd); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.5 + (q() - 0.5) * 0.2, l = L * (0.7 + 0.5 * q()); F(g, x + (q() - 0.5) * L * 0.5, y + 3, a, l, l * 0.17, tone(c, INK, q() * 0.4)); }
}
const roof = (x, sd) => 40 + 13 * Math.sin(x * 0.021 + sd) + 8 * Math.sin(x * 0.053 + sd * 2); // where the lowest branch runs
function canopy(g, H, s, k = 1) { // the branch and the crown above it, leaf by leaf, back to front
  const q = rng(s.seed * 13 + 1), sd = s.seed, y = (x) => roof(x, sd) * k;
  g.fillStyle = lin(g, 0, 0, 0, 62 * k, [[0, "#04130F"], [1, "rgba(6,28,21,0)"]]); g.fillRect(0, 0, 390, 62 * k);
  for (let i = 0; i < 100; i++) { const x = q() * 420 - 15, a = Math.PI * (0.18 + 0.64 * q()); F(g, x, y(x) * (0.35 + 0.65 * q()), a, 26 + q() * 20, 6 + q() * 4, tone(DEEP, INK, 0.45 * q())); }
  const hh = 15; // the branch
  put(g, relief(0, 0, 390, 80 * k + hh, (X, Y, o) => { const c = y(X), u = (Y - c) / (hh * 0.5 * (0.85 + 0.3 * noise(X * 0.02, sd))); if (Math.abs(u) > 1) { o.a = 0; return; } bark(-u, X * 1.4, 22, sd + 4, o); o.r *= 1.25; o.g *= 1.02; o.a = clamp((1 - Math.abs(u)) * 6); }, SUN(s.day), ["#3A8A6E", 0.55]), 0, 0);
  for (let i = 0; i < 130; i++) { const t = i / 130, x = q() * 430 - 20, a = Math.PI * (0.12 + 0.76 * q()), L = 17 + q() * 19, up = q(); F(g, x, y(x) * (0.02 + 0.92 * t) - 4, a, L, L * 0.25, tone(tone(DEEP, LIT, clamp(t * 0.85 + (x / 390) * 0.28 - 0.1)), INK, up * 0.35)); }
}
function vine(g, pts, seed = 1, w = 4, k = 1) { // two stems twisted into a rope, with leaves
  const q = rng(seed * 91 + 7), len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), n = Math.max(8, Math.round(len / 3)), dir = (t) => { const a = at(pts, t - 0.01), b = at(pts, t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const line = (f) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, p = at(pts, t), a = dir(t), o = f(t); P.push([p[0] - Math.sin(a) * o, p[1] + Math.cos(a) * o]); } return P; };
  g.lineCap = "round"; g.lineJoin = "round";
  path(g, line(() => 0), false); g.strokeStyle = `rgba(3,20,12,${0.85 * k})`; g.lineWidth = w + 3; g.stroke();
  for (const [ph, c, c2] of [[0, "#2B7A2E", "#8FE05A"], [Math.PI, "#3C9A38", "#C4F27C"]]) { const L = line((t) => Math.sin((t * len) / 7 + ph) * w * 0.42); path(g, L, false); g.strokeStyle = c; g.lineWidth = w * 0.72; g.stroke(); path(g, L.map(([x, y]) => [x + 0.5, y - 0.4]), false); g.strokeStyle = rgba(c2, 0.8); g.lineWidth = w * 0.2; g.stroke(); }
  for (let d = 10 + q() * 8, i = 0; d < len - 6; d += 13 + q() * 9, i++) { const t = d / len, p = at(pts, t), a = dir(t), e = i % 2 ? 1 : -1, L = 13 + q() * 6; F(g, p[0], p[1], a + e * (0.85 + 0.35 * q()), L, L * 0.30, tone(LIT, DEEP, 0.15 + q() * 0.25)); }
}
function ring(g, x, y, lit = 1) { // the catch: a gold ring that shines through the mist
  glow(g, x, y, 60, "#FFC23C", 0.74, 1, 1, "source-over"); if (lit > 1) glow(g, x, y, 96, "#FFC23C", 0.6, 1, 1, "source-over");
  const o = (r, w, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  o(14.5, 8.4, "#2A1603"); o(14.5, 6.2, lin(g, x - 10, y - 16, x + 10, y + 16, [[0, "#FFF6C8"], [0.35, "#FFD04A"], [0.7, "#E8941E"], [1, "#A85A0C"]]));
  g.beginPath(); g.arc(x, y, 16, -2.6, -0.7); g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,240,0.95)"; g.stroke(); g.beginPath(); g.arc(x, y, 12.6, 0.4, 2.2); g.lineWidth = 1; g.strokeStyle = "rgba(255,236,150,0.75)"; g.stroke();
  for (const a of [-0.35, 0, 0.35]) { g.save(); g.translate(x + Math.sin(a) * 14.5, y - Math.cos(a) * 14.5); g.rotate(a); g.fillStyle = "#0A2A14"; g.fillRect(-2.6, -5.2, 5.2, 10.4); g.fillStyle = "#4FA83C"; g.fillRect(-1.8, -4.6, 3.6, 9.2); g.fillStyle = "#B7EC74"; g.fillRect(-1.6, -4.6, 1, 9.2); g.restore(); } // the vine is bound to it
}
function rock(g, x, top, w, y1, s) { // a wet, mossy crag standing in the river
  const X0 = x - w * 0.8, W = w * 1.6, h = y1 - top + 20;
  const plane = (X, Y) => { const a = noise(X * 0.030 + Y * 0.011, Y * 0.022 - X * 0.006), b = noise(X * 0.06 - Y * 0.02 + 40, Y * 0.045); return Math.abs(a * 2 - 1) * 1.0 + Math.abs(b * 2 - 1) * 0.5; };
  put(g, relief(X0, top - 20, W, h, (X, Y, o) => {
    const v = (Y - top) / (y1 - top), side = X < x ? 3 : 8, step = noise(v * 5.5, side) * 0.30 + noise(v * 15, side + 4) * 0.12, hw = w * 0.5 * (0.22 + 0.68 * Math.pow(clamp(v + 0.03), 0.75) + step - 0.10), u = (X - x - 14 * Math.sin(v * 3.4 + 0.6)) / hw, tp = top + 34 * u * u - 15 * noise(X * 0.07, 5), d = Math.min((1 - Math.abs(u)) * hw, Y - tp);
    if (d < 0 || v > 1) { o.a = 0; return; }
    const n = fbm(X * 0.10, Y * 0.10, 5), c = plane(X, Y), split = ease(0.0, 0.10, Math.abs(noise(X * 0.020 + 0.6 * noise(X * 0.06, Y * 0.06) + 3, Y * 0.013) * 2 - 1)), moss = ease(0.46, 0.60, fbm(X * 0.045, Y * 0.045 + 9, 4) + 0.46 * Math.exp(-(Y - tp) / 30) - 0.07 + 0.10 * noise(X * 0.4, Y * 0.4));
    o.h = Math.sqrt(clamp(d / (w * 0.34))) * w * 0.26 + c * 15 + split * 5 + n * 6 + moss * (4 + 3 * noise(X * 0.6, Y * 0.6));
    const k = (0.44 + 0.55 * n + 0.10 * c) * (0.55 + 0.45 * split) * mix(1, 0.42, ease(y1 - 30, y1 - 8, Y)); o.r = mix(0.50, 0.26, moss) * k; o.g = mix(0.56, 0.68, moss) * k; o.b = mix(0.52, 0.21, moss) * k; o.s = 0.25 * ease(y1 - 40, y1, Y); o.a = clamp(d * 1.2);
  }, SUN(s.day), ["#4FA08E", 0.50]), X0, top - 20);
  soft(g, 1.2, (c) => { const q = rng(8); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(226,255,244,${0.35 + 0.35 * q()})`; c.beginPath(); c.ellipse(x + (q() - 0.5) * w * 1.16, y1 - 1 + q() * 8, 6 + q() * 14, 1.3 + q() * 1.6, 0, 0, TAU); c.fill(); } });
  for (const [dx, dy, n, L] of [[-0.06, 0.02, 8, 32], [0.10, 0.05, 7, 26], [-0.26, 0.50, 7, 28], [0.30, 0.40, 7, 26]]) bank(g, x + dx * w, top + dy * (y1 - top) + 8, n, dx * 100 + 60, LIT, L);
}
function log(g, x0, y, w, s, H) { // the fallen giant: it lies across the way and leaves a low gap above the water
  const W = 400 - x0, tilt = 0.045, cy = (X) => y + w / 2 + (X - x0) * tilt;
  put(g, relief(x0 - 14, y - 20, W + 14, w + 60, (X, Y, o) => {
    const u = (Y - cy(X)) / (w / 2), end = X - x0 + 16 * Math.sqrt(Math.max(0, 1 - u * u)) - 8 + 5 * noise(Y * 0.2, 4); if (Math.abs(u) > 1 || end < 0) { o.a = 0; return; }
    const face = Math.hypot((X - x0 - 7) / 13, u * 1.02); // the broken end shows its rings
    if (face < 1) { const r = noise(u * 3, 2) * 0.12 + face, q = Math.sin(r * 44); o.h = q * 1.0 + 3 * noise(X * 0.4, Y * 0.4); const k = 0.72 + 0.16 * q - 0.25 * ease(0.8, 1, face); o.r = 0.80 * k; o.g = 0.58 * k; o.b = 0.32 * k; }
    else { bark(u, X * 1.15, w, 31, o); const m = ease(-0.15, -0.75, u + 0.35 * (fbm(X * 0.05, Y * 0.06, 4) - 0.5)); o.h += m * (3 + 4 * noise(X * 0.5, Y * 0.5)); const k = 0.55 + 0.6 * noise(X * 0.3, Y * 0.3); o.r = mix(o.r * 1.15, 0.28 * k, m); o.g = mix(o.g, 0.66 * k, m); o.b = mix(o.b, 0.19 * k, m); }
    o.a = clamp((1 - Math.abs(u)) * w * 0.6) * clamp(end);
  }, [{ dir: [0.35, -0.85, 0.5], col: "#DFFFC4", k: 1.0 }, { dir: [-0.8, 0.5, 0.4], col: "#46C0A4", k: 0.35 }], ["#2E7E6C", 0.50]), x0 - 14, y - 20);
  const q = rng(17);
  for (let i = 0; i < 9; i++) { const X = x0 + 34 + q() * (W - 50), L = 14 + q() * 30; vine(g, [[X, cy(X) + w / 2 - 6], [X + 3, cy(X) + w / 2 + L * 0.5], [X + (q() - 0.5) * 10, cy(X) + w / 2 + L]], i + 3, 1.8); }
  for (const [d, n, L, k] of [[0.18, 7, 34, 1], [0.52, 8, 42, 2], [0.86, 7, 36, 3]]) bank(g, x0 + d * W, cy(x0 + d * W) - w / 2 + 8, n, k * 19, LIT, L);
  soft(g, 7, (c) => { c.fillStyle = "rgba(3,24,20,0.45)"; c.beginPath(); c.ellipse(x0 + W * 0.55, H, W * 0.6, 20, 0, 0, TAU); c.fill(); });
}
function deck(g, x0, x1, y, s, y1) { // planks lashed round a trunk
  const w = x1 - x0; soft(g, 6, (c) => { c.fillStyle = "rgba(2,20,15,0.5)"; c.fillRect(x0, y + 16, w - 10, 18); });
  for (const X of [x1 - 26, x0 + 44]) { g.strokeStyle = "#1B0F06"; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(X, y + 12); g.lineTo(X - 34, y + 66); g.stroke(); g.strokeStyle = lin(g, X - 34, 0, X, 0, [[0, "#4B2E16"], [1, "#9A6A36"]]); g.lineWidth = 6.5; g.stroke(); }
  put(g, relief(x0, y, w, 18, (X, Y, o) => { const p = (X - x0) / 24, c = Math.floor(p), u = (p - c) * 24, d = Math.min(u, 24 - u, Y - y + 3, 18 - (Y - y)), n = noise(X * 0.9 + c * 9, Y * 0.12) * 0.6 + 0.4 * noise(X * 0.2, Y * 0.5 + c); o.h = ease(0, 3, d) * 3 + n * 2; const k = (0.62 + 0.55 * n + 0.14 * hash(c, 4)) * ease(-0.6, 1.4, d); o.r = 0.72 * k; o.g = 0.47 * k; o.b = 0.25 * k; if (X > x1 - 3 + 2 * noise(Y, 3)) o.a = 0; }, [{ dir: [0.5, -0.8, 0.5], col: "#F0FFC8", k: 1.05 }], ["#4A8A6E", 0.5]), x0, y);
  g.fillStyle = "rgba(240,255,206,0.75)"; g.fillRect(x0, y - 0.3, w - 2, 1.3);
}
function flag(g, x, y, s, k = 1) { // the finish: a chequered flag on the last tree's deck
  g.lineCap = "round"; g.strokeStyle = "#1C1006"; g.lineWidth = 6.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 104); g.stroke(); g.strokeStyle = lin(g, x - 3, 0, x + 3, 0, [[0, "#8A5E2C"], [1, "#F0C987"]]); g.lineWidth = 3.8; g.stroke();
  const nx = 7, ny = 5, cw = 8.4, P = (i, j) => { const u = (i * cw) / 58; return [x + 2 + i * cw * 0.97, y - 102 + j * 8 + Math.sin(u * 5.2) * 4.5 * u + 3 * u]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const sh = 0.80 + 0.20 * Math.cos(((i + 0.5) * cw * 5.2) / 58), v = (i + j) % 2 ? 250 : 26; path(g, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]); g.fillStyle = g.strokeStyle = `rgb(${[1, 1, 0.96].map((m) => Math.round(v * sh * m * k)).join()})`; g.lineWidth = 0.4; g.fill(); g.stroke(); }
  g.strokeStyle = "rgba(4,16,10,0.85)"; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= nx; i++) g[i ? "lineTo" : "moveTo"](...P(i, 0)); for (let j = 1; j <= ny; j++) g.lineTo(...P(nx, j)); for (let i = nx; i >= 0; i--) g.lineTo(...P(i, ny)); g.stroke();
}
const wall = (g, q, n, where, c, L0) => { // leaves packed into a solid mass, the ones at the edge catching the light. where(q) gives [x, y, angle, 0 at the edge to 1 deep]
  const all = []; for (let i = 0; i < n; i++) all.push([...where(q), q(), q()]); all.sort((a, b) => b[3] - a[3]);
  for (const [x, y, a, t, u, v] of all) { const L = L0 * (0.75 + 0.6 * u); F(g, x, y, a + (v - 0.5) * 1.3, L, L * 0.24, tone(tone(c, DEEP, clamp(t * 2.2)), INK, clamp(t * 1.5) * 0.9)); }
};
function exit_(g, H, [x, open, light], s) { // where the jungle ends: daylight, unless the leaves close over it
  const y = H * 0.44, rx = 84, ry = H * 0.30, r0 = (a) => 0.94 + 0.13 * noise(Math.cos(a) * 2.4 + 5, Math.sin(a) * 2.4 + 5);
  g.save(); const m = sheet(390, H, 2); valley(m, H, { sun: [x - 14, 0.27], seed: 4 }, 0.55); m.globalCompositeOperation = "destination-in"; m.fillStyle = "#000"; m.filter = "blur(8px)"; m.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 1.14 * r0(a); m[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); } m.fill();
  g.drawImage(m.canvas, 0, 0, 390, H); if (light < 1) { g.globalCompositeOperation = "multiply"; g.fillStyle = `rgba(${[mix(26, 255, light), mix(34, 196, light), mix(70, 130, light)].map(Math.round).join()},${Math.min(1, (1 - light) * 2)})`; g.beginPath(); g.ellipse(x, y, rx * 1.14, ry * 1.14, 0, 0, TAU); g.fill(); } g.restore();
  if (light > 0.5) { g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(14px)"; path(g, [[x - 50, y - ry * 0.7], [x - 60, y + ry * 0.7], [-20, H * 0.98], [-20, H * 0.40]]); g.fillStyle = lin(g, x - 40, 0, 0, 0, [[0, `rgba(255,226,140,${0.34 * light})`], [1, "rgba(255,226,140,0)"]]); g.fill(); g.restore(); }
  const c = tone(DEEP, LIT, 0.25 + 0.75 * light);
  wall(g, rng(41), 760, (q) => { const a = q() * TAU, t = Math.pow(q(), 1.2) * (0.55 + 0.45 * noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3)), r = r0(a) * (1.06 + t * 0.62); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, a + Math.PI * 0.86, t]; }, c, 32);
  if (open < 1) { const reach = mix(1.96, 0.55, open); // the crown lets its curtain down over the way out
    wall(g, rng(77), Math.round(900 * (1 - open * 0.45)), (q) => { const u = q(), edge = reach * (0.80 + 0.24 * noise(u * 9, 4)), v = Math.pow(q(), 0.8) * edge; return [x + (u - 0.5) * rx * 2.2, y - ry * 1.02 + v * ry, Math.PI / 2, clamp((edge - v) * 0.42)]; }, tone(c, DEEP, 0.25), 30);
    for (let i = 0; i < 8; i++) { const X = x - rx * 0.9 + i * rx * 0.26, L = ry * reach * (0.92 + 0.16 * hash(i, 3)); vine(g, [[X, y - ry], [X + 4, y - ry + L * 0.5], [X - 1, y - ry + L]], i + 50, 3); } }
}
function valley(g, H, s, k = 1) { // outside: sun, far ranges in haze, the river winding out through a sea of trees
  const [sx, sy] = [s.sun[0], s.sun[1] * H];
  g.fillStyle = lin(g, 0, 0, 0, H * 0.62, [[0, "#2F8ADB"], [0.45, "#7CC4EE"], [0.8, "#FCE3AC"], [1, "#FFD890"]]); g.fillRect(0, 0, 390, H);
  glow(g, sx, sy, H * 0.42, "#FFE08A", 0.62, 1, 1, "source-over");
  put(g, relief(0, 0, 390, H * 0.6, (X, Y, o) => { const n = fbm(X * 0.0085 + 3, Y * 0.021 + 8, 6), a = ease(0.50, 0.70, n); o.a = 0.94 * a; o.h = n * 46; o.r = o.g = o.b = 0.97; }, [{ dir: [(sx - 195) / 200 + 0.2, -0.45, 0.7], col: "#FFF6DC", k: 0.62 }], ["#C6DDF4", 0.55], 1), 0, 0);
  glow(g, sx, sy, 120 * k, "#FFF3C4", 0.95, 1, 1, "source-over"); g.fillStyle = "#FFFDF0"; g.beginPath(); g.arc(sx, sy, 30 * k, 0, TAU); g.fill(); glow(g, sx, sy, 74 * k, "#FFFFFF", 0.55);
  const L = [{ dir: [(sx - 195) / 160 + 0.35, -0.6, 0.45], col: "#FFF0BC", k: 1.0 }];
  const range = (y, a, f, sd, c, haze) => { const top = (X) => y - a * (1.7 * fbm(X * f + sd, sd, 6) - 0.25), y0 = y - a * 1.6; put(g, relief(0, y0, 390, H * 0.74 - y0, (X, Y, o) => { const t = top(X), d = Y - t; if (d < 0) { o.a = 0; return; } const n = fbm(X * f * 2.6 + sd, (Y - t * 0.6) * f * 1.5, 5), rd = Math.abs(n * 2 - 1); o.h = rd * a * 0.9 + n * 10; const h = clamp(haze + ease(0, a * 1.5, d) * 0.5), m = 0.75 + 0.4 * n; o.r = mix(c[0] * m, 0.98, h); o.g = mix(c[1] * m, 0.93, h); o.b = mix(c[2] * m, 0.80, h); o.a = clamp(d * 1.5); }, L, ["#8FC0DC", 0.62]), 0, y0); };
  range(H * 0.60, 120, 0.0085, 4, [0.40, 0.58, 0.72], 0.34); range(H * 0.645, 92, 0.011, 11, [0.26, 0.52, 0.50], 0.20); range(H * 0.69, 64, 0.015, 23, [0.18, 0.48, 0.30], 0.08);
  const y0 = H * 0.68, run = [[sx - 6, 0], [sx - 40, 0.10], [sx + 26, 0.22], [sx - 62, 0.40], [sx - 14, 0.66], [sx - 130, 1.06]], water = (X, v) => { let i = 0; while (i < 4 && run[i + 1][1] < v) i++; const t = clamp((v - run[i][1]) / (run[i + 1][1] - run[i][1])), u = t * t * (3 - 2 * t); return Math.abs(X - mix(run[i][0], run[i + 1][0], u)) - (1.5 + 30 * Math.pow(v, 1.3)); };
  const sun = { dir: [(sx - 195) / 160 + 0.3, -0.75, 0.55], col: "#FFF2B4", k: 1.15 };
  put(g, relief(0, y0, 390, H - y0, (X, Y, o) => { // the river
    const v = (Y - y0) / (H - y0), n = fbm(X * 0.012 / (0.2 + v), v * 26, 3), f = Math.pow(clamp(1 - v * 1.15), 1.4); o.h = n * 7 * v; o.s = 0.4; o.r = mix(0.20, 1.0, f); o.g = mix(0.66, 0.95, f); o.b = mix(0.80, 0.80, f);
  }, [sun], ["#8FC8D8", 0.55]), 0, y0);
  const tree = [0, 1, 2, 3].flatMap((sd) => [[0.20, 0.50, 0.20], [0.34, 0.62, 0.20], [0.14, 0.42, 0.24]].map((c) => relief(-36, -36, 72, 72, (X, Y, o) => { // one crown, leafy and round, lit by the low sun
    const a = Math.atan2(Y, X), r = Math.hypot(X, Y * 1.12), R = 27 + 7 * (noise(Math.cos(a) * 2.6 + sd * 9, Math.sin(a) * 2.6 + 4) - 0.3), d = 1 - r / R; if (d < 0) { o.a = 0; return; }
    let best = 9; const cx = X / 11 + sd * 5, cy = Y / 11 + 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const p = Math.floor(cx) + i, b = Math.floor(cy) + j; best = Math.min(best, Math.hypot(cx - p - hash(p, b), cy - b - hash(b, p + 50))); }
    const puff = Math.sqrt(clamp(1 - best * best * 1.1)), n = fbm(X * 0.30 + sd * 7, Y * 0.30, 3); o.h = Math.sqrt(clamp(1 - (1 - d) * (1 - d))) * 21 + puff * 6 + n * 5; const k_ = (0.42 + 0.58 * ease(20, -26, Y)) * (0.60 + 0.45 * puff) * (0.65 + 0.7 * n); o.r = c[0] * k_ * 1.25; o.g = c[1] * k_ * 1.22; o.b = c[2] * k_ * 1.35; o.a = clamp(d * R * 0.8);
  }, [sun], ["#5FA9A0", 0.60])));
  const hazy = [0.62, 0.36, 0.16, 0.05, 0].map((h) => tree.map((t) => { const c = sheet(72, 72, 2); put(c, t, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = `rgba(250,238,188,${h})`; c.fillRect(0, 0, 72, 72); return c; }));
  const q = rng(63); g.imageSmoothingQuality = "high";
  for (let v = 0.004; v < 1.12; v += 0.0035 + 0.028 * v) { const r = 2.6 + 25 * Math.pow(v, 0.9), y_ = y0 + v * (H - y0); for (let X = -r + q() * r; X < 390 + r; X += r * (0.95 + 0.4 * q())) { const Yy = y_ + (q() - 0.5) * r * 0.5; if (water(X, Math.max(0, (Yy - y0) / (H - y0))) < r * 0.80) { q(); continue; } const z = r * (0.9 + 0.45 * q()) * 2.5; put_(g, hazy[Math.min(4, Math.floor(v * 9))][Math.floor(q() * 12)], X - z / 2, Yy - z * 0.62, z); } }
  g.fillStyle = lin(g, 0, H * 0.60, 0, H * 0.78, [[0, "rgba(255,238,184,0)"], [0.5, "rgba(255,240,192,0.42)"], [1, "rgba(255,240,192,0)"]]); g.fillRect(0, H * 0.60, 390, H * 0.18);
}
function splash(g, x, y, front) { // the river takes him: water flung up and out, torn into threads and drops at its edge
  const sd = front ? 31 : 12, tall = front ? 62 : 128, W = 300, h = 170;
  if (!front) soft(g, 0.8, (c) => { for (let i = 1; i < 5; i++) { c.strokeStyle = `rgba(232,255,248,${0.70 - i * 0.13})`; c.lineWidth = 3 - i * 0.4; c.beginPath(); c.ellipse(x, y + 3, 52 + i * 27, 8 + i * 5, 0, 0, TAU); c.stroke(); } });
  put(g, relief(x - W / 2, y - h + 16, W, h, (X, Y, o) => {
    const dx = X - x, dy = y + 5 - Y, r = Math.hypot(dx * 0.92, dy), a = Math.atan2(dx, Math.max(dy, 0.01)), t = a / 1.5; if (dy < -5 * Math.sqrt(clamp(1 - (dx / 74) ** 2))) { o.a = 0; return; }
    const fan = 0.42 + 0.95 * Math.pow(noise(a * 4.6 + sd, 1), 1.3) + 0.28 * (noise(a * 17 + sd, 5) - 0.5), R = tall * fan * (front ? 0.55 + 0.75 * Math.abs(t) : 1.05 - 0.35 * t * t) * (Math.abs(t) > 1.03 ? 0 : 1), q = r / Math.max(R, 1);
    const thread = 0.65 * noise(a * 15 + sd + r * 0.006, r * 0.012) + 0.35 * noise(a * 38 + sd, r * 0.02), tear = 0.7 * noise(a * 13 + sd * 2, r * 0.075) + 0.3 * noise(X * 0.22, Y * 0.22), thin = ease(0.42, 1.0, q), foot = ease(26, 4, dy) * clamp(1 - Math.abs(dx) / 78);
    let al = q < 1 ? clamp((0.75 * thread + 0.55 * tear + 0.50 - 1.14 * thin) * 5) : 0; al = Math.max(al * mix(0.90, 0.62, ease(0, 0.6, q)), clamp((foot * 1.6 + tear - 0.9) * 4) * 0.95);
    if (!al) { o.a = 0; return; }
    o.h = thread * 12 + tear * 4 + foot * 5; const w = clamp(0.35 + 0.75 * thin + foot * 0.6 + 0.35 * (thread - 0.4)); o.r = mix(0.40, 1, w); o.g = mix(0.80, 1, w); o.b = mix(0.80, 1, w); o.a = al; o.s = 0.9;
  }, [{ dir: [0.6, -0.7, 0.6], col: "#F4FFE8", k: 0.85 }], ["#8FD8D0", 0.62]), x - W / 2, y - h + 16);
  const q = rng(sd); for (let i = 0; i < (front ? 12 : 34); i++) { const a = (q() * 2 - 1) * 1.35, r = tall * (0.75 + 0.5 * q()), X = x + Math.sin(a) * r * 1.05, Y = y - Math.cos(a) * r, z = 0.7 + q() * q() * 3; g.fillStyle = "rgba(206,246,240,0.95)"; g.beginPath(); g.ellipse(X, Y, z * 0.85, z * 1.25, a * 0.7, 0, TAU); g.fill(); if (z > 1.6) { g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(X + z * 0.25, Y - z * 0.4, z * 0.4, 0, TAU); g.fill(); } }
}
function beast(g, S, [n, x, y, w, rot, face], H, s) {
  const im = S.img[n], a = S.anchors[n], k = w / im.width, h = im.height * k, b = [a.body[0] * k, a.body[1] * k];
  const shape = (c, dx, dy, z) => { c.save(); c.translate(x + dx, y * H + dy); c.rotate(rot); c.scale(face ? -z : z, z); c.drawImage(im, -b[0], -b[1], w, h); c.restore(); };
  return { shape, body: () => { g.save(); g.filter = "blur(7px)"; g.globalAlpha = 0.35; shape(g, -16, -3, 1); g.restore(); g.imageSmoothingQuality = "high"; shape(g, 0, 0, 1); },
    shade: (dx, dy, z, al) => { const c = sheet(390, H, 2); shape(c, dx, dy, z); c.globalCompositeOperation = "source-in"; c.fillStyle = "#02140F"; c.fillRect(0, 0, 390, H); g.save(); g.globalAlpha = al; g.filter = "blur(26px)"; g.drawImage(c.canvas, 0, 0, 390, H); g.restore(); } };
}
function near(g, H, s) { // leaves close to the eye, out of focus, only in the corners
  soft(g, 3.2, (c) => { const q = rng(s.seed * 3 + 2); for (const [x, y, a0, n] of [[-14, H + 6, -0.9, 6], [404, H + 10, -2.3, 6], [404, -8, 2.5, 4], [-14, -8, 0.6, 4]]) for (let i = 0; i < n; i++) { const L = 66 + q() * 40; F(c, x, y, a0 + (i / (n - 1) - 0.5) * 1.5, L, L * 0.17, INK); } });
}

export function draw(g, S, s, w, H) {
  g.save(); g.translate(-(390 - w) / 2, 0); const Y = (v) => v * H, ry = H * 0.865, k = clamp(H / 792, 0.8, 1), big = s.big ?? 1;
  if (s.sun) return open(g, S, s, H), g.restore();
  air(g, H, s);
  const q = rng(s.seed * 5 + 3); if (s.exit) exit_(g, H, s.exit, s);
  const spots = s.exit ? [[34, 40]] : s.deck ? [[24, 54], [262, 34]] : s.rock ? [[72, 38], [366, 46]] : s.log ? [[60, 44]] : [[26, 42], [206, 34], [338, 50]];
  for (const [x, W] of spots) trunk(g, x, W, ry - 4, s, x * 0.37 + s.seed, false);
  bank(g, 20, ry + 4, 9, s.seed + 3, FAR, 52); bank(g, 372, ry + 4, 9, s.seed + 5, FAR, 56); bank(g, 150, ry + 3, 8, s.seed + 8, FAR, 40); bank(g, 262, ry + 3, 7, s.seed + 11, FAR, 34);
  river(g, ry, H, s); if (s.exit) glow(g, s.exit[0], ry + 20, 130, "#FFF0B0", 0.5 * s.exit[2], 1, 0.35);
  if (s.pad) for (const [x, y, r] of s.pad) { soft(g, 0.8, (c) => { c.fillStyle = "rgba(200,255,226,0.25)"; c.beginPath(); c.ellipse(x, Y(y) + 6, r * 1.2, 7, 0, 0, TAU); c.fill(); }); }
  if (s.rock) rock(g, s.rock[0], Y(s.rock[1]), s.rock[2], ry + 10, s);
  const B = s.ptero && beast(g, S, s.ptero, H, s);
  if (B && s.shade) B.shade(40, 226 * k, 1.12, 0.66);
  if (s.flag) { trunk(g, 372, 62, ry - 4, s, 5.5, true); deck(g, s.flag[0] - 34, 420, Y(s.flag[1]), s, ry); flag(g, s.flag[0] - 4, Y(s.flag[1]), s, 0.62 + 0.38 * s.exit[2]); }
  const V = [];
  for (const [bx, x, y, lit] of s.vines) { const y0 = roof(bx, s.seed) * k, y1 = Y(y) - 19; vine(g, [[bx, y0], [mix(bx, x, 0.35) + 3, mix(y0, y1, 0.4)], [x - 2, mix(y0, y1, 0.75)], [x, y1]], bx); V.push([x, Y(y), lit]); }
  if (s.log) log(g, s.log[0], Y(s.log[1]), s.log[2], s, ry + 6);
  for (const v of V) ring(g, ...v);
  if (s.streak) trail(g, s.streak.map(([x, y]) => [x, Y(y)]), 13, "#FFA41C", 1, "source-over");
  if (s.deck) { trunk(g, 18, 62, ry - 4, s, 2.2, true); deck(g, s.deck[0], s.deck[1], Y(s.deck[2]), s, ry); }
  canopy(g, H, s, k);
  const [name, hx, hy, rot = 0] = s.him, rim = { dir: [0.8, -0.7], col: "#EEFFC4", a: 0.95, d: 1.5 }, warm = { dir: [-0.8, 0.4], col: "#57D9B4", a: 0.45 };
  if (s.loose) { const [bx, x, y] = s.loose, y0 = roof(bx, s.seed) * k; vine(g, [[bx, y0], [mix(bx, x, 0.3) + 8, mix(y0, Y(y), 0.4)], [mix(bx, x, 0.7) + 6, mix(y0, Y(y), 0.75)], [x - 10, Y(y)], [x - 24, Y(y) + 22]], bx); }
  if (s.rope) { // the vine bends: his weight pulls the low end, the middle trails behind
    const [bx, lag] = s.rope, y0 = roof(bx, s.seed) * k, y1 = Y(hy), dx = hx - bx, nx = [0.28, 0.58, 0.84].map((t) => [bx + dx * t + lag * Math.sin(Math.PI * Math.pow(t, 0.9)), mix(y0, y1, t)]);
    vine(g, [[bx, y0], ...nx, [hx, y1], [hx - 12, y1 + 16], [hx - (lag < 0 ? 34 : 14), y1 + 40]], bx + 2, 3.4);
  }
  if (name === "ready") hero(g, S, name, hx, Y(hy) + 1, { tall: T, on: "bootR", rim, warm });
  else if (s.splash) { splash(g, hx, ry + 14); hero(g, S, name, hx, ry - 40, { tall: T, on: "chest", rot, rim, warm }); splash(g, hx, ry + 16, 1); }
  else hero(g, S, name, hx, Y(hy), { tall: T, on: s.rope ? "handL" : "chest", rot, rim, warm });
  if (s.rope) { const a = [hx, Y(hy)]; vine(g, [[a[0] - 0.5, a[1] - 13], [a[0], a[1] - 6], [a[0], a[1] - 4]], 3, 2.6); }
  if (B) { if (s.shade) B.shade(40, 226 * k, 1.12, 0.30); B.body(); }
  near(g, H, s);
  g.fillStyle = lin(g, 0, H * 0.8, 0, H, [[0, "rgba(2,20,18,0)"], [1, "rgba(2,20,18,0.42)"]]); g.fillRect(0, H * 0.8, 390, H * 0.2);
  if (s.day < 0.5) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = lin(g, 120, 0, 390, 0, [[0, "rgba(40,70,90,0)"], [1, `rgba(28,46,72,${(0.5 - s.day) * 5.4})`]]); g.fillRect(0, 0, 390, H); g.restore(); }
  g.restore();
}

function open(g, S, s, H) { // out in the light
  valley(g, H, s); const big = s.big, [name, hx, hy, rot = 0] = s.him, Y = (v) => v * H, sun = [s.sun[0] - hx, Y(s.sun[1]) - Y(hy)], rim = { dir: sun, col: "#FFF6C8", a: 1, d: 2.4 }, warm = { dir: [-sun[0], -sun[1]], col: "#7CC8F0", a: 0.35 };
  if (s.away) { const [x, y, w] = s.away, im = S.img["ptero-glide"]; g.save(); g.translate(x, Y(y)); g.scale(-1, 1); g.globalAlpha = 0.92; g.imageSmoothingQuality = "high"; g.drawImage(im, -w / 2, 0, w, (w * im.height) / im.width); g.globalAlpha = 1; g.restore(); }
  if (s.burst) { // the last leaves of the crown fly apart behind him
    wall(g, rng(12), 1150, (q) => { const v = q(), y = H * (-0.04 + 1.1 * v), edge = 60 + 60 * Math.pow(Math.abs(v - 0.50) * 2, 1.5) * (v < 0.5 ? 1.9 : 0.9) + 34 * (noise(v * 9, 2) - 0.5) - (v > 0.40 && v < 0.66 ? 26 : 0), t = Math.pow(q(), 1.15); return [edge - 26 - t * 190, y, (v - 0.5) * 1.5, t]; }, LIT, 42);
    vine(g, [[-20, H * 0.10], [30, H * 0.17], [58, H * 0.27], [66, H * 0.36], [50, H * 0.42]], 9, 4);
  }
  if (s.cliff) { const y = Y(s.cliff); // the last tree's great limb, out in the sun
    put(g, relief(-10, y - 8, 330, 90, (X, Yy, o) => { const end = 300, th = mix(58, 15, ease(0, end, X)), c = y + th / 2 + 6 * Math.sin(X * 0.014), u = (Yy - c) / (th / 2); if (Math.abs(u) > 1 || X > end - 14 * u * u) { o.a = 0; return; } bark(u, X * 1.3, th, 6, o); const m = ease(-0.55, -0.95, u + 0.4 * (fbm(X * 0.05, Yy * 0.08, 4) - 0.5)); o.h += m * 5 * noise(X * 0.5, Yy * 0.5); const v = 0.6 + 0.6 * noise(X * 0.3, Yy * 0.3); o.r = mix(o.r * 1.9, 0.42 * v, m); o.g = mix(o.g * 1.30, 0.78 * v, m); o.b = mix(o.b * 1.1, 0.22 * v, m); o.a = clamp((1 - Math.abs(u)) * th * 0.6); }, [{ dir: [0.35, -0.85, 0.45], col: "#FFF3C0", k: 1.15 }], ["#7FB8C8", 0.55]), -10, y - 8);
    for (const [x, n, L, d] of [[8, 9, 54, 0], [70, 7, 34, 30], [262, 7, 34, 0], [292, 8, 40, 6]]) bank(g, x, y + d + 6, n, x + 5, LIT, L);
  }
  if (s.streak) trail(g, s.streak.map(([x, y]) => [x, Y(y)]), 26, "#FFB020", 1, "source-over");
  if (s.cliff) { soft(g, 2, (c) => { c.fillStyle = "rgba(10,40,16,0.45)"; c.beginPath(); c.ellipse(hx - 6, Y(hy) + 4, 34, 4, 0, 0, TAU); c.fill(); }); hero(g, S, name, hx, Y(hy) + 5, { tall: T * big, on: "ground", rot, rim, warm }); bank(g, 122, Y(hy) + 14, 5, 77, LIT, 20); }
  else hero(g, S, name, hx, Y(hy), { tall: T * big, on: "chest", rot, rim, warm });
  soft(g, 3, (c) => { const q = rng(8); for (const [x, y, a0] of [[-14, H + 6, -0.9], [404, H + 10, -2.3]]) for (let i = 0; i < 6; i++) { const L = 66 + q() * 40; F(c, x, y, a0 + (i / 5 - 0.5) * 1.5, L, L * 0.17, tone(DEEP, INK, 0.2)); } });
}
