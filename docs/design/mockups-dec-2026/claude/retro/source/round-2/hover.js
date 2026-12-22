// Hover, round 2: Codex's deep violet space, round 1's ship drawn smooth, and the two gates side by side for Joe's pick.
import { TAU, bloom, clamp, css, cv, fbm, glow, lerp, mix, neon, rng } from "../kit.js";
import { CY, GD, HALF, MG, boost, clampEnd, gateA, goldEnd, saucerVec } from "../hover.js";

function space(c, W, H) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#010208"); g.addColorStop(0.42, "#050618"); g.addColorStop(1, "#040720"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Codex's slow violet clouds: broad, soft and few
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), t = cv(w, h), x = t.getContext("2d"), im = x.createImageData(w, h), f = fbm(58, 5), B = [[0.1, 0.2, 0.46, 0.17, "#4A2A9A"], [0.78, 0.4, 0.62, 0.2, "#7A2F9E"], [0.3, 0.46, 0.7, 0.13, "#2C3A9C"], [0.1, 0.7, 0.5, 0.17, "#6A2A92"], [0.9, 0.8, 0.5, 0.17, "#3A2F9A"]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = 0.35 + 1.25 * clamp(f(i / 34, j / 26) - 0.2); let r = 0, q = 0, b = 0; for (const [u, v, su, sv, col] of B) { const d = ((i / w - u) / su) ** 2 + ((j / h - v) / sv) ** 2, a = Math.exp(-d * 1.5) * n * 0.66, k = mix(col, col, 0); r += k[0] * a; q += k[1] * a; b += k[2] * a; } const k = (j * w + i) * 4; im.data[k] = r; im.data[k + 1] = q; im.data[k + 2] = b; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H); c.restore();
  // still points of light: nothing in the background is drawn out into a line
  const r = rng(27); for (let i = 0; i < 260; i++) { const m = r(), X = r() * W, Y = r() * H, s = m > 0.95 ? 1.15 : m > 0.7 ? 0.75 : 0.45, col = ["#FFFFFF", "#C9D6FF", "#FFE3B8", "#D9BCFF"][Math.floor(r() * 4)]; c.fillStyle = css(col, 0.35 + 0.6 * r()); c.beginPath(); c.arc(X, Y, s, 0, TAU); c.fill(); if (m > 0.95) glow(c, X, Y, 9, col, 0.6); }
}
const art = {};
/** Round 1's saucer from its own curves, never through the pixel grid. */
function hull(c, w) { if (!art.l) { const t = cv(42 * 12, 27 * 12), x = t.getContext("2d"); x.scale(12, 12); saucerVec(false)(x); art.l = t; } c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(art.l, -w / 2, (-w * 27) / 84, w, (w * 27) / 42); }
function ship(c, x, y, { tilt = 0, w = 46, shields = 2 } = {}) {
  glow(c, x, y, 66, "#FFC24A", 0.5); c.save(); c.translate(x, y); c.rotate(tilt); c.save(); c.globalCompositeOperation = "lighter"; const L = 82, g = c.createLinearGradient(0, 11, 0, 11 + L); g.addColorStop(0, css("#FFF3C0", 0.85)); g.addColorStop(0.25, css("#FFC23A", 0.45)); g.addColorStop(1, css("#FF7A2A", 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-9, 11); c.lineTo(9, 11); c.lineTo(17, 11 + L); c.lineTo(-17, 11 + L); c.fill(); c.fillStyle = css("#FFFFFF", 0.6); c.beginPath(); c.moveTo(-5.5, 12); c.lineTo(5.5, 12); c.lineTo(0, 12 + L * 0.45); c.fill(); c.restore();
  hull(c, w); glow(c, -4, -9, 14, "#8FE8FF", 0.6); for (const k of [-18, -3.6, 10.8]) glow(c, k, 4.4, 7, "#FF5AD8", 0.7);
  for (let i = 0; i < shields; i++) { const r = 32 + i * 5.5; neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, -0.95, 0.95), "#59D8FF", 1.8, { a: 0.95 - i * 0.18 }); neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, Math.PI - 0.6, Math.PI + 0.6), "#59D8FF", 1.4, { a: 0.55 - i * 0.12, core: null }); } c.restore();
}
function race(c, W, p) {
  const x0 = 16, x1 = W - 16, y = 14, x = lerp(x0, x1, p); c.fillStyle = "rgba(4,6,28,.7)"; c.beginPath(); c.roundRect(x0 - 5, y - 5, x1 - x0 + 10, 10, 5); c.fill(); c.strokeStyle = "rgba(170,190,255,.42)"; c.lineWidth = 1; c.stroke();
  neon(c, (k) => { k.moveTo(x0, y); k.lineTo(x, y); }, CY, 3); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF"; c.fillRect(x1 - 12 + i * 4, y - 8 + j * 4, 4, 4); } glow(c, x, y, 18, GD, 0.9); c.save(); c.translate(x, y); hull(c, 24); c.restore();
}
/** The glass tube: clear, lit from inside, one hard highlight down it, and no arrows. Its ends are the docking clamps. */
function tube(c, x, y0, y1, col, open) {
  const e = open === 1 ? y1 : y0, far = open === 1 ? y0 : y1, g = c.createLinearGradient(x - HALF, 0, x + HALF, 0); for (const [p, q, a] of [[0, mix(col, "#1A0A3C", 0.35), 0.9], [0.1, mix(col, "#0C0828", 0.7), 0.6], [0.24, "#8E7CE0", 0.5], [0.36, "#F1E8FF", 0.92], [0.46, "#A996F0", 0.55], [0.62, "#2A1A5C", 0.42], [0.84, "#1A0E40", 0.5], [0.93, mix(col, "#FFFFFF", 0.3), 0.55], [1, mix(col, "#1A0A3C", 0.3), 0.9]]) g.addColorStop(p, css(q, a)); c.fillStyle = g; c.fillRect(x - HALF, y0, HALF * 2, y1 - y0);
  const v = c.createLinearGradient(0, e, 0, far); v.addColorStop(0, "rgba(5,4,24,0)"); v.addColorStop(1, "rgba(5,4,24,.5)"); c.fillStyle = v; c.fillRect(x - HALF, y0, HALF * 2, y1 - y0);
  c.save(); c.globalCompositeOperation = "lighter"; const q = c.createLinearGradient(0, e, 0, lerp(e, far, 0.45)); q.addColorStop(0, css(col, 0.3)); q.addColorStop(1, css(col, 0)); c.fillStyle = q; c.fillRect(x - HALF, y0, HALF * 2, y1 - y0); c.restore(); c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(x - HALF * 0.34, y0, 2.6, y1 - y0); c.fillStyle = "rgba(255,255,255,.26)"; c.fillRect(x + HALF - 7, y0, 2.4, y1 - y0);
  neon(c, (p) => { p.moveTo(x - HALF, y0); p.lineTo(x - HALF, y1); p.moveTo(x + HALF, y0); p.lineTo(x + HALF, y1); }, col, 2.2); clampEnd(c, x, e, open, 1, col);
}
export const scenes = {
  mid(c, W, H) {
    const s = H / 792, gap = 152 * s, a = W * 0.47, b = W * 0.83, t = 0.37 * H; space(c, W, H);
    gateA(c, a, -6, t, 1, MG, 1.1, 1, goldEnd); gateA(c, a, t + gap, H + 6, 1, MG, 1.1, 0, goldEnd); tube(c, b, -6, t, MG, 1); tube(c, b, t + gap, H + 6, MG, 0);
    ship(c, W * 0.2, t + gap * 0.62, { tilt: -0.2 }); race(c, W, 0.46); boost(c, W, H, 0.72, true); bloom(c, 9, 0.5);
  },
};
