// Meteor, round 3: the same comet, sky, wormholes and shields on a finer field, so there is room to fly; Codex's round 4 stars; rocks, warnings and sparks in pixels.
import { TAU, banked, bloom, clamp, css, edgeLight, flare, glow, lerp, mix, neon, ramp, shock } from "../kit.js";
import { GN, GRID, HOLES, K, P, PK, CX, CZ, SPEC, heap, holes, launch, sky, walk } from "../snake.js";
import "../round-2/snake.js";
import { pixStars, pixel, spark, sparks } from "./px.js";
Object.assign(GRID, { cols: 26, rows: 48 });
const RED = "#FF2430", size = (W, H) => Math.min(CX(W), CZ(H)) * 0.52;
/** Codex's round 4 stars at their own size: pale ice with a white edge, and the gold one with a second star set in it. */
function star(c, x, y, gold = false, s = 1) {
  const n = gold ? 26 : 18; glow(c, x, y, (gold ? 38 : 24) * s, gold ? "#FFB000" : "#8FD0FF", gold ? 0.95 : 0.9);
  pixel(c, gold ? "gold" : "ice", x, y, n, n, 1, (k) => {
    const at = (R, q0) => { k.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? R * q0 : R; k.lineTo(n / 2 + Math.cos(q) * d, n / 2 + 0.6 + Math.sin(q) * d); } k.closePath(); }, R = n / 2 - 0.6; k.lineJoin = "miter";
    at(R, 0.5); if (gold) { const g = k.createLinearGradient(0, 2, 0, n - 3); g.addColorStop(0, "#FFF3C0"); g.addColorStop(0.45, "#FFD65A"); g.addColorStop(0.72, "#FFA21E"); g.addColorStop(1, "#FF8A0A"); k.fillStyle = g; } else k.fillStyle = "#C4ECFF"; k.fill(); k.save(); k.clip(); k.strokeStyle = "#FFFFFF"; k.lineWidth = gold ? 2.5 : 2.3; k.stroke(); k.restore();
    if (gold) { at(R * 0.56, 0.5); k.fillStyle = "#FFDB4A"; k.fill(); k.strokeStyle = "#FFF6D0"; k.lineWidth = 1.2; k.stroke(); }
  }, { s });
}
/* Rocks as a cabinet would draw them: few tones, square craters, a hard dark outline, light from the upper left. */
const FORM = [[[3, 1], [8, 0], [12, 2], [14, 6], [13, 11], [9, 14], [4, 13], [0, 9], [1, 4]], [[4, 0], [10, 1], [14, 4], [13, 9], [14, 12], [8, 14], [2, 13], [0, 7], [2, 3]], [[2, 2], [7, 1], [11, 0], [14, 5], [12, 10], [10, 14], [5, 13], [1, 12], [0, 6]]], PITS = [[[4, 4, 3], [9, 8, 3], [5, 10, 2]], [[8, 4, 3], [3, 8, 2], [9, 10, 2]], [[4, 7, 3], [9, 3, 2], [8, 10, 2]]];
function rock(c, x, y, r, rot = 0, seed = 1) {
  const f = Math.floor(seed + rot * 3) % 3, n = 16, w = (r * 2.1) / n, F = FORM[f]; glow(c, x, y, r * 2, "#FF8A4A", 0.34);
  pixel(c, `rock${f}`, x, y, n, n, 1, (k) => {
    const path = (g) => { k.beginPath(); F.forEach(([a, b]) => k.lineTo(8 + (a - 7) * g, 8 + (b - 7) * g)); k.closePath(); }; k.fillStyle = "#1A1018"; path(1.12); k.fill(); path(0.96); k.save(); k.clip();
    k.fillStyle = "#8A6A56"; k.fillRect(0, 0, 16, 16); k.fillStyle = "#B8937A"; k.beginPath(); k.moveTo(0, 0); k.lineTo(14, 0); k.lineTo(10, 5); k.lineTo(6, 7); k.lineTo(4, 11); k.lineTo(0, 13); k.fill(); k.fillStyle = "#E8C6A4"; k.beginPath(); k.moveTo(0, 0); k.lineTo(11, 0); k.lineTo(6, 3); k.lineTo(3, 6); k.lineTo(0, 9); k.fill();
    k.fillStyle = "#573E3C"; k.beginPath(); k.moveTo(16, 6); k.lineTo(12, 8); k.lineTo(10, 11); k.lineTo(5, 13); k.lineTo(5, 16); k.lineTo(16, 16); k.fill(); k.fillStyle = "#38262E"; k.beginPath(); k.moveTo(16, 10); k.lineTo(12, 12); k.lineTo(8, 14); k.lineTo(8, 16); k.lineTo(16, 16); k.fill(); k.restore();
    for (const [a, b, s] of PITS[f]) { k.fillStyle = "#E0BC9A"; k.fillRect(a + 1, b + 1, s, s); k.fillStyle = "#33222A"; k.fillRect(a, b, s, s); }
  }, { s: w });
}
/** The live comet's bead, brought to pixels: bright while recent, dark with a hard edge once old. */
const Q = 1.25, tone = (v) => css(v).replace(/[^\d]+/g, "_"), sheen = (k, r, L) => { const g = k.createRadialGradient(-r * 0.28, -r * 0.36, 0, 0, 0, r); L.forEach(([p, q]) => g.addColorStop(p, css(q))); k.fillStyle = g; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.fill(); };
const bead = (c, x, y, r, col, L, edge) => { const w = Math.ceil((r * 2 + 3.5) / Q) * Q; pixel(c, `b${tone(col)}${r.toFixed(1)}${edge ?? ""}`, x, y, w, w, Q, (k) => { k.translate(w / 2, w / 2); if (edge) { k.fillStyle = edge; k.beginPath(); k.arc(0, 0, r + 1.4, 0, TAU); k.fill(); } sheen(k, r, L); }); };
const step = (col) => mix(col, "#000000", 0).map((v) => Math.round(v / 12) * 12);
const lit = (c, x, y, r, col, k = 1) => { col = step(col); glow(c, x, y, r * 3, col, 0.6 * k); bead(c, x, y, r, col, [[0, "#FFFFFF"], [0.3, mix(col, "#FFFFFF", 0.6)], [0.6, col], [1, mix(col, "#30063A", 0.28)]]); };
const dim = (c, x, y, r, t, { col = null } = {}) => { const k = step(col ?? mix(ramp(SPEC.slice(7), t), "#140C38", 0.24)); bead(c, x, y, r, k, [[0, mix(k, "#FFFFFF", 0.5)], [0.35, k], [0.9, mix(k, "#0A0720", 0.4)], [1, mix(k, "#C9C4FF", 0.3)]], "#04020F"); };
function ball(c, x, y, r, k = 1) { glow(c, x, y, r * 6, "#FFAA00", 0.6 * k); glow(c, x, y, r * 3.2, "#FFB800", 0.95 * k); bead(c, x, y, Math.round(r * 2) / 2, "#FFBE2A", [[0, "#FFFFFF"], [0.24, "#FFFFF2"], [0.55, "#FFF586"], [0.84, "#FFBE2A"], [1, "#FF9900"]]); }
function comet(c, W, H, path, fresh, { gold = 0, head = 1.4 } = {}) {
  const p = path.map(([x, y]) => P(W, H, x, y)), n = p.length, r = size(W, H);
  for (let i = n - 1; i > 0; i--) { const on = gold > 1 - i / n; if (i > fresh) { const t = (i - fresh) / Math.max(1, n - fresh - 1); if (on) lit(c, ...p[i], r * 0.98, mix("#FFD84A", "#F09A1E", t), 0.8); else dim(c, ...p[i], r * 0.9, t); } else { const t = i / fresh; lit(c, ...p[i], r, on ? mix("#FFE46A", "#FFC23A", t) : ramp(SPEC.slice(0, 8), t), lerp(1.2, 0.8, t)); } }
  if (head) ball(c, ...p[0], r * head);
}
const hole = (c, x, y, _r, col, spin = 0) => { const r = 14; glow(c, x, y, r * 2.5, col, 0.8); pixel(c, `w${col}${spin}`, x, y, 33, 33, 1.5, (k) => { k.translate(16.5, 16.5); k.fillStyle = css(mix(col, "#FFFFFF", 0.35)); k.beginPath(); k.arc(0, 0, r + 1.4, 0, TAU); k.fill(); k.fillStyle = "#0A0418"; k.beginPath(); k.arc(0, 0, r - 0.8, 0, TAU); k.fill(); k.lineCap = "round"; for (let a = 0; a < 3; a++) for (let i = 1; i < 14; i++) { const f = (j) => { const t = j / 14, q = spin + (a * TAU) / 3 + t * 2.7, d = r * (1 - t * 0.8); return [Math.cos(q) * d, Math.sin(q) * d]; }; k.strokeStyle = css(mix(mix(col, "#FFFFFF", 0.3), "#0A0418", (i / 14) * 0.7)); k.lineWidth = lerp(4, 1.5, i / 14); k.beginPath(); k.moveTo(...f(i - 1)); k.lineTo(...f(i)); k.stroke(); } }); };
const shields = (c, n, of) => { for (let i = 0; i < of; i++) { const x = 19 + i * 22, y = 20, on = i < n; if (on) glow(c, x, y, 24, "#7FE9FF", 0.8); pixel(c, `sh${on}`, x, y, 18, 21, 1.5, (k) => { const p = (o) => { k.beginPath(); k.moveTo(9, o); k.lineTo(18 - o, 3 + o * 0.6); k.lineTo(18 - o, 11); k.lineTo(14, 17 - o * 0.5); k.lineTo(9, 21 - o * 1.2); k.lineTo(4, 17 - o * 0.5); k.lineTo(o, 11); k.lineTo(o, 3 + o * 0.6); k.closePath(); }; k.fillStyle = on ? "#F2FEFF" : "#6E64A8"; p(0); k.fill(); k.fillStyle = on ? "#35B4F0" : "#1C1440"; p(2); k.fill(); if (on) { k.fillStyle = "#A8F0FF"; k.beginPath(); k.moveTo(9, 3); k.lineTo(9, 18); k.lineTo(4, 14); k.lineTo(3, 5); k.fill(); } }); } };
/** Rocks on their way in: a red ring closing on each spot, a hot square falling into it. */
function shower(c, W, H, list) {
  for (const [x, y, k] of list) { const [a, b] = P(W, H, x, y), R = lerp(17, 10, k); glow(c, a, b, R * 2.3, RED, 0.65); c.fillStyle = "rgba(90,6,18,.45)"; c.beginPath(); c.arc(a, b, R, 0, TAU); c.fill(); neon(c, (p) => p.arc(a, b, R, 0, TAU), RED, 2.8, { core: "#FF9A90" }); for (let i = 4; i > 0; i--) { c.fillStyle = css(mix("#FF3A2A", "#FFB06A", 1 - i / 4), 0.95 - i * 0.18); const s = 6.4 - i * 1.1; c.fillRect(a + i * 5.4 - s / 2, b - i * 9.4 - s / 2, s, s); } spark(c, a, b, 7, "#FF5A4A"); }
}
Object.assign(HOLES, { mid: [[3, 16, PK, 0.4], [23.2, 19, PK, 1.6], [22.4, 43.6, GN, 2.2], [3, 33, GN, 0.9]], lose: [[3, 9, PK, 0.4], [22, 37, PK, 1.6], [22, 7, GN, 2.2], [3.2, 31, GN, 0.9]] });
// The finishes' comet: long, and never closed on itself.
const MID = walk(4, 44, "14R 7U 10L 9U 13R 8U 8L 5U"), LOSE = walk(4, 44, "12R 8U 9L 11U 5R 4D 5R 13U");
Object.assign(K, { rock, worm: hole, dots: (c, W, H) => pixStars(c, W, H, 170, 23, { big: 0.022, a: 0.75 }), bead: (c, x, y, r, t, o) => (o?.col ? lit(c, x, y, r, o.col, 0.35) : dim(c, x, y, r, t, o)), blaze: (c, x, y, r) => ball(c, x, y, r), mid: MID, lose: LOSE, hit: [21, 27], fold: 32, wake: 0.72 });
// Mid-play is still the beat the loop closes: LOOP is the completed ring, LEFT the comet that flies on without it.
const LOOP = walk(12, 22, "7R 8D 7L 8U").reverse(), LEFT = walk(18, 41, "11L 19U 5R 3U");
function dissolve(c, W, H) {
  const p = LOOP.map(([x, y]) => P(W, H, x, y)), n = p.length - 1, r = size(W, H), heat = (i) => clamp((Math.min(i, n - i) / (n / 2)) * 1.25 - 0.12), [ax, ay] = p[0], [bx, by] = P(W, H, 19, 30), [mx, my] = P(W, H, 15.5, 26);
  c.save(); c.beginPath(); c.rect(ax, ay, bx - ax, by - ay); c.clip(); c.fillStyle = "rgba(255,176,40,.13)"; c.fillRect(ax, ay, bx - ax, by - ay); glow(c, mx, my, 100, "#FFB52E", 0.6); c.restore();
  // still whole on the far side; towards the crossing each bead has come apart into squares that drift off and shrink
  for (let i = 1; i < n; i++) { const a = heat(i), [x, y] = p[i]; if (a > 0.5) { glow(c, x, y, r * 4.4, "#FFA51E", 0.4 * a); lit(c, x, y, r * lerp(0.85, 1.12, a), mix("#FFA526", "#FFDC6A", a), 0.5 * a); } else spark(c, x + (x - mx) * 0.1 * (1 - a), y + (y - my) * 0.1 * (1 - a), lerp(3.5, 8, a * 2), "#FFB52E", 0.4 + a); }
}
function taken(c, W, H) { const [x0, y0] = P(W, H, 16.2, 27.2), [x1, y1] = P(W, H, 14.1, 24.1); for (let i = 5; i > 1; i--) { const t = i / 5, s = lerp(9, 2.5, t), x = lerp(x1, x0, t), y = lerp(y1, y0, t); c.fillStyle = css(mix("#FFFFFF", "#59C8FF", t), 1 - t * 0.55); c.fillRect(x - s / 2, y - s / 2, s, s); } star(c, x1, y1, false, 1.3); }
const group = (c, W, H, gx, gy) => { const [x, y] = P(W, H, gx, gy); for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) star(c, x + u * 42, y + v * 42); star(c, x, y, true); };
const singles = (c, W, H, L) => L.forEach(([x, y]) => star(c, ...P(W, H, x, y))), rocks = (c, W, H, L) => L.forEach(([x, y, q], i) => rock(c, ...P(W, H, x, y), i % 2 ? 11 : 13, q, i));
const REST = [[21.6, 9, 0], [2.6, 8.4, 1], [24, 26, 0.4], [10.6, 33.4, 0], [3.4, 44.6, 1.4]], ONES = [[5.6, 3.4], [23.6, 3], [2.4, 26], [16.4, 35.6], [12, 46]];
export const scenes = {
  start(c, W, H) { sky(c, W, H); holes(c, W, H, "mid"); rocks(c, W, H, [[21.6, 9, 0], [2.6, 8.4, 1], [24, 27, 0.4], [16.4, 37, 0], [4.4, 42.4, 1.4]]); group(c, W, H, 15.4, 23); singles(c, W, H, [[7, 5], [23.6, 3.4], [6, 25], [22, 34], [12.6, 12]]); comet(c, W, H, walk(9, 41, "7U"), 7); shields(c, 2, 2); bloom(c, 7, 0.42); },
  mid(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rocks(c, W, H, REST); group(c, W, H, 13, 9.4); singles(c, W, H, ONES); shower(c, W, H, [[23, 31.4, 0.1], [22, 34.8, 0.5], [22.8, 38.4, 0.85]]); dissolve(c, W, H);
    const [x, y] = P(W, H, 12, 22); glow(c, x, y, 46, "#FFE9A0", 0.85); shock(c, x, y, 21, "#FFE08A", 2.2, 0.6); comet(c, W, H, LEFT, 11); taken(c, W, H); shields(c, 1, 2); bloom(c, 7, 0.42);
  },
  // The last star is taken: gold runs up the whole tail into the head, and the head swells with it.
  win1(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rocks(c, W, H, [[21.6, 6, 0], [2.6, 8.4, 1], [24, 26, 0.4], [3.4, 40, 0]]); const [x, y] = P(W, H, ...MID[0]); glow(c, x, y, 200, "#FFB01E", 0.75); shock(c, x, y, 46, "#FFF3C0", 3.2, 0.9); shock(c, x, y, 74, "#FFC93D", 2.4, 0.5);
    comet(c, W, H, MID, 40, { gold: 0.8, head: 0 }); const [gx, gy] = P(W, H, ...MID[Math.round(MID.length * 0.2)]); flare(c, gx, gy, 34, "#FFC93D"); ball(c, x, y, 18); sparks(c, x, y, [[-2.5, 52, 7], [-0.7, 54, 8], [-1.6, 62, 7]]); shields(c, 1, 2); bloom(c, 9, 0.46);
  },
  win2(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); launch(c, W, H, 0.12, true); bloom(c, 11, 0.5); },
  win3(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); launch(c, W, H, -0.1, false); edgeLight(c, W, H, "#FFA81E", 0.24); bloom(c, 10, 0.5); banked(c, W, H, [], true, H * 0.62); },
  // The head meets a rock and stops dead; the tail is still coming.
  loss1(c, W, H) { sky(c, W, H); holes(c, W, H, "lose"); singles(c, W, H, [[7, 5], [22, 26], [12, 33]]); rocks(c, W, H, [[10, 9, 0], [23.6, 17, 1], [21, 45, 0.4]]); const [x, y] = P(W, H, ...K.lose[0]); rock(c, x + 2, y - 27, 21, 0.4); comet(c, W, H, K.lose, 21); glow(c, x, y - 6, 110, "#FF7A3A", 0.6); glow(c, x, y - 12, 26, "#FFFFFF", 0.8); shock(c, x, y - 8, 36, "#FFB08A", 3.4, 0.9, 0.7); shock(c, x, y - 4, 76, RED, 3, 0.95); sparks(c, x, y - 10, [[-2.9, 46, 7], [-0.2, 48, 8], [0.6, 40, 6]], "#FF8A4A"); shields(c, 0, 2); bloom(c, 8, 0.48); },
  loss2(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, 36, 1); shields(c, 0, 2); bloom(c, 8, 0.46); },
  loss3(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, K.lose.length, 0.5); edgeLight(c, W, H, "#FF3B5C", 0.3); shields(c, 0, 2); bloom(c, 8, 0.42); banked(c, W, H, [], false, H * 0.76); },
};
