// Gold Rush, round 3: a deep mine the camera follows down, a depth gauge at its side, a spiral-drill digger, and pixel edges all through.
import "../round-2/goldrush.js";
import { FONT, banked, bloom, clamp, css, cv, edgeLight, glow, hash, mix, ramp, word } from "../kit.js";
import { AW, DEEP, DIG, GEM, N, SKY, SPR, STRATA, beam, carried, coin, controls, fountain, mine, panned, vflip } from "../goldrush.js";
import { bits, low, sparks } from "./px.js";
/* ── the level, Normal: 80 rows down from the depot in four layers of 20, each harder to dig. Finds stand about six tiles apart, small ones near the top, the great nuggets at the bottom ── */
export const ROWS = 80, RD = "#FF3B5C"; const LAYERS = 4, EACH = ROWS / LAYERS;
STRATA[1] = ["#83394A", "#B65C68", "#42182A", "#E79098"]; STRATA[3] = ["#1D5562", "#378A94", "#0A2029", "#86F2E8"];
Object.assign(DEEP, { band: EACH * N, fade: 2000, blend: 0.965, seam: 0.006 });
/* loose soil, then packed clay full of stones, then slate in beds, then great blocks of hard rock: the ground looks as hard as it is */
DEEP.rock = (v, x, y, n, S) => {
  if (n === 0) return v;
  if (n === 1) { const i = Math.floor(x / 11), j = Math.floor(y / 9), h = hash(i, j, 41); if (h < 0.5) return v; const a = x - i * 11 - 3 - 5 * hash(i, j, 42), b = y - j * 9 - 3 - 3 * hash(i, j, 43), r = 1.6 + 1.9 * hash(i, j, 44), d = Math.hypot(a / 1.3, b) - r; return d < 0 ? mix(S(0), S(b < -r * 0.15 ? 3 : 1), 0.55) : d < 1 && b > 0 ? mix(v, S(2), 0.75) : v; }
  if (n === 2) { const w = y + Math.sin(x / 19) * 2.4 + Math.sin(x / 7 + y / 40) * 0.8, j = Math.floor(w / 8), b = w - j * 8, L = 19 + 12 * hash(j, 3, 51), u = x + 40 * hash(j, 7, 52), i = Math.floor(u / L), a = u - i * L, k = hash(i, j, 53); if (b < 1 || a < 1) return mix(v, S(2), 0.9); const q = mix(v, S(k > 0.5 ? 1 : 2), 0.16 + 0.26 * Math.abs(k - 0.5)); return b < 2 ? mix(q, S(3), 0.5) : b > 7 ? mix(q, S(2), 0.4) : q; }
  // the hardest: blocks with a lit upper-left edge and a dark one below, a cold fleck here and there
  const z = 17, I = Math.floor(x / z), J = Math.floor(y / z); let m = 99, m2 = 99, id = 0, nx = 0, ny = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = (I + p + 0.15 + 0.7 * hash(I + p, J + q, 61)) * z, cy = (J + q + 0.15 + 0.7 * hash(I + p, J + q, 62)) * z, d = Math.abs(x - cx) * 0.86 + Math.abs(y - cy); if (d < m) { m2 = m; m = d; id = hash(I + p, J + q, 63); nx = x - cx; ny = y - cy; } else if (d < m2) m2 = d; }
  const e = m2 - m; if (e < 1.5) return mix(S(2), "#04060F", 0.35); const up = nx + ny < 0; if (e < 3.4) return up ? mix(S(1), S(3), 0.55) : mix(S(2), S(0), 0.25); const q = mix(mix(S(0), S(2), 0.35), S(1), 0.08 + 0.5 * id); return hash(x >> 1, y >> 1, 64) > 0.992 ? mix(S(3), "#FFFFFF", 0.4) : q;
};
/* the rock in steps rather than a smooth shade: each tone a flat patch, with a checker where two meet */
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; DEEP.step = (v, x, y) => { const l = Math.max(1, (v[0] + v[1] + v[2]) / 3), s = 15 + l * 0.05, q = l / s, f = q - Math.floor(q), k = ((Math.floor(q) + (f > 0.3 + 0.4 * ((B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16) ? 1 : 0)) * s + 2) / l; return v.map((n) => n * k); };
const FINDS = [[1, 3, 1], [7, 5, 1], [5, 11, 2], [6, 17, 2], [1, 21, 2], [5, 25, 3], [1, 29, 1], [7, 31, 2], [2, 35, 3], [1, 41, 3], [7, 42, 3], [1, 47, 4], [7, 48, 2], [1, 55, 3], [7, 57, 2], [1, 62, 4], [7, 63, 4], [5, 70, 3], [2, 75, 4], [7, 78, 4]];
const ROCK = "3,2,r 8,3,o 5,5,r 3,8,r 6,9,r 1,10,r 8,14,# 2,14,o 5,15,c 2,17,o 8,18,o 5,20,r 2,23,o 8,25,r 1,26,o 5,27,# 8,28,r 5,30,o 1,32,r 6,33,c 7,36,r 3,37,o 3,40,# 1,43,# 6,45,# 3,45,r 5,48,c 7,51,o 3,51,r 3,54,r 8,55,o 1,57,# 5,58,# 7,60,o 1,60,o 3,62,o 5,64,# 1,64,r 5,67,o 8,67,# 2,69,# 2,72,# 8,72,# 4,74,o 7,76,# 1,79,r".split(" ").map((s) => s.split(","));
/** `path`: tunnel runs as [col, row, col, row]. */
function level(path, taken = []) {
  const g = Array.from({ length: ROWS + 20 }, (_, j) => Array.from({ length: 9 }, () => (j >= ROWS ? "#" : "."))); for (const [i, j, k] of ROCK) g[j][i] = k; for (const [i, j, k] of FINDS) if (!taken.includes(`${i},${j}`)) g[j][i] = String(k);
  for (const [a, b, d, e] of path) for (let j = Math.min(b, e); j <= Math.max(b, e); j++) for (let i = Math.min(a, d); i <= Math.max(a, d); i++) g[j][i] = "T"; return g.map((r) => r.join(""));
}
const OPEN = level([[4, 0, 4, 1]]), DOWN = [[4, 0, 4, 22], [4, 11, 5, 11], [4, 17, 6, 17], [3, 22, 4, 22], [3, 22, 3, 28], [3, 25, 5, 25], [3, 28, 4, 28], [4, 28, 4, 42], [4, 31, 7, 31], [2, 35, 4, 35], [4, 42, 5, 42]], GOT = ["5,11", "6,17", "5,25", "7,31", "2,35"], AT = 42, HALT = 33;
const MID = level(DOWN, GOT), HOME = level([...DOWN, [5, 42, 7, 42], [4, 42, 4, 47], [1, 47, 4, 47]], [...GOT, "7,42", "1,47"]), LOST = level([...DOWN, [5, 42, 7, 42]], [...GOT, "7,42"]);
/* ── the digger: tracks, a gold body with one round lamp-lit port, and most of all the drill, a steel spiral as wide as the tunnel ── */
const crisp = (s) => { for (let i = 3; i < s.d.length; i += 4) s.d[i] = s.d[i] > 0.45 ? 1 : 0; return s; }; for (const k of ["o", "#", "r", "c"]) crisp(SPR[k]);
const art = (w, h, draw) => { const t = cv(w, h), x = t.getContext("2d"); draw(x); const im = x.getImageData(0, 0, w, h).data; return { w, h, d: Float32Array.from(im, (v, i) => (i % 4 === 3 ? (v > 110 ? 1 : 0) : v)) }; };
const STEEL = ["#2B3360", "#5E6CA4", "#A8B8E4", "#EEF4FF", "#FFFFFF"], GOLD = ["#8A4604", "#D07E0A", "#FFBE1C", "#FFE46A", "#FFFBD0"];
/** The spiral: `put(along, across, colour)`, `len` long, `R` half as wide at its root. Broad steel turns stand proud of dark gold-lit grooves. */
function auger(put, len, R, turns = 3.6, spin = 0) {
  const at = (i, v) => { const t = i / len; if (i < 0 || t >= 1) return 0; const e = R * (1 - t) ** 0.86 + 0.6, u = v / e, p = (((t * turns + u * 0.2 + spin) % 1) + 1) % 1, on = p < 0.6; return Math.abs(v) <= (on ? e : e * 0.74) ? [u, p, on] : 0; };
  for (let i = -1; i <= len; i++) for (let v = -R - 2; v <= R + 2; v++) {
    const h = at(i, v); if (!h) { if (at(i, v - 1) || at(i, v + 1) || at(i - 1, v) || at(i + 1, v)) put(i, v, "#0A0C20"); continue; }
    const [u, p, on] = h, l = clamp(0.62 - u * 0.52 + (on ? (p < 0.14 ? 0.3 : p > 0.48 ? -0.22 : 0.04) : 0)); put(i, v, on ? css(ramp(STEEL, Math.round(l * 6) / 6)) : css(mix("#3A1E10", "#C87814", clamp(0.42 - u * 0.5))));
  }
}
const dot = (x, a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
const lumps = (x, L) => { for (const [a, b] of L) { dot(x, a - 1, b, 6, 4, "#7A3E02"); dot(x, a, b - 1, 4, 6, "#7A3E02"); dot(x, a, b, 4, 4, "#FFC21E"); dot(x, a, b, 2, 2, "#FFFBD0"); dot(x, a + 3, b + 3, 1, 1, "#D07E0A"); } };
const RIGHT = (load) => art(56, 34, (x) => {
  if (load) lumps(x, [[4, 5], [9, 3], [14, 5]]);
  dot(x, 1, 8, 27, 16, "#2A1404"); GOLD.slice().reverse().forEach((q, i) => dot(x, 2, [9, 10, 13, 18, 21][i], 25, [1, 3, 5, 3, 2][i], q)); dot(x, 2, 9, 1, 14, "#FFE46A"); for (const k of [3, 7, 11]) { dot(x, k + 1, 19, 2, 1, "#2A1404"); dot(x, k, 20, 2, 2, "#2A1404"); }
  // the port: thick glass with the cab's own light behind it
  for (const [a, b, w, h, q] of [[13, 8, 11, 11, "#2A1404"], [12, 10, 13, 7, "#2A1404"], [14, 9, 9, 9, "#1470B4"], [13, 11, 11, 5, "#1470B4"], [14, 10, 8, 6, "#35C4F4"], [15, 10, 5, 3, "#BDF6FF"], [15, 10, 2, 2, "#FFFFFF"]]) dot(x, a, b, w, h, q);
  dot(x, 5, 1, 3, 8, "#2A1404"); dot(x, 6, 2, 1, 7, "#8A96C4"); // the stack
  dot(x, 27, 3, 6, 27, "#0A0C20"); STEEL.slice().reverse().forEach((q, i) => dot(x, 28, [4, 6, 11, 18, 24][i], 4, [2, 5, 7, 6, 5][i], q)); dot(x, 28, 9, 4, 1, "#3A4474"); dot(x, 28, 23, 4, 1, "#171C3C"); // the collar
  dot(x, 1, 24, 28, 10, "#0A0C20"); dot(x, 0, 26, 30, 6, "#0A0C20"); dot(x, 2, 25, 26, 1, "#A8B8E4"); dot(x, 2, 32, 26, 1, "#5E6CA4"); for (let k = 3; k < 28; k += 5) { dot(x, k, 27, 4, 4, "#8A98CC"); dot(x, k + 1, 28, 2, 2, "#1B2146"); } for (let k = 2; k < 28; k += 3) { dot(x, k, 24, 1, 1, "#5E6CA4"); dot(x, k, 33, 1, 1, "#3A4474"); }
  auger((i, v, q) => dot(x, 33 + i, 16 + v, 1, 1, q), 22, 13);
});
const TALL = (load) => art(32, 60, (x) => { // the drill at its foot, the hopper on top
  if (load) lumps(x, [[7, 4], [13, 2], [19, 4], [10, 7], [16, 7]]);
  for (const a of [0, 26]) { dot(x, a, 9, 6, 24, "#0A0C20"); dot(x, a + 1, 8, 4, 26, "#0A0C20"); for (let k = 10; k < 32; k += 3) { dot(x, a + 1, k, 4, 2, "#8A98CC"); dot(x, a + 1, k, 4, 1, "#C8D4F4"); } }
  dot(x, 5, 9, 22, 24, "#2A1404"); GOLD.slice().reverse().forEach((q, i) => dot(x, [6, 7, 10, 18, 23][i], 10, [1, 3, 8, 5, 3][i], 22, q)); dot(x, 6, 10, 20, 1, "#FFFBD0"); dot(x, 7, 12, 18, 1, "#8A4604");
  for (const [a, b, w, h, q] of [[11, 14, 11, 13, "#2A1404"], [10, 16, 13, 9, "#2A1404"], [12, 15, 9, 11, "#1470B4"], [11, 17, 11, 7, "#1470B4"], [12, 16, 8, 8, "#35C4F4"], [12, 16, 5, 4, "#BDF6FF"], [12, 16, 2, 2, "#FFFFFF"]]) dot(x, a, b, w, h, q);
  for (const k of [7, 23]) dot(x, k, 29, 2, 2, "#FFFBE0");
  dot(x, 3, 31, 26, 5, "#0A0C20"); [["#FFFFFF", 4, 2], ["#EEF4FF", 6, 5], ["#A8B8E4", 11, 7], ["#5E6CA4", 18, 6], ["#2B3360", 24, 4]].forEach(([q, a, w]) => dot(x, a, 32, w, 3, q));
  auger((i, v, q) => dot(x, 16 + v, 35 + i, 1, 1, q), 24, 12, 4);
});
Object.assign(DIG, { right: RIGHT(true), down0: TALL(false), down: TALL(true) }); DIG.up0 = vflip(DIG.down0); DIG.up = vflip(DIG.down);
/* ── depth: a readout, and under it the four layers in one slim run, lit as far as the digger has gone. It never shows the finds ── */
const GAUGE = { x: 15 };
function gauge(c, W, H, row, { red = false } = {}) {
  const depth = Math.floor(row) + 1, x = GAUGE.x, y0 = 68, y1 = H - 88, gap = 3, h = (y1 - y0 - gap * (LAYERS - 1)) / LAYERS, at = (r) => { const n = Math.min(LAYERS - 1, Math.floor(r / EACH)); return y0 + n * (h + gap) + ((r - n * EACH) / EACH) * h; }, y = at(row + 0.5);
  let X = 10; c.save(); c.textBaseline = "middle"; c.lineJoin = "round"; c.font = `800 14px ${FONT}`; for (const [s, col] of [["Depth ", "#E9E2FF"], [String(depth), red ? "#FF8A8A" : "#FFD84A"], [` of ${ROWS}`, "#E9E2FF"]]) { c.strokeStyle = "rgba(14,6,26,.92)"; c.lineWidth = 4.5; c.strokeText(s, X, 22); X += c.measureText(s).width; } X = 10; for (const [s, col] of [["Depth ", "#E9E2FF"], [String(depth), red ? "#FF8A8A" : "#FFD84A"], [` of ${ROWS}`, "#E9E2FF"]]) { c.fillStyle = col; c.fillText(s, X, 22); X += c.measureText(s).width; } c.restore();
  for (let n = 0; n < LAYERS; n++) {
    const a = y0 + n * (h + gap), st = STRATA[n], col = red ? mix(st[1], RD, 0.55) : mix(st[1], st[3], 0.45), to = clamp((y - a) / h) * h; c.fillStyle = "rgba(8,4,24,.85)"; c.fillRect(x - 6, a - 1.5, 12, h + 3); c.fillStyle = css(mix(col, "#0A0618", 0.6)); c.fillRect(x - 4.5, a, 9, h); if (to > 0) { c.fillStyle = css(mix(col, "#FFFFFF", 0.14)); c.fillRect(x - 4.5, a, 9, to); c.fillStyle = "rgba(255,255,255,.42)"; c.fillRect(x - 4.5, a, 3, to); }
  }
  bits(c, x, y0 - 14, 1.5, ["00001110000", "00111111100", "11111111111", "01100000110", "01101110110", "01101110110"], red ? "#E8566A" : "#FFC23A"); // home, at the top
  glow(c, x, y, 26, red ? RD : "#FFB52E", 0.95); bits(c, x, y + 1, 1.5, ["11111111111", "11111111111", "01111111110", "00111111100", "00111111100", "00011111000", "00001110000", "00000100000"], red ? "#FF6A6A" : "#FFD23A");
}
/* ── coins and molten gold in square steps ── */
const coins = (c, W, H, L) => { for (const [x, y, r] of L) glow(c, x, y, r * 2.8, "#FFB01E", 0.5); low(c, W, H, 2, (k) => L.forEach((a) => coin(k, ...a))); };
const jets = (c, W, H, x, y, J) => { glow(c, x, y - 60, 190, "#FF9A1E", 0.5); low(c, W, H, 3, (k) => fountain(k, x, y, J)); };
const chip = (c, x, y, s, st = 3) => { c.fillStyle = "#1C1220"; c.fillRect(x - s / 2 + 1.5, y - s / 2 + 1.5, s, s); c.fillStyle = STRATA[st][1]; c.fillRect(x - s / 2, y - s / 2, s, s); c.fillStyle = css(mix(STRATA[st][3], "#FFFFFF", 0.35)); c.fillRect(x - s / 2, y - s / 2, s, s * 0.34); c.fillRect(x - s / 2, y - s / 2, s * 0.3, s); };
const camAt = (W, H, row, k = H > 700 ? 0.47 : 0.38) => Math.max(0, Math.round(SKY + (row + 0.5) * N - (H / (W / AW)) * k)), layer = (row) => Math.min(LAYERS - 1, Math.floor(row / EACH));
/** The whole level at once, dug as far as mid-play: the tall strip beside the mid-play screen. */
export function strip(c, W, H) { const m = mine(c, W, H, { map: MID, dig: { x: 4.6, y: AT, face: "right" } }); beam(c, m, "right"); bloom(c, 7, 0.4); return m; }
export const stripH = (W) => Math.round(((SKY + ROWS * N + 10) * W) / AW), stripCam = (W, H) => (camAt(W, H, AT) * W) / AW;
const falling = (m, L) => L.map(([dx, dy, r, t, q]) => [m.X + dx * N * m.K, m.Y + dy * N * m.K, r, t, q]);
/** The buttons, so a later fix can swap them. */
export const UI = { controls };
export const scenes = {
  start(c, W, H) { const m = mine(c, W, H, { map: OPEN, dig: { x: 4, y: 0.7, face: "down", spr: "down0" } }); beam(c, m, "down"); gauge(c, W, H, 0); UI.controls(c, W, H, 3); bloom(c, 7, 0.36); },
  mid(c, W, H) {
    const m = mine(c, W, H, { map: MID, dig: { x: 4.6, y: AT, face: "right" }, cam: camAt(W, H, AT) }); beam(c, m, "right"); const tx = m.X + 73; glow(c, tx, m.Y - 2, 26, "#FFB04A", 0.9);
    // the bit biting: a few square chunks of this layer's own rock, and two hot sparks
    for (const [dx, dy, s] of [[-8, -34, 11], [10, -25, 8], [-18, 27, 9], [6, 30, 12]]) chip(c, tx + dx, m.Y + dy, s, layer(AT)); sparks(c, tx - 4, m.Y - 2, [[-0.75, 34, 7], [0.7, 32, 6]], "#FFC24A");
    carried(c, m.X - 2, m.Y - 46, "38"); gauge(c, W, H, AT); UI.controls(c, W, H, 2); bloom(c, 7, 0.36);
  },
  // Home with the load that fills the vault: the view lifts, the roof glows and the first gold breaks out.
  win1(c, W, H) { const [x, y] = panned(c, W, H, H * 0.17, { map: HOME, dig: { x: 4, y: 0.95, face: "up", spr: "up0" }, run: 0.42 }); glow(c, x, y + 6, 230, "#FFB01E", 0.9); jets(c, W, H, x, y + 6, [[-150, -300, 0.62, 9, 8], [150, -300, 0.62, 9, 8], [-58, -420, 0.72, 11, 9], [62, -410, 0.72, 11, 9]]); glow(c, x, y + 6, 74, "#FFFFFF", 1); coins(c, W, H, [[x - 98, y - 66, 14, 0.9, 0.3], [x + 104, y - 58, 15, 0.7, -0.4], [x - 30, y - 112, 14, 0.6, 0.8]]); bloom(c, 9, 0.4); },
  win2(c, W, H) {
    const tall = H > 700, [x, y] = panned(c, W, H, H * 0.37, { map: HOME, run: 1.2 }), k = Math.sqrt(H / 792); glow(c, x, y, 360, "#FFB01E", 0.95); jets(c, W, H, x, y + 8, [[-235, -520, 1.3], [235, -520, 1.3], [-165, -640, 1.42], [165, -640, 1.42], [-82, -700, 1.5], [84, -700, 1.5], [0, -716, 0.84]].map(([a, b, T]) => [a, b * k, T * k, 13, 12])); glow(c, x, y, 120, "#FFFFFF", 1);
    coins(c, W, H, [[0.1, 0.17, 19, 0.9, 0.3], [0.9, 0.15, 20, 0.7, -0.4], [0.3, 0.045, 17, 0.6, 0.8], [0.72, 0.05, 18, 1, 0.2]].map(([a, b, ...o]) => [W * a, H * b, ...o])); const b = tall ? 0.6 : 0.615; word(c, W, H * b, "VAULT", W * 0.93); word(c, W, H * b + W * 0.315, "FULL", W * 0.93); bloom(c, 10, 0.36);
  },
  win3(c, W, H) {
    const tall = H > 700, [x, y] = panned(c, W, H, H * (tall ? 0.22 : 0.19), { map: HOME, run: 1.2 }), k = tall ? 1 : 0.86; glow(c, x, y, 300, "#FFB01E", 0.85); jets(c, W, H, x, y + 6, [[-170, -390, 0.95, 11, 10], [170, -390, 0.95, 11, 10], [-60, -480, 1.05, 12, 10], [64, -470, 1.05, 12, 10]].map(([a, b, T, p, q]) => [a, b * k, T * k, p, q])); glow(c, x, y, 80, "#FFFFFF", 0.95);
    const w = W * (tall ? 0.74 : 0.68), b = H * (tall ? 0.425 : 0.43); word(c, W, b, "VAULT", w); word(c, W, b + w * 0.335, "FULL", w); edgeLight(c, W, H, "#FFA81E", 0.2); bloom(c, 9, 0.38); banked(c, W, H, [], true, H * (tall ? 0.66 : 0.735));
  },
  // The buzzer, and home is still a long way up: the gauge shows how far. The hopper drops open and the load goes back down the shaft.
  loss1(c, W, H) { const m = mine(c, W, H, { map: LOST, dig: { x: 4, y: HALT, face: "up", spr: "up" }, lamp: 0.8, mood: "red", cam: camAt(W, H, HALT, 0.36) }); coins(c, W, H, falling(m, [[0, 1, 13, 0.9, 0.2], [-0.2, 1.6, 12, 0.7, 0.7], [0.18, 2.2, 13, 0.8, -0.4]])); carried(c, m.X, m.Y - 80, "31", true); glow(c, m.X, m.Y + 24, 60, "#FFB01E", 0.8); gauge(c, W, H, HALT, { red: true }); UI.controls(c, W, H, 1, 0.5); bloom(c, 8, 0.4); },
  loss2(c, W, H) { const m = mine(c, W, H, { map: LOST, dig: { x: 4, y: HALT, face: "up", spr: "up0" }, lamp: 0.4, mood: "red", cam: camAt(W, H, HALT, 0.36) }), L = []; for (let i = 0; i < 16; i++) L.push([((i * 37) % 11) / 11 * 0.5 - 0.25, 1.5 + i * 0.5 + i * i * 0.004, 11.5 + ((i * 13) % 4), 0.55 + ((i * 29) % 5) / 10, i * 0.9]); coins(c, W, H, falling(m, L)); carried(c, m.X, m.Y - 80, "9", true); gauge(c, W, H, HALT, { red: true }); UI.controls(c, W, H, 1, 0.3); bloom(c, 8, 0.4); },
  loss3(c, W, H) { const m = mine(c, W, H, { map: LOST, dig: { x: 4, y: HALT, face: "up", spr: "up0" }, lamp: 0.12, mood: "red", cam: camAt(W, H, HALT, H > 700 ? 0.36 : 0.27) }), [x, fy] = m.at(4, AT), by = Math.min(fy + 6, H - 14); coins(c, W, H, [[-9, 0, 13, 0.9, 0.4], [13, 1, 13, 0.8, 1], [35, 1, 13, 0.95, 0.1], [2, -18, 13, 0.85, 0.7], [24, -17, 12, 0.8, 0.3], [12, -35, 13, 0.9, 0.2]].map(([a, b, ...o]) => [x + a, by + b, ...o])); glow(c, x, by, 120, "#FF9A1E", 0.6); carried(c, m.X, m.Y - 80, "0", true); gauge(c, W, H, HALT, { red: true }); edgeLight(c, W, H, RD, 0.26); bloom(c, 8, 0.38); banked(c, W, H, [], false, H * 0.56); },
};
