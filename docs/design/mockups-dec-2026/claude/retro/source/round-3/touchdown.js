// Touchdown, round 3: the first trial's pixel moon without its planet, a pad lit by small lamps in place of beams, and the lander, fire, wind and fuel in pixels.
import { TAU, banked, bloom, css, cv, edgeLight, glow, lerp, mix, rng, shock, word } from "../kit.js";
import { AM, CY, FEET, GD, GN, K, RD, bit, controls, dial, fire, lander, vecOf } from "../touchdown.js";
import { moon } from "./moon.js";
import { low, pixel, puff, spark, sparks } from "./px.js";
const hull = {}; K.tex = (dead) => { const k = dead ? 1 : 0; if (!hull[k]) { hull[k] = cv(42, 35); const x = hull[k].getContext("2d"); pixel(x, `hull${k}`, 21, 17.5, 42, 35, 1, (p) => { p.scale(42 / 62, 35 / 52); vecOf(dead)(p); }); } return hull[k]; };
/** The burn in hard squares, white at the nozzle. */
K.flame = (c, L) => { const q = 3, n = Math.round(L / q), z = rng(5), F = ["#FFFFFF", "#FFF3A8", "#FFC83A", "#FF7A2E", "#E23A7A"]; glow(c, 0, 16 + L * 0.3, L * 0.95, "#FF9A2E", 0.6); for (let j = 0; j < n; j++) { const t = j / n, w = Math.max(1, Math.round(lerp(4, 1, t) + (j % 3 === 0 ? 0.8 : 0))); c.fillStyle = F[Math.min(4, Math.floor(t * 5 + z() * 0.7))]; c.fillRect((-w * q) / 2, 16 + j * q, w * q, q + 0.1); if (w > 2) { c.fillStyle = F[Math.min(4, Math.floor(t * 5) + 1)]; c.fillRect((-w * q) / 2, 16 + j * q, q, q + 0.1); c.fillRect((w * q) / 2 - q, 16 + j * q, q, q + 0.1); } } };
const smoke = (c, x, y, r, a, w = 0) => puff(c, x, y, r, a * 0.8, w);
/* ── the pad: a steel deck painted in its three zones, green in the middle, yellow each side, red at the ends, with a row of small soft lamps let into it ── */
const SOFT = { 2: "#9CF7C0", 1: "#FFE08A", 0: "#FF9A80" }, PAINT = { 2: "#2FD673", 1: "#FFC22E", 0: "#F0452F" }, zone = (u) => (Math.abs(u) < 0.115 ? 2 : Math.abs(u) < 0.32 ? 1 : 0);
/** `on` 0 dark to 1 lit; `win` turns every lamp gold. */
function pad(c, x, y, { w = 190, on = 1, win = 0, s = 1 } = {}) {
  const q = 1.5 * (s < 1 ? 1 : 1), X = Math.round((x - w / 2) / q) * q, n = Math.round(w / q), R = (a, b, ww, h, col, al = 1) => { c.fillStyle = css(col, al); c.fillRect(X + a * q, y + b * q, ww * q, h * q); }, T = ["#15102E", "#2A2350", "#4A4180", "#7D74B4", "#B9B3E0"];
  for (const k of [0.13, 0.37, 0.63, 0.87]) { const a = Math.round(n * k); R(a - 2, 8, 4, Math.round(15 * s), T[1]); R(a - 2, 8, 1, Math.round(15 * s), T[3]); if (s === 1) R(a - 5, 22, 10, 2, T[2]); }
  if (s === 1) for (let j = 0; j < 13; j++) { R(Math.round(n * 0.13) + 2 + j * 2, 9 + j, 2, 1, T[2]); R(Math.round(n * 0.87) - 4 - j * 2, 9 + j, 2, 1, T[2]); }
  R(0, 0, n, 9, T[1]); R(0, 0, n, 1, T[4]); R(0, 1, n, 1, T[2]); R(1, 8, n - 2, 1, T[0]); R(-2, 2, 2, 5, T[2]); R(n, 2, 2, 5, T[2]);
  // the paint: a bright lip, a flat face, a shaded foot, and a dark joint where one zone meets the next. It is colour on steel, so it throws no light upward
  for (let i = 0; i < n; i++) { const z = zone((i + 0.5) / n - 0.5), col = win ? GD : PAINT[z], k = 0.3 + 0.7 * on, joint = i > 0 && zone((i - 0.5) / n - 0.5) !== z; if (joint) { R(i, 0, 1, 8, T[0]); continue; } R(i, 0, 1, 1, mix(T[2], mix(col, "#FFFFFF", 0.45), k)); R(i, 1, 1, 5, mix(T[1], mix(col, "#1A0E30", 0.14), k)); R(i, 6, 1, 2, mix(T[1], mix(col, "#1A0E30", 0.46), k)); }
  // lamps, evenly inside each zone so none sits on a joint
  const lamps = [[-0.5, -0.32, 2], [-0.32, -0.115, 3], [-0.115, 0.115, 3], [0.115, 0.32, 3], [0.32, 0.5, 2]].flatMap(([a, b, m]) => { const k = s === 1 ? m : 1; return Array.from({ length: k }, (_, i) => Math.round((0.5 + a + ((i + 0.5) / k) * (b - a)) * n)); }); for (const a of lamps) { const z = zone(a / n - 0.5), col = win ? GD : SOFT[z], k = on * (win ? 1 : [0.75, 0.85, 1][z]), h = z === 2 ? 3 : 2; R(a - 2, 3, 4, 4, T[0]); R(a - 1, 3.5, 2, h, mix(T[2], col, k)); if (k > 0.4) { R(a - 1, 3.5, 1, 1, "#FFFFFF", 0.75 * k); glow(c, X + a * q, y + 4.5 * q, (z === 2 ? 10 : 8) * (s < 1 ? 0.9 : 1), col, 0.4 * k); } }
  for (const a of [-4, n + 3]) { R(a, -7, 1, 11, T[3]); R(a - 1, -9, 3, 2, mix("#3A2A4E", win ? GD : "#E88AA0", 0.25 + 0.6 * on)); if (on > 0.4) glow(c, X + a * q, y - 8 * q, 9, win ? GD : "#E88AA0", 0.5 * on); }
}
/** The dials, the pad lights' place (the first one's centre) and the buttons, so a later fix can swap them. */
export const UI = { controls, lamps: (W) => [W - 121, 31], dials: (c, W, v) => low(c, W, 64, 1, (x) => ["down", "side", "tilt"].forEach((k, i) => dial(x, 31 + i * 49, 31, v[i], k))) };
/* ── instruments: the dials stay; the pad lights are square lamps and the fuel a column of cells ── */
function hud(c, W, H, { v = [0.3, 0.5, 0.5], done = 0, now = done, fuel = 1, dead = false } = {}) {
  UI.dials(c, W, v); const [lx, ly] = UI.lamps(W);
  for (let i = 0; i < 5; i++) { const x = lx + i * 23, y = ly, on = i < done, cur = i === now && !dead; if (on) glow(c, x, y, 17, GN, 0.75); pixel(c, `pl${on}${cur}`, x, y, 18, 18, 1.5, (k) => { k.fillStyle = on ? "#C8FFD6" : cur ? "#FFFFFF" : "#6A62A0"; k.beginPath(); k.roundRect(0, 0, 18, 18, 3.6); k.fill(); k.fillStyle = "#0A0626"; k.beginPath(); k.roundRect(1.5, 1.5, 15, 15, 2.4); k.fill(); if (on) { k.fillStyle = "#4BE88A"; k.fillRect(3, 3, 12, 12); k.fillStyle = "#D8FFE4"; k.fillRect(3, 3, 6, 3); } }); }
  const n = 22, x = W - 15, y0 = 62, h = (H * 0.33) / n, col = fuel > 0.45 ? CY : fuel > 0.2 ? AM : RD, m = Math.round(fuel * n); for (let i = 0; i < n; i++) { const on = i >= n - m; c.fillStyle = "rgba(8,5,38,.75)"; c.fillRect(x - 5.5, y0 + i * h - 1, 11, h); c.fillStyle = on ? css(mix(col, "#FFFFFF", 0.1)) : i === n - 1 && !fuel ? RD : "rgba(150,130,220,.28)"; c.fillRect(x - 4, y0 + i * h, 8, h - 2); if (on) { c.fillStyle = "rgba(255,255,255,.6)"; c.fillRect(x - 4, y0 + i * h, 3, h - 2); } } if (m) glow(c, x, y0 + (n - m / 2) * h, 30, col, 0.3, m * 0.12); else glow(c, x, y0 + (n - 0.5) * h, 24, RD, 0.9);
}
/** Wind: short runs of squares, brighter at the front. */
function gust(c, W, y0, y1, n, seed = 3) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = Math.round((r() * W) / 1.5) * 1.5, y = Math.round(lerp(y0, y1, r()) / 1.5) * 1.5, l = 12 + Math.floor(r() * 26); for (let j = 0; j < l; j++) { c.fillStyle = css("#FFD6EE", 0.06 + 0.5 * (j / l)); c.fillRect(x + j * 1.5, y - (j > l * 0.6 ? 1.5 : 0), 1.6, 1.5); } } }
const place = (W, H) => { const big = H > 700; return H - (big ? 176 : 156); }, prof = (W, y, px, w) => [[-2, y - 34], [px - w / 2 - 66, y - 30], [px - w / 2 - 14, y + 34], [px + w / 2 + 14, y + 34], [px + w / 2 + 52, y + 10], [W + 4, y - 24]];
function field(c, W, H, { px = W * 0.5, on = 1, mood = "day", blow = 0, w = 190 } = {}) { const y = Math.round(place(W, H) / 1.5) * 1.5; moon(c, W, H, prof(W, y, px, w), { mood, lights: on > 0.3 ? [[px, y + 26, 60, "#2A7A5A", 0.7 * on]] : [] }); if (blow) gust(c, W, H * 0.14, H * 0.6, blow); pad(c, px, y, { w, on }); return { y, px }; }
/** The pulled-back view of the finish: all five pads, each on its own shelf. */
function valley(c, W, H, lit, mood = "day", on = null) {
  const q = (v) => Math.round(v / 1.5) * 1.5, X = (on ? [0.1, 0.28, 0.62, 0.78, 0.92] : [0.1, 0.3, 0.5, 0.7, 0.9]).map((k) => q(k * W)), Y = [0.8, 0.735, 0.85, 0.745, 0.81].map((k) => q(k * H)), pw = 57, P = [[-2, Y[0] + 15]];
  X.forEach((x, i) => { P.push([x - pw / 2 - 5, Y[i] + 15], [x + pw / 2 + 5, Y[i] + 15]); if (on && i === 1) P.push([W * 0.37, H * 0.82], [W * 0.5, H * 0.82]); }); P.push([W + 4, Y[4] + 12]); moon(c, W, H, P, { mood, hz: 0.62, lights: X.flatMap((x, i) => (lit[i] ? [[x, Y[i] + 14, 40, "#8A6A1E", 0.9]] : [])) });
  X.forEach((x, i) => pad(c, x, Y[i], { w: pw, s: 0.6, on: on ? on[i] : lit[i] ? 1 : 0.5, win: lit[i] ? 1 : 0 })); return { X, Y };
}
/** A pad's beacon going up: one bright square star climbing, with its trail stepping down behind it. `k`: how far up it is. */
function beacon(c, x, y, top, { burst = false } = {}) {
  const n = 15; for (let i = n; i > 0; i--) { const t = i / n, yy = lerp(top, y - 6, t), s = lerp(8, 2.5, t); c.fillStyle = css(mix("#FFF3B0", "#FF8A2A", t), 0.95 - 0.75 * t); c.fillRect(Math.round(x - s / 2), Math.round(yy), s, s); } glow(c, x, top, burst ? 84 : 46, "#FFB52E", 0.85);
  const g = burst ? 5 : 3.5; for (const [u, v, a] of [[0, 0, 1], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [2, 0, 0.85], [-2, 0, 0.85], [0, 2, 0.85], [0, -2, 0.85], [3, 0, 0.5], [-3, 0, 0.5], [0, 3, 0.5], [0, -3, 0.5]]) { c.fillStyle = css(Math.abs(u) + Math.abs(v) < 2 ? "#FFFFFF" : "#FFD84A", a); c.fillRect(x + (u - 0.5) * g, top + (v - 0.5) * g, g, g); }
  if (burst) for (const q of [-2.36, -0.78, 0.78, 2.36]) for (const [d, s] of [[24, 9], [38, 6]]) spark(c, x + Math.cos(q) * d, top + Math.sin(q) * d, s, "#FFC23A", d > 30 ? 0.7 : 1);
}
const BIG = [["dome", -18, -168, -0.5, 1.8], ["left", -148, -72, -0.8, 1.75], ["right", 78, -112, 0.7, 1.6], ["leg", -112, 34, -1.3, 1.5], ["leg", 92, 10, 1.1, 1.45], ["noz", -78, -148, 0.6, 1.7]];
const blast = (c, W, H, x, y, r, a = 1) => { glow(c, x, y, r * 2.4, "#FF6A1E", 0.7 * a); low(c, W, H, 3, (k) => fire(k, x, y, r, a)); };
const title = (c, W, H, big, small) => { const w = W * (H > 700 ? 0.84 : 0.8), b = H * (H > 700 ? big : small); word(c, W, b, "COURSE", w); word(c, W, b + w * 0.25, "CLEAR", w * 0.86); };
export const scenes = {
  start(c, W, H) { field(c, W, H, { px: W * 0.6 }); lander(c, W * 0.22, H * 0.25, { rot: 0.14, thrust: 0.35 }); hud(c, W, H, { v: [0.24, 0.6, 0.56], done: 0, fuel: 1 }); UI.controls(c, W, H); bloom(c, 7, 0.26); },
  mid(c, W, H) { field(c, W, H, { blow: 16 }); lander(c, W * 0.38, H * 0.36, { rot: 0.12, thrust: 0.9 }); hud(c, W, H, { v: [0.56, 0.66, 0.6], done: 2, fuel: 0.52 }); UI.controls(c, W, H, { press: true }); bloom(c, 7, 0.28); },
  // The fifth pad: down safely. Every lamp turns gold, one pad after the next, and each sends its beacon up.
  win1(c, W, H) { const v = valley(c, W, H, [1, 1, 1, 0, 0]); [0.2, 0.34, 0.56].forEach((k, i) => beacon(c, v.X[i], v.Y[i], H * k, { burst: i === 0 })); lander(c, v.X[4] - 2, v.Y[4] - FEET * 0.8, { s: 0.8 }); hud(c, W, H, { v: [0, 0.5, 0.5], done: 5, fuel: 0.18 }); bloom(c, 9, 0.36); },
  // All five are up, and the lander climbs through them.
  win2(c, W, H) {
    const v = valley(c, W, H, [1, 1, 1, 1, 1], "gold"), x = W / 2, y = H * 0.2; glow(c, x, y, 220, "#FFC23A", 0.6); [0.3, 0.13, 0, 0.12, 0.31].forEach((k, i) => i !== 2 && beacon(c, v.X[i], v.Y[i], H * k, { burst: true }));
    for (let j = 0; j < 46; j++) { const t = j / 46, yy = lerp(y + 60, H * 0.84, t), w = 5 + Math.round(t * 7 + (j % 3 === 0 ? 1 : 0)); for (let i = -w; i <= w; i++) { const e = 1 - Math.abs(i) / (w + 1); c.fillStyle = css(mix("#FF8A2A", "#FFFBE0", e ** 1.5), (1 - t) ** 0.9 * (0.3 + 0.65 * e)); c.fillRect(x + i * 3 - 1.5, yy, 3, (H * 0.84 - y - 60) / 46 + 0.3); } }
    lander(c, x, y, { s: 1.4, thrust: 1.1 }); title(c, W, H, 0.5, 0.5); bloom(c, 10, 0.4);
  },
  win3(c, W, H) { const v = valley(c, W, H, [1, 1, 1, 1, 1], "gold"); glow(c, W / 2, 0, 230, "#FFE58A", 0.85); for (const [i, k] of [[0, 0.62], [1, 0.66], [3, 0.65], [4, 0.61]]) beacon(c, v.X[i], v.Y[i], H * k); title(c, W, H, 0.17, 0.18); bloom(c, 10, 0.38); banked(c, W, H, [], true, H * (H > 700 ? 0.46 : 0.51)); },
  // Crash: a foot misses the edge of the pad.
  crash1(c, W, H) { const { y } = field(c, W, H, { px: W * 0.4 }), x = W * 0.76, Y = y - 14; glow(c, x - 12, Y + 24, 110, "#FF7A2A", 0.9); for (let i = 7; i > 0; i--) { c.fillStyle = css("#FFB45A", 0.5 * (1 - i / 8)); c.fillRect(x - i * 9 - 14, Y - i * 24 - 10, 28 - i * 2.4, 4.5); } lander(c, x, Y, { rot: 0.4, thrust: 0 }); glow(c, x - 22, Y + 18, 40, "#FFFFFF", 1); shock(c, x - 22, Y + 18, 46, "#FFC24A", 3, 0.9, 0.5); sparks(c, x - 22, Y + 18, [[-2.7, 66, 10], [-2, 52, 8], [-0.3, 58, 9]]); hud(c, W, H, { v: [0.96, 0.9, 0.82], done: 2, fuel: 0.4 }); UI.controls(c, W, H, { a: 0.45 }); bloom(c, 8, 0.34); },
  crash2(c, W, H) {
    const { y } = field(c, W, H, { px: W * 0.4, on: 0.3, mood: "red" }), x = W * 0.66, Y = y - 62; shock(c, x, Y, 128, "#FFB04A", 4, 0.75); blast(c, W, H, x, Y, 78);
    for (const [k, dx, dy, r, s] of BIG) { for (let i = 4; i > 0; i--) { const t = 1 - i / 6, z = 13 - i * 2; c.fillStyle = css(mix("#FFD24A", "#FF5A2A", i / 5), 0.9 - i * 0.17); c.fillRect(x + dx * t - z / 2, Y + dy * t - z / 2, z, z); } bit(c, k, x + dx, Y + dy, r, s * 1.12); } hud(c, W, H, { v: [1, 0.95, 0.9], done: 2, fuel: 0.4, dead: true }); bloom(c, 9, 0.38);
  },
  crash3(c, W, H) {
    const { y, px } = field(c, W, H, { px: W * 0.4, on: 0.1, mood: "red" }); for (const [dy, r, a] of [[-60, 34, 0.8], [-120, 42, 0.6], [-190, 50, 0.4]]) smoke(c, W * 0.78 + dy * 0.12, y + 10 + dy, r, a, 0.3);
    blast(c, W, H, W * 0.79, y + 4, 30, 0.9); bit(c, "right", W * 0.87, y + 10, -0.32, 1.5); bit(c, "left", W * 0.15, y + 44, 0.42, 1.5); bit(c, "dome", px + 30, y - 18, 0.24, 1.5); bit(c, "leg", px - 44, y - 12, 1.52, 1.2); bit(c, "noz", W * 0.64, y + 52, -0.5, 1.3); edgeLight(c, W, H, RD, 0.25); bloom(c, 8, 0.32); banked(c, W, H, [], false, H * 0.4);
  },
  // Out of fuel: the engine coughs, then dies.
  fuel1(c, W, H) { field(c, W, H, { px: W * 0.56 }); const x = W * 0.36, y = H * 0.36; for (const [dx, dy, r, a, w] of [[2, 50, 12, 1, 0.9], [-8, 80, 15, 0.95, 0.5], [6, 114, 19, 0.75, 0.2], [-10, 154, 23, 0.5, 0]]) smoke(c, x + dx, y + dy, r, a, w); lander(c, x, y, { rot: 0.12, thrust: 0.34 }); sparks(c, x - 1, y + 22, [[1.15, 52, 8], [2.05, 46, 8]]); hud(c, W, H, { v: [0.55, 0.58, 0.56], done: 3, fuel: 0 }); UI.controls(c, W, H, { press: true }); bloom(c, 7, 0.28); },
  // The lander drops, and the pads it will never reach go dark one after the next.
  fuel2(c, W, H) { valley(c, W, H, [0, 0, 0, 0, 0], "red", [0, 0, 0.45, 1, 1]); const x = W * 0.42, y = H * 0.46; for (const [dx, dy, r, a] of [[12, -52, 15, 0.8], [22, -98, 20, 0.65], [28, -152, 25, 0.45]]) smoke(c, x + dx, y + dy, r, a); glow(c, x, y, 90, RD, 0.45); lander(c, x, y, { rot: -0.36, dead: true, s: 1.12 }); hud(c, W, H, { v: [0.94, 0.3, 0.14], done: 3, fuel: 0, dead: true }); bloom(c, 8, 0.34); },
  fuel3(c, W, H) { valley(c, W, H, [0, 0, 0, 0, 0], "red", [0, 0, 0, 0, 0]); const x = W * 0.435, y = H * 0.82 - 24; for (const [dx, dy, r, a] of [[8, -44, 15, 0.6], [16, -88, 20, 0.45], [22, -138, 24, 0.3]]) smoke(c, x + dx, y + dy, r, a); glow(c, x, y + 12, 100, RD, 0.6); lander(c, x, y, { rot: 0.16, dead: true, s: 1.08 }); glow(c, x + 24, y + 12, 16, RD, 1); edgeLight(c, W, H, RD, 0.25); word(c, W, H * 0.2, "STRANDED", W * 0.86, "red"); bloom(c, 8, 0.34); banked(c, W, H, [], false, H * 0.38); },
};
