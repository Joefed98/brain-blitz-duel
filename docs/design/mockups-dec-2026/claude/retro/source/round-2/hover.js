// Hover, round 2: Codex's deep violet space, round 1's ship drawn smooth, and Joe's mix of solid gates: brick for rising and falling, glass tube for level.
import { TAU, bloom, clamp, css, cv, fbm, glow, lerp, mix, neon, rng, shock } from "../kit.js";
import { CY, GD, K, MG, OR, saucerVec, scenes as R1 } from "../hover.js";

function space(c, W, H, { warm = null } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#010208"); g.addColorStop(0.42, "#050618"); g.addColorStop(1, "#040720"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Codex's slow violet clouds: broad, soft and few
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), t = cv(w, h), x = t.getContext("2d"), im = x.createImageData(w, h), f = fbm(58, 5), B = [[0.1, 0.2, 0.46, 0.17, "#4A2A9A"], [0.78, 0.4, 0.62, 0.2, "#7A2F9E"], [0.3, 0.46, 0.7, 0.13, "#2C3A9C"], [0.1, 0.7, 0.5, 0.17, "#6A2A92"], [0.9, 0.8, 0.5, 0.17, "#3A2F9A"]].map((b, i) => (warm ? [b[0], b[1], b[2] * 1.25, b[3] * 1.35, mix(warm, b[4], i % 2 ? 0.45 : 0.15)] : b)), lift = warm ? 0.7 : 0.66;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = 0.35 + 1.25 * clamp(f(i / 34, j / 26) - 0.2); let r = 0, q = 0, b = 0; for (const [u, v, su, sv, col] of B) { const d = ((i / w - u) / su) ** 2 + ((j / h - v) / sv) ** 2, a = Math.exp(-d * 1.5) * n * lift, k = mix(col, col, 0); r += k[0] * a; q += k[1] * a; b += k[2] * a; } const k = (j * w + i) * 4; im.data[k] = r; im.data[k + 1] = q; im.data[k + 2] = b; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H); c.restore();
  // still points of light: nothing in the background is drawn out into a line
  if (K.dots === false) return; const r = rng(27); for (let i = 0; i < 260; i++) { const m = r(), X = r() * W, Y = r() * H, s = m > 0.95 ? 1.15 : m > 0.7 ? 0.75 : 0.45, col = ["#FFFFFF", "#C9D6FF", "#FFE3B8", "#D9BCFF"][Math.floor(r() * 4)]; c.fillStyle = css(col, 0.35 + 0.6 * r()); c.beginPath(); c.arc(X, Y, s, 0, TAU); c.fill(); if (m > 0.95) glow(c, X, Y, 9, col, 0.6); }
}
const art = {};
function hull(c, w, dead = false) { const k = dead ? "d" : "l"; if (!art[k]) { const t = cv(42 * 12, 27 * 12), x = t.getContext("2d"); x.scale(12, 12); saucerVec(dead)(x); art[k] = t; } c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(art[k], -w / 2, (-w * 27) / 84, w, (w * 27) / 42); }
function ship(c, x, y, { tilt = 0, w = 46, shields = 0, dead = 0, beam = 1, up = 0 } = {}) {
  if (w === 42) w = 46; const z = w / 46; if (!dead) glow(c, x, y, 66 * z, "#FFC24A", 0.5); c.save(); c.translate(x, y); c.rotate(tilt);
  if (beam) { c.save(); c.globalCompositeOperation = "lighter"; const L = 38 + 46 * up, g = c.createLinearGradient(0, 11, 0, 11 + L); g.addColorStop(0, css("#FFF3C0", 0.85 * beam)); g.addColorStop(0.25, css("#FFC23A", 0.45 * beam)); g.addColorStop(1, css("#FF7A2A", 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-9, 11); c.lineTo(9, 11); c.lineTo(17, 11 + L); c.lineTo(-17, 11 + L); c.fill(); c.fillStyle = css("#FFFFFF", 0.6 * beam); c.beginPath(); c.moveTo(-5.5, 12); c.lineTo(5.5, 12); c.lineTo(0, 12 + L * 0.45); c.fill(); c.restore(); }
  hull(c, w, !!dead); if (!dead) { glow(c, -4 * z, -9 * z, 14, "#8FE8FF", 0.6); for (const k of [-18, -3.6, 10.8]) glow(c, k * z, 4.4 * z, 7, "#FF5AD8", 0.7); }
  for (let i = 0; i < shields; i++) { const r = 32 + i * 5.5; neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, -0.95, 0.95), "#59D8FF", 1.8, { a: 0.95 - i * 0.18 }); if (beam > 0.5) neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, Math.PI - 0.6, Math.PI + 0.6), "#59D8FF", 1.4, { a: 0.55 - i * 0.12, core: null }); } c.restore();
}
function race(c, W, p, col = CY) {
  const x0 = 16, x1 = W - 16, y = 14, x = lerp(x0, x1, p); c.fillStyle = "rgba(4,6,28,.7)"; c.beginPath(); c.roundRect(x0 - 5, y - 5, x1 - x0 + 10, 10, 5); c.fill(); c.strokeStyle = "rgba(170,190,255,.42)"; c.lineWidth = 1; c.stroke();
  if (p > 0.01) neon(c, (k) => { k.moveTo(x0, y); k.lineTo(x, y); }, col, 3); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF"; c.fillRect(x1 - 12 + i * 4, y - 8 + j * 4, 4, 4); } glow(c, x, y, 18, GD, 0.9); c.save(); c.translate(x, y); hull(c, 24); c.restore();
}
Object.assign(K, { sky: space, saucer: ship, progress: race, streaks: () => {}, still: true });
/** The boost line. `add` is the stretch a gate has just put in it, still white-hot. */
function boostLine(c, W, H, v, add = 0, from = null) {
  const L = W * 0.5, x0 = (W - L) / 2, y = H - 26, X = (t) => x0 + L * t; c.fillStyle = "rgba(4,6,28,.78)"; c.beginPath(); c.roundRect(x0 - 4, y - 6, L + 8, 12, 6); c.fill(); c.strokeStyle = "rgba(190,205,255,.6)"; c.lineWidth = 1; c.stroke();
  if (from !== null) glow(c, from, y, 60, GD, 1, 0.6); neon(c, (p) => { p.moveTo(X(0) + 2, y); p.lineTo(X(v) - 2, y); }, GD, 5); if (add) { neon(c, (p) => { p.moveTo(X(v), y); p.lineTo(X(v + add) - 2, y); }, "#FFF3C0", 7.4, { bloom: 1.6 }); glow(c, X(v + add), y, 48, "#FFFFFF", 1); glow(c, X(v + add / 2), y, 66, GD, 0.9, 0.5); }
}
/** The one mark: an arrow up (rising), down (falling) or flat (level). */
function sign(c, x, y, dir, col, { s = 1, a = 1, core = "#FFFFFF" } = {}) {
  c.save(); c.translate(x, y); c.rotate((-dir * Math.PI) / 2); c.scale(s, s); glow(c, 0, 0, 40, col, 0.5 * a);
  neon(c, (k) => { k.moveTo(-17, 0); k.lineTo(15, 0); k.moveTo(3, -13); k.lineTo(16, 0); k.lineTo(3, 13); }, col, 5, { a, core, bloom: 0.45 }); c.restore();
}
/* ── the gates (Joe's pick): rising and falling gates are today's live gate, level gates are the glass tube. Each has one small arrow in the gap ── */
const across = (c, x, w, L) => { const g = c.createLinearGradient(x - w, 0, x + w, 0); for (const [p, q] of L) g.addColorStop(p, typeof q === "string" && q.startsWith("rgba") ? q : css(q)); return g; };
const steel = (col, k = 0.14) => [[0, "#151935"], [0.12, "#6E7AB4"], [0.28, "#EEF2FF"], [0.4, "#A2AEDC"], [0.68, "#454F82"], [0.92, "#1B2046"], [1, "#4C5890"]].map(([p, q]) => [p, mix(q, col, k)]);
/** Level: round 1's glass tube at half the width: thick dark glass with the gate's colour lit inside it, steel joints, and a solid docking cap. `s` is -1 for the wall above the gap, 1 for the wall below. */
const TUBE = 10, CAPW = 15;
function tube(c, H, x, y, s, col, hot = 0) {
  const end = s < 0 ? -6 : H + 6, len = Math.abs(end - y), in_ = hot ? mix(col, GD, 0.12) : col; c.save(); c.translate(x, y); c.scale(1, s);
  glow(c, 0, 14, 46, col, 0.34 + 0.3 * hot);
  c.fillStyle = across(c, 0, TUBE, [[0, mix(col, "#05030F", 0.5)], [0.13, mix(col, "#05030F", 0.74)], [0.5, mix(col, "#05030F", 0.7 - 0.12 * hot)], [0.87, mix(col, "#05030F", 0.8)], [1, mix(col, "#05030F", 0.62)]]); c.fillRect(-TUBE, 0, TUBE * 2, len);
  // the light inside: strongest by the gap, never leaving the glass
  c.save(); c.beginPath(); c.rect(-TUBE, 0, TUBE * 2, len); c.clip(); c.globalCompositeOperation = "lighter";
  const v = c.createLinearGradient(0, 0, 0, len); v.addColorStop(0, css(in_, 0.72 + 0.14 * hot)); v.addColorStop(0.35, css(in_, 0.46 + 0.12 * hot)); v.addColorStop(1, css(in_, 0.3 + 0.12 * hot)); c.fillStyle = v; c.filter = "blur(4.6px)"; c.fillRect(-3.4, -8, 7.8, len + 16); c.filter = "none"; c.restore();
  // the glass itself: a hard shine down the lit side, a soft one coming back on the other, dark cut edges
  c.fillStyle = "rgba(255,255,255,.66)"; c.fillRect(-TUBE + 2.6, 0, 1.7, len); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(-TUBE + 5, 0, 2, len); c.fillStyle = css(mix(col, "#FFFFFF", 0.4), 0.3); c.fillRect(TUBE - 4, 0, 1.4, len);
  c.fillStyle = css(mix(col, "#FFFFFF", 0.12), 0.95); c.fillRect(-TUBE - 0.4, 0, 1.4, len); c.fillStyle = css(mix(col, "#05030F", 0.25), 0.95); c.fillRect(TUBE - 1, 0, 1.4, len);
  for (let q = 128; q < len; q += 104) { c.fillStyle = "rgba(3,2,12,.55)"; c.fillRect(-TUBE, q - 2, TUBE * 2, 13); c.fillStyle = across(c, 0, TUBE + 2, steel(col)); c.beginPath(); c.roundRect(-TUBE - 2, q, TUBE * 2 + 4, 8, 1.6); c.fill(); c.fillStyle = "rgba(4,3,18,.5)"; c.fillRect(-TUBE - 2, q + 3.4, TUBE * 2 + 4, 1.2); }
  // the docking cap
  const sh = c.createLinearGradient(0, 27, 0, 40); sh.addColorStop(0, "rgba(3,2,12,.85)"); sh.addColorStop(1, "rgba(3,2,12,0)"); c.fillStyle = sh; c.fillRect(-TUBE, 26, TUBE * 2, 14);
  const body = () => { c.beginPath(); c.moveTo(-CAPW, 5); c.lineTo(CAPW, 5); c.lineTo(CAPW, 19); c.lineTo(TUBE + 1, 28); c.lineTo(-TUBE - 1, 28); c.lineTo(-CAPW, 19); c.closePath(); };
  c.fillStyle = across(c, 0, CAPW, steel(col, 0.2)); body(); c.fill(); const d = c.createLinearGradient(0, 5, 0, 28); d.addColorStop(0, "rgba(255,255,255,.22)"); d.addColorStop(0.35, "rgba(255,255,255,0)"); d.addColorStop(1, "rgba(5,4,20,.62)"); c.fillStyle = d; body(); c.fill(); c.strokeStyle = "#0B0D22"; c.lineWidth = 1; body(); c.stroke();
  c.fillStyle = "#070616"; c.beginPath(); c.roundRect(-CAPW + 4, 9.5, CAPW * 2 - 8, 7.5, 2.4); c.fill(); neon(c, (p) => { p.moveTo(-CAPW + 8, 13.2); p.lineTo(CAPW - 8, 13.2); }, in_, 2.8, { bloom: 0.6 + hot });
  const g = c.createLinearGradient(0, 0, 0, 6.5); g.addColorStop(0, "#FFFDE8"); g.addColorStop(0.3, "#FFE27A"); g.addColorStop(0.7, "#F2A41E"); g.addColorStop(1, "#8A4E0A"); glow(c, 0, 0, 30, GD, 0.35 + 0.45 * hot, 0.5); c.fillStyle = g; c.beginPath(); c.roundRect(-CAPW - 1, 0, CAPW * 2 + 2, 6.5, 1.6); c.fill(); c.restore();
}
/** Rising and falling: today's live gate (`drawPipe`): 40 wide, courses 12 deep with a centre seam, a lit left side and a shaded right, and the bright lip that stands 1 px proud of the wall. */
const BRICK = 20;
function wall(c, H, x, y, s, col, hot = 0) {
  const end = s < 0 ? -6 : H + 6, len = Math.abs(end - y), w = BRICK * 2, q = hot ? mix(col, "#FFFFFF", 0.1) : col; c.save(); c.translate(x, y); glow(c, 0, 0, 44, col, 0.75 + 0.2 * hot, 0.75);
  c.beginPath(); c.rect(-BRICK, s < 0 ? -len : 0, w, len); c.save(); c.clip();
  for (let i = 0; i * 12 < len + 12; i++) {
    const t = s < 0 ? -8 - (i + 1) * 12 : 8 + i * 12, far = Math.min(1, (i * 12) / 330) * (hot ? 0.12 : 0.3), m = mix(mix(q, "#05020F", i % 2 ? 0.36 : 0.2), "#05020F", far);
    c.fillStyle = css(mix(col, "#05020F", 0.86)); c.fillRect(-BRICK, t, w, 12);
    const g = c.createLinearGradient(0, t, 0, t + 11); g.addColorStop(0, css(mix(m, "#FFFFFF", 0.08))); g.addColorStop(0.3, css(m)); g.addColorStop(1, css(mix(m, "#05020F", 0.34))); c.fillStyle = g; c.fillRect(-BRICK, t, w, 10.6);
    c.fillStyle = css("#FFFFFF", 0.62 - far); c.fillRect(-BRICK + 2, t + 1.4, w - 4, 1); c.fillStyle = css("#05020F", 0.55); c.fillRect(-0.5, t + 3, 1.2, 7.4);
  }
  c.fillStyle = across(c, 0, BRICK, [[0, "rgba(255,255,255,.3)"], [0.18, "rgba(255,255,255,.1)"], [0.5, "rgba(0,0,0,0)"], [0.8, "rgba(6,2,24,.3)"], [1, "rgba(6,2,24,.72)"]]); c.fillRect(-BRICK, -len, w, len * 2);
  c.fillStyle = "rgba(255,255,255,.34)"; c.fillRect(-BRICK + 4, -len, 4, len * 2); c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(-BRICK + 1.6, -len, 1, len * 2); c.fillStyle = "rgba(10,0,38,.34)"; c.fillRect(BRICK - 8, -len, 6, len * 2); c.fillStyle = "rgba(4,1,16,.6)"; c.fillRect(BRICK - 1.6, -len, 1.6, len * 2);
  c.restore(); c.scale(1, s);
  c.fillStyle = "rgba(4,1,16,.6)"; c.fillRect(-BRICK, 7, w, 2.4); const g = c.createLinearGradient(0, 0, 0, 8); g.addColorStop(0, css(mix(q, "#FFFFFF", 0.45))); g.addColorStop(0.45, css(q)); g.addColorStop(1, css(mix(q, "#05020F", 0.4))); c.fillStyle = g; c.fillRect(-BRICK - 1, 0, w + 2, 7.4); c.fillStyle = "#FFF1FF"; c.fillRect(-BRICK - 1, 0, w + 2, 2.2); c.restore();
}
const ARROW = 0.72;
const kind = (dir) => (dir ? wall : tube);
/** A gate still to fly, and one just flown the right way: its arrow turns gold and the gate brightens. */
function gate(c, H, x, top, bot, dir, col, at = 0.5) { kind(dir)(c, H, x, top, -1, col); kind(dir)(c, H, x, bot, 1, col); sign(c, x, lerp(top, bot, at), dir, col, { s: ARROW }); }
function flown(c, H, x, top, bot, dir, col) { glow(c, x, (top + bot) / 2, 150, col, 0.34); kind(dir)(c, H, x, top, -1, col, 1); kind(dir)(c, H, x, bot, 1, col, 1); sign(c, x, lerp(bot, top, 0.165), dir, GD, { s: ARROW }); }
K.gate = gate;
// Shared with round 3.
export { tube, wall, boostLine };
export const scenes = {
  start: R1.start,
  mid(c, W, H) {
    const s = H / 792, G = [[W * 0.29, 0.4 * H, 1, MG], [W * 0.6, 0.26 * H, 0, CY], [W * 0.905, 0.47 * H, -1, OR]], gap = 150 * s; space(c, W, H);
    const [x, top] = G[0]; flown(c, H, x, top, top + gap, 1, MG); for (const [a, b, d, col] of G.slice(1)) gate(c, H, a, b, b + gap, d, col);
    const y = top + gap * 0.42; shock(c, x, top + gap / 2, gap * 0.66, GD, 3, 0.9); ship(c, x + 12, y, { tilt: -0.2, shields: 2, up: 0.55 });
    race(c, W, 0.46); boostLine(c, W, H, 0.5, 0.2, x); bloom(c, 9, 0.46);
  },
  win1: R1.win1, win2: R1.win2, win3: R1.win3, loss1: R1.loss1, loss2: R1.loss2, loss3: R1.loss3,
};
