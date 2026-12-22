// Gold Rush, round 2: round 1's mine and buttons, with Codex's four gems and Codex's miner redrawn at round 1's size.
import { TAU, bloom, css, glow, lerp, sprite, trail } from "../kit.js";
import { DIG, GEM, SPR, beam, carried, controls, facets, mine, poly, scenes as R1 } from "../goldrush.js";
import { RAW } from "./raw.js";
Object.assign(GEM, { 1: "#3DFF9A", 2: "#2FE6FF", 3: "#FF3F86", 4: "#FFD02E" });
const W0 = "#FFFFFF", spark = (x, a, b, r) => { x.fillStyle = W0; for (const [u, v] of [[r, r * 0.17], [r * 0.17, r]]) { x.beginPath(); x.moveTo(a - u, b); x.lineTo(a, b - v); x.lineTo(a + u, b); x.lineTo(a, b + v); x.fill(); } x.beginPath(); x.arc(a, b, r * 0.34, 0, TAU); x.fill(); };
const rim = (x, P, dark, col) => { for (const [w, q] of [[3.4, dark], [1.5, col]]) { x.strokeStyle = q; x.lineWidth = w; x.lineJoin = "round"; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); } };
const gem = (w, h, f) => sprite(w, h, f);
// the kite
SPR[1] = gem(22, 26, (x) => { const P = [[11, 1.6], [20.2, 12], [11, 24.4], [1.8, 12]], M = [[11, 6.4], [16, 12], [11, 16.6], [6, 12]]; rim(x, P, "#02301C", "#5CFFB0"); poly(x, [P[0], M[0], M[3], P[3]], "#C9FFE4"); poly(x, [P[0], P[1], M[1], M[0]], "#6CF5B4"); poly(x, [P[3], M[3], M[2], P[2]], "#22C27C"); poly(x, [P[1], P[2], M[2], M[1]], "#0A6A48"); poly(x, [M[0], M[1], M[3]], "#8CFFCB"); poly(x, [M[3], M[1], M[2]], "#17A268"); x.strokeStyle = "#D8FFEC"; x.lineWidth = 0.8; x.beginPath(); x.moveTo(...M[3]); x.lineTo(...M[0]); x.lineTo(...M[1]); x.stroke(); x.fillStyle = W0; x.beginPath(); x.arc(8.4, 9.6, 1.7, 0, TAU); x.fill(); });
// the cushion
SPR[2] = gem(24, 24, (x) => { const P = [[6.4, 2], [17.6, 2], [22, 6.4], [22, 17.6], [17.6, 22], [6.4, 22], [2, 17.6], [2, 6.4]], c = 12, M = P.map(([a, b]) => [lerp(c, a, 0.52), lerp(c, b, 0.52)]), T = ["#8EC4D4", "#6CF4FF", "#D2FDFF", "#1E5C80", "#28B2D4", "#A8D8E4", "#2A90B4", "#B8FAFF"]; rim(x, P, "#03243A", "#4CF0FF"); P.forEach((p, i) => { const j = (i + 1) % 8; poly(x, [p, P[j], M[j], M[i]], T[i]); }); poly(x, M, "#35DDF6"); poly(x, [M[3], M[4], M[5], M[6]], "#1C9CC2"); poly(x, [M[7], M[0], M[1], M[2]], "#8AF6FF"); poly(x, [[8.6, 14], [12, 11.8], [15.4, 14], [12, 16.8]], "#0E6A90"); x.fillStyle = W0; x.beginPath(); x.arc(9.4, 8.6, 1.7, 0, TAU); x.fill(); });
// the cut diamond
SPR[3] = gem(28, 26, (x) => { const P = [[7, 2.6], [21, 2.6], [26.4, 9], [14, 24.4], [1.6, 9]]; rim(x, P, "#3A0218", "#FF6CA2"); poly(x, [P[0], [10, 9], P[4]], "#FFC4DA"); poly(x, [P[0], [14, 2.6], [10, 9]], "#FFE6F0"); poly(x, [[14, 2.6], [18, 9], [10, 9]], "#FF8FBA"); poly(x, [[14, 2.6], P[1], [18, 9]], "#FF5E98"); poly(x, [P[1], P[2], [18, 9]], "#FF9CC2"); poly(x, [P[4], [10, 9], P[3]], "#E0286C"); poly(x, [[10, 9], [18, 9], P[3]], "#FF3F86"); poly(x, [[18, 9], P[2], P[3]], "#FFA6C8"); poly(x, [[10.4, 12], [17.6, 12], P[3]], "rgba(120,4,50,.42)"); spark(x, 8, 6.4, 6); });
// the most valuable: the gold pyramid, larger than its own cell
SPR[4] = gem(34, 31, (x) => { const P = [[18, 2.4], [32, 28], [3.4, 28]], M = [18, 21.6]; rim(x, P, "#3E1C02", "#FFD83A"); poly(x, [P[0], M, P[2]], "#FFC92A"); poly(x, [P[0], P[1], M], "#C87C0C"); poly(x, [P[2], M, P[1]], "#7E4306"); poly(x, [P[0], [18, 12.6], [11.6, 14.4]], "#FFF6B8"); poly(x, [P[0], [23.4, 12.6], [18, 12.6]], "#FFE46A"); poly(x, [[18, 12.6], [23.4, 12.6], M], "#F0A01A"); poly(x, [[24.6, 16], P[1], [19.6, 21.2]], "#FFE9A0"); x.strokeStyle = "#FFF2A8"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(P[0][0], P[0][1] + 2); x.lineTo(...M); x.lineTo(5.6, 27); x.moveTo(...M); x.lineTo(30, 27); x.stroke(); spark(x, 11, 10, 8.4); });

/** Codex's hero: the helmeted miner on his tracks behind a cyan-banded drill, facing right. */
DIG.right = sprite(54, 34, (x) => {
  const lg = (y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  // seat back and roll bar
  x.strokeStyle = "#3E2204"; x.lineWidth = 3.4; x.beginPath(); x.moveTo(2.6, 22); x.lineTo(2.6, 11); x.lineTo(9, 11); x.stroke(); x.strokeStyle = "#FFD83A"; x.lineWidth = 1.8; x.stroke(); x.fillStyle = "#2A1430"; x.fillRect(3.6, 12, 6, 9.6);
  // the drill: steel, black and cyan bands wound round it
  const A = [31, 3.6], B = [31, 28], T = [53.4, 16], q = (p, t) => [lerp(p[0], T[0], t), lerp(p[1], T[1], t)]; poly(x, [[29.8, 1.4], T, [29.8, 30.2]], "#050818"); poly(x, [A, T, B], lg(4, 28, [0, "#FFFFFF"], [0.4, "#C6D6F0"], [1, "#6A7AA8"]));
  for (let i = 0; i < 6; i++) { const t = 0.02 + i * 0.155, s = 0.13; poly(x, [q(A, t), q(A, t + 0.072), q(B, Math.min(1, t + s + 0.072)), q(B, Math.min(1, t + s))], "#0A1030"); poly(x, [q(A, t + 0.072), q(A, t + 0.108), q(B, Math.min(1, t + s + 0.108)), q(B, Math.min(1, t + s + 0.072))], "#2FF0FF"); }
  x.strokeStyle = W0; x.lineWidth = 1; x.beginPath(); x.moveTo(...A); x.lineTo(...T); x.stroke(); x.fillStyle = W0; x.beginPath(); x.arc(52.4, 16, 1, 0, TAU); x.fill();
  x.fillStyle = "#3E2204"; x.beginPath(); x.roundRect(25.4, 6.4, 6.8, 18.8, 2); x.fill(); x.fillStyle = lg(7, 25, [0, "#FFF8D0"], [0.4, "#FFD23A"], [1, "#B85A0C"]); x.beginPath(); x.roundRect(26.4, 7.4, 4.8, 16.8, 1.4); x.fill();
  // overalls, face, helmet and its lamp
  x.fillStyle = "#4A1606"; x.fillRect(9, 9, 17, 14.6); x.fillStyle = lg(16, 23, [0, "#FF8A3A"], [1, "#E8541A"]); x.fillRect(10, 15.6, 15, 7.4); x.fillStyle = "#B83C0C"; x.fillRect(12, 18.6, 3, 4.4); x.fillRect(20, 18.6, 3, 4.4); x.fillStyle = lg(9, 16, [0, "#FFD2A6"], [1, "#EFA87A"]); x.fillRect(10, 8.6, 15, 7.2); x.fillStyle = "#1A1030"; x.fillRect(20.6, 10, 2.6, 3.4); x.fillRect(15.4, 10, 1.8, 3.4); x.fillStyle = "#A85430"; x.fillRect(18, 14, 5, 1);
  x.fillStyle = "#6A3E02"; x.beginPath(); x.roundRect(8, 0.4, 19, 9.4, 3); x.fill(); x.fillStyle = lg(1, 9, [0, "#FFF08A"], [0.4, "#FFD22E"], [1, "#F0A012"]); x.beginPath(); x.roundRect(11, 1.2, 12.4, 5, 2.4); x.fill(); x.fillRect(9, 5, 17.2, 4); x.fillStyle = "#FFF9C8"; x.fillRect(12.4, 2.4, 5, 1.5); x.fillStyle = "#5A6490"; x.fillRect(23, 3.2, 4, 4.4); x.fillStyle = W0; x.fillRect(25, 3.6, 2.8, 3.4);
  // tracks
  x.fillStyle = "#7282BC"; x.beginPath(); x.roundRect(1, 22, 31, 11.4, 5.6); x.fill(); x.fillStyle = "#070A1E"; x.beginPath(); x.roundRect(2.4, 23.4, 28.2, 8.6, 4.2); x.fill(); for (const k of [6.6, 11.6, 16.6, 21.6, 26.6]) { x.fillStyle = "#EAF0FF"; x.beginPath(); x.arc(k, 27.7, 2.4, 0, TAU); x.fill(); x.fillStyle = "#6E80C0"; x.beginPath(); x.arc(k, 27.7, 1.5, 0, TAU); x.fill(); }
});
/** The same miner seen on the shaft: drill at the foot going down, or overhead coming home, the gold riding in the seat behind. */
const shaft = (up, load) => sprite(34, 52, (x) => {
  const lg = (a, b, ...s) => { const g = x.createLinearGradient(a, 0, b, 0); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; }, Y = (v) => (up ? 52 - v : v), q = (p, t) => [lerp(p[0], 17, t), lerp(p[1], 51, t)], P = (pts, f) => poly(x, pts.map(([a, b]) => [a, Y(b)]), f), R = (a, b, w, h, f, r = 0) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, up ? 52 - b - h : b, w, h, r); x.fill(); };
  // drill
  const A = [5, 31], B = [29, 31]; P([[3, 30], [17, 52], [31, 30]], "#050818"); P([A, [17, 51], B], lg(5, 29, [0, "#FFFFFF"], [0.4, "#C6D6F0"], [1, "#6A7AA8"]));
  for (let i = 0; i < 6; i++) { const t = 0.02 + i * 0.155, s = 0.13; P([q(A, t), q(A, t + 0.072), q(B, Math.min(1, t + s + 0.072)), q(B, Math.min(1, t + s))], "#0A1030"); P([q(A, t + 0.072), q(A, t + 0.108), q(B, Math.min(1, t + s + 0.108)), q(B, Math.min(1, t + s + 0.072))], "#2FF0FF"); }
  // tracks either side of the body
  for (const a of [0.6, 27.2]) { R(a, 4, 6.2, 25, "#7282BC", 3); R(a + 1.2, 5.2, 3.8, 22.6, "#070A1E", 1.8); for (let k = 7.6; k < 27; k += 4.4) { x.fillStyle = "#C9D4F4"; x.beginPath(); x.arc(a + 3.1, Y(k), 1.6, 0, TAU); x.fill(); } }
  R(5.6, 3, 22.8, 26, "#4A1606", 2); R(4.4, 26, 25.2, 6.6, "#3E2204", 2); R(5.4, 27, 23.2, 4.6, lg(5, 29, [0, "#FFF8D0"], [0.4, "#FFD23A"], [1, "#B85A0C"]), 1.4);
  // the miner, always the right way up
  const o = up ? 24 : 5; x.fillStyle = "#E8641E"; x.fillRect(7, o + 11, 20, 10); x.fillStyle = "#FF8A3A"; x.fillRect(7, o + 11, 20, 3.4); x.fillStyle = "#B83C0C"; x.fillRect(10, o + 14, 3, 7); x.fillRect(21, o + 14, 3, 7); x.fillStyle = "#FFCB9C"; x.fillRect(9, o + 5, 16, 7.4); x.fillStyle = "#1A1030"; x.fillRect(12.4, o + 7, 2.4, 3.2); x.fillRect(19.2, o + 7, 2.4, 3.2);
  x.fillStyle = "#6A3E02"; x.beginPath(); x.roundRect(7, o - 3.4, 20, 9.6, 3); x.fill(); x.fillStyle = "#FFD22E"; x.beginPath(); x.roundRect(9.6, o - 2.6, 14.8, 5, 2.4); x.fill(); x.fillStyle = "#F7B41C"; x.fillRect(8, o + 1.4, 18, 3.8); x.fillStyle = "#FFF9C8"; x.fillRect(11, o - 1.6, 5, 1.5); x.fillStyle = "#FFFFFF"; x.fillRect(15, o + 0.6, 4, 3.6);
  // the load: nuggets heaped in the open back
  if (load) for (const [a, b, r] of up ? [[10, 48, 3], [17, 49, 3.3], [24, 48, 3], [13.6, 45.4, 2.7], [20.6, 45.4, 2.7]] : [[10, 3.6, 2.4], [24, 3.6, 2.4]]) { x.fillStyle = "#8A4A04"; x.beginPath(); x.arc(a, b, r + 0.7, 0, TAU); x.fill(); x.fillStyle = "#FFC21E"; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = "#FFF6B8"; x.fillRect(a - r * 0.5, b - r * 0.6, r * 0.9, r * 0.6); }
});
Object.assign(DIG, { down0: shaft(false, false), down: shaft(false, true), up0: shaft(true, false), up: shaft(true, true) });
export const scenes = {
  ...R1,
  mid(c, W, H) {
    const m = mine(c, W, H, { dig: { x: 4, y: 8, face: "right" } }); beam(c, m, "right"); const tx = m.X + 70; glow(c, tx + 2, m.Y, 26, "#FFB04A", 0.9);
    for (const [dx, dy, r, q] of [[-6, -31, 6.4, 0.4], [9, -23, 4.8, 1.2], [-16, 26, 5.8, 2], [6, 28, 6.8, 0.9]]) { trail(c, tx, m.Y + 2, tx + dx, m.Y + dy, 7, "#FFB06A", 0.6); c.save(); c.translate(tx + dx, m.Y + dy); c.rotate(q); c.fillStyle = "#33222E"; c.fillRect(-r + 1, -r * 0.7 + 1.6, r * 2, r * 1.5); c.fillStyle = "#C08A8E"; c.fillRect(-r, -r * 0.7, r * 2, r * 1.4); c.fillStyle = "#F0C8B8"; c.fillRect(-r, -r * 0.7, r * 2, r * 0.45); c.restore(); }
    glow(c, m.X + 20, m.Y - 22, 16, "#FFF2C0", 0.9); carried(c, m.X - 4, m.Y - 47, "38"); controls(c, W, H, 2); bloom(c, 7, 0.42);
  },
  /** Joe's A / B: the very same moment with the pickups as raw finds. */
  "mid-raw"(c, W, H) { const cut = { ...SPR }; Object.assign(SPR, RAW); try { scenes.mid(c, W, H); } finally { Object.assign(SPR, cut); } },
};
