// Hover, round 3: today's own pixel UFO back as the hero, gates that throw more light, and square stars, sparks and smoke.
import { TAU, banked, bloom, clamp, css, edgeLight, glow, lerp, mix, neon, shock } from "../kit.js";
import { CY, GD, K, MG, OR, afterburn, arc, boost, course, finishGate, scenes as R1 } from "../hover.js";
import "../round-2/hover.js";
import { tube, wall, boostLine } from "../round-2/hover.js";
import { bits, pixStars, pixel, puff, sparks } from "./px.js";
const RD = "#FF3B5C", space2 = K.sky;
function space(c, W, H, o) { K.dots = false; space2(c, W, H, o); K.dots = true; pixStars(c, W, H, 170, 27, { big: 0.055 }); }
/* Today's live ship, block for block: shape and colours are drawSaucerBody's own (src/lib/arcade/hover.renderer.ts, disc radius 13.5, 2 px blocks), drawn crisp and lit from the upper left. It leans by a shear, as it does live. */
const block = (dx, dy, R = 13.5) => {
  if (dx * dx + dy * dy > R * R) return null; const dome = dy + R * 0.12, rr = dx * dx + dome * dome, ey = (dy - R * 0.18) / (R * 0.52);
  if (dome < 0 && rr <= (R * 0.66) ** 2) return dx < -R * 0.08 && dx > -R * 0.5 && dome < -R * 0.22 && dome > -R * 0.52 ? "#E9FBFF" : rr > (R * 0.5) ** 2 ? "#2E8FC4" : "#5CD0FF";
  if ((dx / R) ** 2 + ey * ey > 1) return null; return ey > 0.4 ? (Math.floor((dx + R) / 4) % 3 === 0 ? "#FFFFFF" : "#B8901C") : ey < -0.45 ? "#FFF1B0" : ey > 0.1 ? "#E2B32E" : "#FFD84A";
};
function ufo(c, w, lean = 0, dead = false) {
  const z = w / 28, b = 2 * z, big = w > 30, at = (i, j) => block((i + 0.5) * 2, (j + 0.5) * 2); c.save();
  if (big && !dead) { c.strokeStyle = "rgba(255,223,118,.85)"; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 13.4 * z, 0, TAU); c.stroke(); } c.transform(1, Math.tan(lean), 0, 1, 0, 0);
  for (let j = -7; j < 7; j++) for (let i = -7; i < 7; i++) { let q = at(i, j); if (!q) continue; if (dead) q = mix(mix(q, "#4A4258", 0.45), "#0A0718", q === "#FFFFFF" ? 0.75 : 0.42); c.fillStyle = css(mix(q, "#3A1A08", big ? clamp((i + 1) / 7) * 0.24 : 0)); c.fillRect(i * b, j * b, b + 0.15, b + 0.15); if (!big) continue; const e = dead ? 0.4 : 1;
    if (!at(i, j - 1)) { c.fillStyle = `rgba(255,255,255,${0.8 * e})`; c.fillRect(i * b, j * b, b + 0.15, 0.9); } if (!at(i - 1, j)) { c.fillStyle = `rgba(255,255,255,${0.5 * e})`; c.fillRect(i * b, j * b, 0.8, b); } if (!at(i, j + 1)) { c.fillStyle = "rgba(70,34,4,.55)"; c.fillRect(i * b, (j + 1) * b - 1, b + 0.15, 1); } }
  c.restore();
}
function ship(c, x, y, { tilt = 0, w = 46, shields = 0, dead = 0, beam = 1, up = 0 } = {}) {
  if (w === 42) w = 50; const z = w / 46, b = (w / 14), s = 0.62 * tilt; if (!dead) { glow(c, x, y, 74 * z, "#FFC24A", 0.6); }
  if (beam) { // the engine's light, in the ship's own squares
    const n = Math.round(8 + 9 * up); c.save(); c.globalCompositeOperation = "lighter"; for (let k = 0; k < n; k++) { const t = k / n, m = 2 + Math.round(t * 2.4), Y = y + 5 * b + k * b, X = x - Math.sin(tilt) * k * b * 0.9; for (let i = -m; i < m; i++) { const e = 1 - Math.abs(i + 0.5) / (m + 0.6); c.fillStyle = css(e > 0.6 ? mix("#FFFFFF", "#FFC23A", t) : mix("#FFD84A", "#FF6A2A", t), beam * (1 - t) ** 1.25 * (e > 0.6 ? 0.95 : 0.55)); c.fillRect(X + i * b, Y, b + 0.1, b + 0.1); } } c.restore(); glow(c, x, y + 26, 44, "#FFB52E", 0.4 * beam);
  }
  c.save(); c.translate(x, y); ufo(c, w, s, !!dead); if (!dead) glow(c, -3 * z, -9 * z, 16, "#8FE8FF", 0.5);
  for (let i = 0; i < shields; i++) { const r = 33 + i * 5.5; for (const [m, a, u] of [[0, 0.95 - i * 0.18, 0.95], [Math.PI, 0.55 - i * 0.12, 0.6]]) if (!m || beam > 0.5) neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, tilt, m - u, m + u), "#59D8FF", 1.9, { a, core: m ? null : "#FFFFFF" }); } c.restore();
}
function race(c, W, p, col = CY) {
  const x0 = 16, x1 = W - 16, y = 14, x = lerp(x0, x1, p); c.fillStyle = "rgba(4,6,28,.7)"; c.beginPath(); c.roundRect(x0 - 5, y - 5, x1 - x0 + 10, 10, 5); c.fill(); c.strokeStyle = "rgba(170,190,255,.42)"; c.lineWidth = 1; c.stroke();
  if (p > 0.01) neon(c, (k) => { k.moveTo(x0, y); k.lineTo(x, y); }, col, 3); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF"; c.fillRect(x1 - 12 + i * 4, y - 8 + j * 4, 4, 4); } glow(c, x, y, 20, GD, 0.9); c.save(); c.translate(x, y); ufo(c, 21); c.restore();
}
/* ── the gates: round 2's mix, now lamps in their own right ── */
const UP = ["000010000", "000111000", "001111100", "011111110", "111111111", "000111000", "000111000", "000111000"], DOWN = [...UP].reverse(), FLAT = Array.from({ length: 9 }, (_, j) => UP.map((r) => r[j]).reverse().join(""));
const sign = (c, x, y, dir, col) => { glow(c, x, y, 46, col, 0.85); bits(c, x, y, 2.6, dir > 0 ? UP : dir < 0 ? DOWN : FLAT, col); };
/** The light a gate throws on the sky either side of it, strongest at the gap. */
function halo(c, H, x, y, s, col, k, w) {
  const e = s < 0 ? -60 : H + 60, a = Math.min(y, e), h = Math.abs(e - y); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createLinearGradient(0, y, 0, y + s * H * 0.7); g.addColorStop(0, css(col, 1)); g.addColorStop(0.25, css(col, 0.72)); g.addColorStop(1, css(col, 0.5)); c.fillStyle = g;
  for (const [d, b, al] of [[14, 52, 0.55], [5, 20, 0.6]]) { c.globalAlpha = al * k; c.filter = `blur(${b}px)`; c.fillRect(x - w - d, a, (w + d) * 2, h); } c.restore(); glow(c, x, y, 92, col, 0.6 * k, 0.62);
}
const half = (c, H, x, y, s, dir, col, hot = 0) => {
  halo(c, H, x, y, s, col, 0.85 + 0.35 * hot, dir ? 20 : 10); (dir ? wall : tube)(c, H, x, y, s, col, hot);
  // light coming off the wall itself: its lit edges, and the lip at the gap
  const e = s < 0 ? -6 : H + 6, w = dir ? 20 : 10; neon(c, (p) => { for (const d of [-w, w]) { p.moveTo(x + d, y + s * 9); p.lineTo(x + d, e); } }, col, 1.5, { core: null, a: 0.8, bloom: 1 }); if (dir) { c.fillStyle = css(mix(col, "#FFFFFF", 0.72)); c.fillRect(x - w - 1, s < 0 ? y - 3 : y, w * 2 + 2, 3); glow(c, x, y, 40, "#FFFFFF", 0.42, 0.4); }
};
const gate = (c, H, x, top, bot, dir, col, at = 0.5) => { half(c, H, x, top, -1, dir, col); half(c, H, x, bot, 1, dir, col); sign(c, x, lerp(top, bot, at), dir, col); };
const flown = (c, H, x, top, bot, dir, col) => { glow(c, x, (top + bot) / 2, 160, col, 0.4); half(c, H, x, top, -1, dir, col, 1); half(c, H, x, bot, 1, dir, col, 1); sign(c, x, lerp(bot, top, 0.165), dir, GD); };
/** The gantry's lamps in stepped edges, under the same red light. */
const bulb = (c, x, y, r, col, on) => { pixel(c, `lamp${r}`, x, y, r * 2 + 16, r * 2 + 16, 2.5, (k) => { const R = r + 8; k.translate(R, R); k.fillStyle = "#0A0C20"; k.beginPath(); k.arc(0, 0, r + 7, 0, TAU); k.fill(); const m = k.createLinearGradient(0, -R, 0, R); m.addColorStop(0, "#C6D2FF"); m.addColorStop(0.4, "#4A568E"); m.addColorStop(1, "#1C2248"); k.strokeStyle = m; k.lineWidth = 4; k.stroke(); const g = k.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.24, css(mix(col, "#FFFFFF", 0.55))); g.addColorStop(0.6, col); g.addColorStop(1, css(mix(col, "#12040A", 0.5))); k.fillStyle = g; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.fill(); k.fillStyle = "rgba(255,255,255,.7)"; k.fillRect(-r * 0.6, -r * 0.62, r * 0.6, 5); }); if (on) glow(c, x, y, r * 3.6, col, 0.8); };
Object.assign(K, { sky: space, saucer: ship, progress: race, gate, lamp: bulb });
export const scenes = {
  start: R1.start,
  mid(c, W, H) {
    const s = H / 792, G = [[W * 0.29, 0.4 * H, 1, MG], [W * 0.6, 0.26 * H, 0, CY], [W * 0.905, 0.47 * H, -1, OR]], gap = 156 * s; space(c, W, H);
    const [x, top] = G[0]; flown(c, H, x, top, top + gap, 1, MG); for (const [a, b, d, col] of G.slice(1)) gate(c, H, a, b, b + gap, d, col);
    const y = top + gap * 0.4; shock(c, x, top + gap / 2, gap * 0.66, GD, 3, 0.9); ship(c, x + 12, y, { tilt: -0.2, shields: 2, up: 0.55 }); race(c, W, 0.46); boostLine(c, W, H, 0.5, 0.2, x); bloom(c, 9, 0.46);
  },
  win1: R1.win1, win2: R1.win2, win3: R1.win3,
  loss1(c, W, H) {
    space(c, W, H); course(c, W, H, 0.86, CY); finishGate(c, W * 0.9, H, "#8C9BE0", 0.15); gate(c, H, 24, 0.3 * H, 0.49 * H, 0, CY); const x = W * 0.52, y = H * 0.4;
    for (const [dx, dy, r, w] of [[-50, 4, 15, 0.7], [-82, -6, 20, 0.35], [-120, -20, 25, 0]]) puff(c, x + dx, y + dy, r, 0.85, w); glow(c, x - 24, y + 4, 60, "#FF7A2A", 0.95); afterburn(c, x - 18, y + 4, 44); ship(c, x, y, { tilt: 0.2, beam: 0.35 });
    sparks(c, x - 20, y + 10, [[2.7, 66, 8], [2.05, 58, 7]]); arc(c, x - 17, y - 13, x + 19, y + 1, 8, "#8FE8FF", 1.8); race(c, W, 0.93); boost(c, W, H, 0.04); bloom(c, 9, 0.5);
  },
  loss2(c, W, H) {
    space(c, W, H, { warm: "#8A2440", a: 0.8 }); course(c, W, H, 0.42, CY); finishGate(c, W * 0.86, H, "#8C9BE0", 0.05); const x = W * 0.5, y = H * 0.5;
    for (const [dx, dy, r, w] of [[-14, -46, 24, 0.45], [-34, -88, 30, 0.2], [-50, -138, 35, 0]]) puff(c, x + dx, y + dy, r, 0.8, w); glow(c, x, y + 8, 150, RD, 0.75); ship(c, x, y, { tilt: 0.5, w: 52, dead: 1, beam: 0 }); glow(c, x - 6, y + 18, 48, "#FF8A3A", 0.95);
    arc(c, x - 27, y - 18, x + 25, y - 4, 5, "#8FE8FF", 1.8); arc(c, x - 18, y + 6, x + 30, y + 18, 15, "#8FE8FF", 1.8); arc(c, x + 20, y - 8, x + 46, y - 36, 11, "#8FE8FF", 1.8); sparks(c, x - 6, y + 16, [[1.95, 84, 10], [2.5, 64, 8], [1.35, 70, 9]]); race(c, W, 0.93, RD); bloom(c, 10, 0.55);
  },
  loss3(c, W, H) {
    space(c, W, H, { warm: "#A32A48", a: 1.05 }); course(c, W, H, 0, CY); finishGate(c, W * 0.8, H, RD, 0.12); const x = W * 0.42, y = H - 78; for (const [dx, dy, r] of [[6, -46, 19], [16, -92, 25], [28, -146, 30]]) puff(c, x + dx, y + dy, r, 0.5);
    glow(c, x, y, 170, RD, 0.55); ship(c, x, y, { tilt: 0.3, w: 52, dead: 1, beam: 0 }); glow(c, x + 6, y + 14, 16, "#FF5A3A", 0.9); edgeLight(c, W, H, RD, 0.34); race(c, W, 0.93, RD); bloom(c, 10, 0.45); banked(c, W, H, [], false);
  },
};
