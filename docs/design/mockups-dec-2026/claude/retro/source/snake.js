// Meteor: today's live comet and its purple sky, on a field that fills the screen edge to edge.
import { TAU, banked, bloom, clamp, css, cv, edgeLight, fbm, glow, lerp, mix, neon, ramp, rng, shock, stars, trail } from "./kit.js";
// Today's own tail colours, head to tail (src/lib/arcade/snake.renderer.ts).
const SPEC = ["#FFE48A", "#FFC93D", "#FF9A3D", "#FF6B5C", "#FF4FA0", "#E14FD8", "#B26BFF", "#8E6BFF", "#7468E8", "#5E5ACF", "#4C4BB5"], GD = "#FFC93D", RD = "#FF586A", CY = "#59F8FF";
const CX = (W) => W / 19, CZ = (H) => H / 34;
const P = (W, H, x, y) => [(x + 0.5) * CX(W), (y + 0.5) * CZ(H)];

function sky(c, W, H, { warm = null } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); if (warm) { g.addColorStop(0, "#150A3C"); g.addColorStop(1, warm === "gold" ? "#34140E" : "#30081C"); } else { g.addColorStop(0, "#0E0730"); g.addColorStop(0.4, "#1C0D48"); g.addColorStop(0.75, "#0D2038"); g.addColorStop(1, "#07161F"); } c.fillStyle = g; c.fillRect(0, 0, W, H);
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), t = cv(w, h), x = t.getContext("2d"), im = x.createImageData(w, h), f = fbm(12, 5);
  const B = warm === "gold" ? [[0.2, 0.3, 0.5, "#FF9A1E"], [0.95, 0.5, 0.45, "#F0508A"], [0.3, 0.9, 0.55, "#FFB52E"], [0.8, 0.06, 0.4, "#7A3AE8"]] : warm === "red" ? [[0.2, 0.28, 0.46, "#8A2AC0"], [0.95, 0.5, 0.5, "#FF2E5C"], [0.3, 0.9, 0.55, "#D01E44"], [0.8, 0.08, 0.36, "#5A2AB0"]] : [[0.22, 0.27, 0.46, "#7A35E8"], [0.95, 0.5, 0.42, "#D0358F"], [0.32, 0.86, 0.5, "#12A593"], [0.8, 0.08, 0.36, "#3A4BE8"]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = 0.28 + 1.5 * Math.max(0, f(i / 30, j / 30) - 0.24); let r = 0, gg = 0, b = 0; for (const [u, v, s, q] of B) { const d = ((i / w - u) ** 2 + ((j / h - v) * (H / W)) ** 2) / (s * s), a = Math.exp(-d * 1.6) * n * 0.72, k = mix(q, q, 0); r += k[0] * a; gg += k[1] * a; b += k[2] * a; } const k = (j * w + i) * 4; im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H); c.restore(); stars(c, W, H, 150, 23, undefined, 0.6);
}
function star(c, x, y, r, gold = false, a = 1) {
  const col = gold ? "#FFB400" : CY, path = (R, k = 0.47) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? R * k : R; i ? c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d) : c.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } c.closePath(); };
  c.save(); c.globalAlpha = a; glow(c, x, y, r * 3.2, col, gold ? 1 : 0.75); c.lineJoin = "round"; path(r); c.strokeStyle = gold ? "#7A3A00" : "#0A3C66"; c.lineWidth = r * 0.42; c.stroke();
  // ten facets, lit from the upper left
  for (let i = 0; i < 10; i++) { const q = (k) => -Math.PI / 2 + (k * Math.PI) / 5, d = (k) => (k % 2 ? r * 0.47 : r), l = [1, 0.35, 0.3, 0.1, 0.05, 0.25, 0.4, 0.75, 0.85, 1][i]; c.fillStyle = css(gold ? ramp(["#E07E00", "#FFB400", "#FFE46A", "#FFFDE8"], l) : ramp(["#14A9D8", "#4FE4FF", "#A6F8FF", "#FFFFFF"], l)); c.strokeStyle = c.fillStyle; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q(i)) * d(i), y + Math.sin(q(i)) * d(i)); c.lineTo(x + Math.cos(q(i + 1)) * d(i + 1), y + Math.sin(q(i + 1)) * d(i + 1)); c.fill(); c.stroke(); }
  c.restore();
}
const ROCK = [[-0.62, -0.78], [0.12, -1], [0.78, -0.62], [1, 0.08], [0.6, 0.8], [-0.1, 0.98], [-0.82, 0.62], [-1, -0.12]];
function rock(c, x, y, r, rot = 0, seed = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); const q = rng(seed), pts = ROCK.map(([a, b]) => { const k = r * (0.88 + 0.2 * q()); return [a * k, b * k]; }), m = pts.map(([a, b], i) => [a * (0.46 + 0.1 * q()), b * (0.46 + 0.1 * q())]);
  const L = [-0.55, -0.83], cs = Math.cos(-rot), sn = Math.sin(-rot), lx = L[0] * cs - L[1] * sn, ly = L[0] * sn + L[1] * cs;
  const tri = (p, k) => { c.fillStyle = css(ramp(["#1E181E", "#453838", "#75625A", "#A48E7E", "#DCC8B0"], k)); c.strokeStyle = c.fillStyle; c.lineWidth = 0.8; c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); c.stroke(); };
  glow(c, 0, 0, r * 1.9, "#FF8A4A", 0.24);
  pts.forEach((p, i) => { const n = pts[(i + 1) % 8], a = m[i], b = m[(i + 1) % 8], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2, d = Math.hypot(mx, my), k = clamp(0.44 + 0.52 * ((mx / d) * lx + (my / d) * ly) + (q() - 0.5) * 0.12); tri([p, n, b], k); tri([p, b, a], clamp(k + 0.06)); });
  tri(m, 0.6); tri([m[0], m[1], m[2], m[7]], 0.78); c.strokeStyle = "rgba(255,226,190,.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(...m[7]); c.lineTo(...m[0]); c.lineTo(...m[1]); c.stroke();
  c.fillStyle = "rgba(70,50,48,.55)"; c.beginPath(); c.moveTo(-r * 0.2, r * 0.26); c.lineTo(r * 0.08, r * 0.1); c.lineTo(r * 0.36, r * 0.24); c.lineTo(r * 0.16, r * 0.46); c.fill(); c.strokeStyle = "rgba(255,226,190,.35)"; c.beginPath(); c.moveTo(-r * 0.2, r * 0.26); c.lineTo(r * 0.16, r * 0.46); c.lineTo(r * 0.36, r * 0.24); c.stroke();
  c.restore();
}
/** An incoming rock: a red ring closing on the spot, the rock's own shadow growing inside it. */
function target(c, x, y, r, k) { glow(c, x, y, r * 2.4, RD, 0.45); c.fillStyle = "rgba(40,4,16,.5)"; c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); c.fill(); const R = lerp(r * 2.5, r, k); neon(c, (p) => p.arc(x, y, R, 0, TAU), RD, 3.4); neon(c, (p) => p.arc(x, y, R + 9, 0, TAU), RD, 1.6, { a: 0.4, core: null }); neon(c, (p) => p.arc(x, y, r, 0, TAU), RD, 1.4, { a: 0.7, core: null }); }
function worm(c, x, y, r, col, spin = 0) {
  glow(c, x, y, r * 2.4, col, 0.7); c.fillStyle = "#05030F"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#000000"); g.addColorStop(0.5, css(mix(col, "#05030F", 0.75))); g.addColorStop(1, css(col, 0.75)); c.fillStyle = g; c.fill();
  for (let a = 0; a < 4; a++) { const pts = []; for (let i = 0; i < 16; i++) { const t = i / 15, q = spin + (a * TAU) / 4 + t * 2.7, d = r * (1 - t * 0.86); pts.push([x + Math.cos(q) * d, y + Math.sin(q) * d]); } for (let i = 1; i < pts.length; i++) { c.strokeStyle = css(mix(col, "#FFFFFF", 0.45 * (1 - i / 16)), 0.95 - (i / 16) * 0.75); c.lineWidth = lerp(3.2, 0.8, i / 16); c.lineCap = "round"; c.beginPath(); c.moveTo(...pts[i - 1]); c.lineTo(...pts[i]); c.stroke(); } }
  neon(c, (p) => p.arc(x, y, r, 0, TAU), col, 2.8);
}
function shield(c, x, y, on) { const p = (k) => { k.moveTo(x, y - 9); k.lineTo(x + 7.5, y - 6); k.lineTo(x + 7.5, y + 1); k.quadraticCurveTo(x + 6, y + 7, x, y + 10); k.quadraticCurveTo(x - 6, y + 7, x - 7.5, y + 1); k.lineTo(x - 7.5, y - 6); k.closePath(); }; if (on) glow(c, x, y, 24, "#7FE9FF", 0.8); c.beginPath(); p(c); const g = c.createLinearGradient(0, y - 9, 0, y + 10); g.addColorStop(0, on ? "#F2FEFF" : "rgba(90,80,140,.25)"); g.addColorStop(1, on ? "#2AA9E8" : "rgba(60,50,110,.25)"); c.fillStyle = g; c.fill(); c.strokeStyle = on ? "#E9FCFF" : "rgba(170,160,220,.5)"; c.lineWidth = 1.4; c.stroke(); }
const shields = (c, n, of) => { for (let i = 0; i < of; i++) shield(c, 19 + i * 23, 20, i < n); };

/** The path from a string of moves, tail end first. */
function walk(x, y, s) { const o = [[x, y]]; for (const [, n, d] of s.matchAll(/(\d+)([UDLR])/g)) for (let i = 0; i < Number(n); i++) { x += d === "R" ? 1 : d === "L" ? -1 : 0; y += d === "D" ? 1 : d === "U" ? -1 : 0; o.push([x, y]); } return o.reverse(); }
function oldBead(c, x, y, r, t, { col = null, a = 1 } = {}) {
  const k = col ?? ramp(["#7A4FD0", "#6A5AD8", "#4C4BB5", "#3A3A90"], t); c.globalAlpha = a; c.fillStyle = "#0A0720"; c.beginPath(); c.arc(x, y, r + 1.6, 0, TAU); c.fill(); const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); g.addColorStop(0, css(mix(k, "#FFFFFF", 0.42))); g.addColorStop(0.45, css(k)); g.addColorStop(1, css(mix(k, "#0A0720", 0.55))); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = css(mix(k, "#FFFFFF", 0.35), 0.9); c.lineWidth = 1.3; c.stroke(); c.globalAlpha = 1;
}
/** Fresh tail: one smooth white-hot ribbon. Old tail: dim, hard-edged beads. */
function comet(c, W, H, path, fresh, { gold = 0, dir = [0, -1], head = true, hot = 1 } = {}) {
  const pts = path.map(([x, y]) => P(W, H, x, y)), r = Math.min(CX(W), CZ(H)) * 0.47, n = pts.length;
  for (let i = n - 1; i >= fresh; i--) { const t = (i - fresh) / Math.max(1, n - fresh - 1), lit = gold > i / n; if (lit) glow(c, ...pts[i], r * 3, "#FFB01E", 0.5); oldBead(c, ...pts[i], r * lerp(0.95, 0.72, t), t, { col: lit ? mix("#FFD84A", "#F09A1E", t) : null }); }
  const F = pts.slice(0, fresh + 1), col = (t) => (gold ? ramp(["#FFF3C0", "#FFD84A", "#FFB01E"], t) : ramp(SPEC.slice(0, 7), t));
  const seg = (x, w, a, f) => { x.lineCap = "round"; for (let i = F.length - 2; i >= 0; i--) { const t = i / fresh, A = F[i], B = F[i + 1], M = i ? [(A[0] + F[i - 1][0]) / 2, (A[1] + F[i - 1][1]) / 2] : A, N = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; x.strokeStyle = css(f(t), a(t)); x.lineWidth = w(t); x.beginPath(); x.moveTo(...M); x.quadraticCurveTo(...A, ...N); x.stroke(); } };
  const layer = (w, f, blur, al) => { const t = cv(W, H), x = t.getContext("2d"); seg(x, w, () => 1, f); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = al * hot; c.filter = `blur(${blur * 2}px)`; c.drawImage(t, 0, 0, W, H); c.restore(); };
  layer((t) => r * 3.6 * (1 - t * 0.3), col, 11, 0.75); layer((t) => r * 2.6 * (1 - t * 0.3), col, 4, 0.8);
  seg(c, (t) => r * 2 * (1 - t * 0.22), () => 1, col); const o = cv(W * 2, H * 2), ox = o.getContext("2d"); ox.scale(2, 2); seg(ox, (t) => r * 1.36 * (1 - t * 0.3), () => 1, (t) => mix("#FFFFFF", col(t), t * 0.34)); c.save(); c.filter = "blur(1.6px)"; c.drawImage(o, 0, 0, W, H); c.restore();
  if (head) blaze(c, ...pts[0], r * 1.62, dir);
}
/** The blazing head: white heart, gold body, flames streaming back off it. */
function blaze(c, x, y, r, [dx, dy], k = 1) {
  const q = Math.atan2(-dy, -dx), z = rng(3); glow(c, x, y, r * 6.2, "#FF9A00", 0.75 * k); glow(c, x, y, r * 3.4, "#FFC93D", 0.9 * k);
  c.save(); c.translate(x, y); c.rotate(q); c.globalCompositeOperation = "lighter";
  for (const [a, L, w, col, al] of [[-0.62, 3.1, 0.62, "#FF5A2A", 0.55], [0.6, 3, 0.62, "#FF5A2A", 0.55], [-0.36, 3.7, 0.7, "#FF8A1E", 0.7], [0.34, 3.6, 0.7, "#FF8A1E", 0.7], [0, 4.4, 0.95, "#FFC93D", 0.8]]) { c.save(); c.rotate(a * 0.55); const g = c.createLinearGradient(0, 0, r * L, 0); g.addColorStop(0, css(col, al * k)); g.addColorStop(0.5, css(col, al * 0.42 * k)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(0, -r * w); c.bezierCurveTo(r * L * 0.35, -r * w * 1.25, r * L * 0.6, -r * w * (0.2 + 0.3 * z()), r * L, r * (z() - 0.5) * 0.5); c.bezierCurveTo(r * L * 0.6, r * w * 0.5, r * L * 0.35, r * w * 1.25, 0, r * w); c.fill(); c.restore(); }
  c.restore(); const g = c.createRadialGradient(x + dx * r * 0.2, y + dy * r * 0.2, 0, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.42, "#FFFDE0"); g.addColorStop(0.68, "#FFF07A"); g.addColorStop(0.9, "#FFB41E"); g.addColorStop(1, "#FF8A00"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
const PK = "#FF4FD8", GN = "#4BFF7A", VI = "#8E9BFF";
const HOLES = { mid: [[3, 9, PK, 0.4], [16.8, 27, PK, 1.6], [16, 14, GN, 2.2], [7.6, 23.6, GN, 0.9]], lose: [[3, 9, PK, 0.4], [16.4, 27, PK, 1.6], [16.6, 6, GN, 2.2], [8, 28, GN, 0.9]] };
const holes = (c, W, H, k, gold) => HOLES[k].forEach(([x, y, col, s]) => worm(c, ...P(W, H, x, y), 21, gold ? "#FFC23A" : col, s));
// The head has just crossed its own fresh ribbon; the old tail is well clear of it.
const MID = walk(6, 31, "8R 4U 10L 7U 10R 4D 3L 8U"), LOSE = walk(3, 31, "9R 6U 7L 8U 3R 3D 4R 9U");

export const scenes = {
  start(c, W, H) {
    sky(c, W, H); worm(c, ...P(W, H, 3, 8), 21, PK, 0.4); worm(c, ...P(W, H, 15, 28), 21, PK, 1.6); rock(c, ...P(W, H, 4, 20), 25, 0.3, 2);
    star(c, ...P(W, H, 12, 7), 15); comet(c, W, H, walk(9, 30, "9U"), 8); shields(c, 2, 2); bloom(c, 8, 0.45);
  },
  mid(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rock(c, ...P(W, H, 16.6, 20.4), 25, 0.5, 4); rock(c, ...P(W, H, 16, 3.6), 24, 1.9, 9);
    // a group of cyan stars standing round the gold one
    const [gx, gy] = P(W, H, 9.4, 6.6); for (let i = 0; i < 5; i++) { const q = -0.35 + (i * TAU) / 5; star(c, gx + Math.cos(q) * 66, gy + Math.sin(q) * 60, 12.5); } star(c, gx, gy, 25, true);
    target(c, ...P(W, H, 4, 15.2), 24, 0.45); comet(c, W, H, MID, 24); shields(c, 1, 2); bloom(c, 8, 0.47);
  },
  // The last star is taken: gold runs down the whole tail from the head.
  win1(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rock(c, ...P(W, H, 16.6, 20.4), 25, 0.5, 4); const [x, y] = P(W, H, ...MID[0]); glow(c, x, y, 230, "#FFB01E", 0.75); shock(c, x, y, 62, "#FFF3C0", 4); shock(c, x, y, 112, GD, 3, 0.65);
    comet(c, W, H, MID, 24, { gold: 0.74 }); star(c, x, y - 4, 30, true, 0.85); blaze(c, x, y, 17, [0, -1]); shields(c, 1, 2); bloom(c, 9, 0.52);
  },
  win2(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); sweep(c, W, H, 0.9, true); bloom(c, 11, 0.6); },
  win3(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); sweep(c, W, H, 1.12, false, 0.62); edgeLight(c, W, H, "#FFA81E", 0.24); bloom(c, 10, 0.5); banked(c, W, H, [], true); },
  // The head meets a rock and stops dead; the tail is still coming.
  loss1(c, W, H) {
    sky(c, W, H); holes(c, W, H, "lose"); const [x, y] = P(W, H, ...LOSE[0]); rock(c, x + 3, y - 40, 32, 0.4, 6); comet(c, W, H, LOSE, 15); glow(c, x, y - 12, 150, "#FF7A3A", 0.95); glow(c, x, y - 12, 50, "#FFFFFF", 1); shock(c, x, y - 12, 52, "#FFB08A", 4, 0.9, 0.7); shields(c, 0, 2); bloom(c, 9, 0.52);
  },
  loss2(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, 30, 1); shields(c, 0, 2); bloom(c, 9, 0.5); },
  loss3(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, LOSE.length, 0.5); edgeLight(c, W, H, "#FF3B5C", 0.3); shields(c, 0, 2); bloom(c, 9, 0.45); banked(c, W, H, [], false, H * 0.7); },
};
/** The comet's last run: one great curve up the field and off the top, a gold wake behind it. */
function sweep(c, W, H, k, head, a = 1) {
  const f = (t) => { const u = 1 - t, A = [W * 0.34, H * 1.06], B = [W * 1.22, H * 0.78], C = [W * -0.12, H * 0.5], D = [W * 0.62, H * -0.02]; return [0, 1].map((i) => u ** 3 * A[i] + 3 * u * u * t * B[i] + 3 * u * t * t * C[i] + t ** 3 * D[i]); }, N = 150;
  c.save(); c.globalCompositeOperation = "lighter";
  for (const [w0, w1, col, al] of [[6, 150, "#FF7A1E", 0.24], [5, 100, "#FFA01E", 0.36], [4, 62, "#FFC93D", 0.6], [3, 34, "#FFE99A", 0.8], [2, 15, "#FFFFFF", 1]]) {
    const L = [], R = []; for (let i = 0; i <= N; i++) { const t = (i / N) * Math.min(k, 1.1), [x, y] = f(t), [x2, y2] = f(t + 0.004), d = Math.hypot(x2 - x, y2 - y), nx = -(y2 - y) / d, ny = (x2 - x) / d, tip = head ? Math.sqrt(Math.max(0, 1 - (Math.max(0, i / N - 0.8) / 0.2) ** 2)) : 1, w = (lerp(w0, w1, (i / N) ** 1.5) / 2) * tip; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); }
    const g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, css(col, al * 0.16 * a)); g.addColorStop(0.5, css(col, al * 0.55 * a)); g.addColorStop(1, css(col, al * a)); c.fillStyle = g; c.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill();
  }
  c.restore(); if (head) { const [x, y] = f(k), [x2, y2] = f(k + 0.01), d = Math.hypot(x2 - x, y2 - y); glow(c, x, y, 250, "#FF8A1E", 0.55); blaze(c, x, y, 34, [(x2 - x) / d, (y2 - y) / d], 0.6); glow(c, x, y, 62, "#FFFFFF", 0.9); } else glow(c, W * 0.62, 0, 260, "#FFB01E", 0.85);
}
/** The tail running into the stopped head: every bead that has arrived is stacked up behind it. */
function heap(c, W, H, n, hot) {
  const [x, y] = P(W, H, ...LOSE[0]), r = Math.min(CX(W), CZ(H)) * 0.47; rock(c, x + 3, y - 40, 32, 0.4, 6);
  const left = LOSE.length - n, rest = LOSE.slice(5, 5 + left); for (let i = rest.length - 1; i >= 0; i--) oldBead(c, ...P(W, H, ...rest[i]), r * lerp(0.95, 0.74, i / rest.length), i / rest.length);
  glow(c, x, y + 34, 170, "#FF4A3A", 0.7 * hot + 0.2);
  const q = rng(8), B = []; for (let k = 0, i = 0; k < n; i++) { const d = r * 1.2 * Math.sqrt(i + 1.2), t = i * 2.39996 + 0.5, px = Math.cos(t) * d * 1.16, py = Math.sin(t) * d; if ((py < -r * 1.1 && Math.abs(px) < 42) || py < -46) continue; B.push([x + px + (q() - 0.5) * 4, y + py * 0.95 + 5 + (q() - 0.5) * 4, k++]); }
  B.sort((a, b) => b[2] - a[2]).forEach(([a, b, k]) => { const t = k / n, col = hot > 0.7 ? ramp(SPEC, t) : mix(ramp(SPEC, t), "#5A1830", 0.52); if (hot > 0.7 && t < 0.55) glow(c, a, b, r * 3, col, 0.4); oldBead(c, a, b, r * 1.16, t, { col }); });
  glow(c, x, y, 70, "#FF7A3A", 0.8 * hot); const R = r * 1.62, g = c.createRadialGradient(x, y - 4, 0, x, y, R); g.addColorStop(0, hot > 0.7 ? "#FFF3C0" : "#FFB07A"); g.addColorStop(0.5, hot > 0.7 ? "#FFB43A" : "#D8543A"); g.addColorStop(1, hot > 0.7 ? "#C8431E" : "#5A1424"); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R * 1.12, R * 0.86, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,214,170,.7)"; c.lineWidth = 1.3; c.stroke();
}
