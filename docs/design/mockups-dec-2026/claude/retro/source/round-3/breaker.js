// Breaker, round 3: Codex's rounds 3 and 4 bricks redrawn pixel for pixel, a paddle set higher, and small perks; the rest of the round 2 screen stays.
import { TAU, clamp, css, cv, glow, mix, neon, piece } from "../kit.js";
import { chunk } from "../breaker.js";
import { K, scenes as R2 } from "../round-2/breaker.js";
import { pixStars, pixel } from "./px.js";
const GD = "#FFD23A", CR = [[[21, 0], [20, 1], [19, 2], [18, 3], [17, 4], [16, 5], [15, 6], [16, 7], [17, 7], [18, 8], [19, 8], [20, 9], [21, 9]], [[22, 0], [21, 1], [20, 2], [19, 3], [18, 4], [17, 5], [16, 6], [17, 7], [18, 8], [19, 9], [18, 10], [17, 11], [16, 12], [15, 13], [14, 14], [15, 15], [16, 16], [17, 17], [18, 18], [21, 8], [22, 8], [23, 7], [24, 6], [25, 6], [26, 7], [27, 8], [28, 9], [29, 10], [30, 11]]], art = {};
/** One brick, 1 px to the art pixel. 1 glass, 2 steel with a window, 3 chrome round a dark slot, 4 gold with a window. */
function made(w, h, col, m, crack) {
  const key = `${w}${h}${col}${m}${crack}`; if (art[key]) return art[key]; const t = cv(w, h), x = t.getContext("2d"), P = (i, j, q, a = 1) => { x.fillStyle = css(q, a); x.fillRect(i, j, 1, 1); }, W0 = "#FFFFFF", DK = "#160A2A";
  const body = (v) => (v < 0.45 ? mix(col, W0, 0.32 * (1 - v / 0.45)) : mix(col, DK, 0.42 * ((v - 0.45) / 0.55))), sheen = (i, j) => i < w * 0.66 - (j > 5 ? (j - 5) * 3.4 + 4 : j * 0.9) - (j > 3 ? 4 : 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const L = i === 0, R = i === w - 1, T = j === 0, B = j === h - 1; if ((L || R) && (T || B)) continue; let q = body(j / (h - 1));
    if (m === 1) { if (T) q = mix(col, W0, 0.34); else if (B) q = mix(col, DK, 0.22); else if (L || R) q = mix(col, DK, L ? 0.08 : 0.3); else if (j === 1 && i > 1 && i < w - 2) q = mix(col, W0, 0.86); else if (j === 2 && i > 4 && i < 11) q = mix(col, W0, 0.92); else { if (sheen(i, j)) q = mix(q, W0, 0.17); if (i === 1 || i === 2) q = mix(q, W0, 0.24 - (i - 1) * 0.06); if (i > w - 4) q = mix(q, DK, 0.16); } }
    else if (m === 3) {
      const e = Math.min(i, w - 1 - i); if (T || B || e === 0) q = T ? mix(col, W0, 0.35) : B ? mix(col, W0, 0.1) : col;
      else if (j < 4) q = ["#F4F7FF", "#DCE2EE", "#C2CADC"][j - 1]; else if (j > h - 4) q = j === h - 2 ? "#D9DDEA" : j === h - 3 ? "#A6ADC4" : "#0C0820";
      else if (e < 3) { const v = Math.abs(j - h * 0.46) / (h * 0.36); q = mix("#CFE0F4", "#2A2C4C", clamp(v) ** 1.2); } else if (e === 3) q = "#140C2C";
      else { const v = (j - 4) / (h - 8); q = v < 0.3 ? mix(col, "#1C1640", 0.12 + v) : v < 0.62 ? mix("#1C1640", col, 0.05) : mix(col, "#1C1640", 0.42 - (v - 0.62) * 0.9); if (sheen(i, j)) q = mix(q, W0, 0.2); }
    } else {
      const G = m === 4, F = G ? ["#FFC42A", "#FFFFFF", "#F2A51A", "#A85408", "#FFD66A", "#8A4606"] : ["#B9C6FF", "#F8FBFF", "#A4B0DE", "#525C84", "#E3E9FF", "#5A6590"], in_ = i > 3 && i < w - 4 && j > 3 && j < h - 4;
      if (T) q = mix(F[0], W0, 0.25); else if (B) q = F[4]; else if (in_) { const b = i === 4 || i === w - 5 || j === 4, v = (j - 4) / (h - 8); q = b ? F[5] : v > 0.78 ? W0 : mix(G ? "#FFB81E" : "#9CB6FF", G ? "#FFE27A" : "#D6E2FF", v); if (!b) for (const s of [0.36, 0.45, 0.75]) if (Math.abs(i - (w * s - (j - 4) * 0.55)) < 0.9) q = W0; }
      else if (j < 4) q = j === 1 ? W0 : mix(F[1], F[0], (j - 1) * 0.28); else if (j > h - 5) q = j === h - 2 ? mix(F[3], "#120820", 0.3) : F[3]; else q = i < w / 2 ? F[0] : F[2];
    }
    P(i, j, q);
  }
  if (crack) { const C = CR[Math.min(crack, 2) - 1], k = w / 40; for (const [i, j] of C) if (j < h) P(Math.round(i * k) + 1, j + (j < h - 1 ? 1 : 0), "#F0EAFF", 0.85); for (const [i, j] of C) if (j < h) { P(Math.round(i * k), j, "#05030F"); P(Math.round(i * k) - 1, j, "#05030F", 0.75); } }
  return (art[key] = t);
}
function brick(c, x, y, w, h, col, m, crack, fade = 1) {
  const X = Math.round(x), Y = Math.round(y), w1 = Math.round(x + w) - X, h1 = Math.round(h);
  if (fade < 0.1) { if (crack === "halo") return; const e = css(mix(m === 4 ? GD : m === 2 ? "#A9C4FF" : col, "#6A6690", 0.4), 0.75); c.fillStyle = "rgba(20,14,42,.82)"; c.fillRect(X, Y, w1, h1); c.fillStyle = e; c.fillRect(X + 1, Y, w1 - 2, 1); c.fillRect(X + 1, Y + h1 - 1, w1 - 2, 1); c.fillRect(X, Y + 1, 1, h1 - 2); c.fillRect(X + w1 - 1, Y + 1, 1, h1 - 2); return; }
  const halo = m === 2 ? "#A9C4FF" : m === 4 ? "#FFB51E" : col; if (crack === "halo") return glow(c, X + w1 / 2, Y + h1 / 2, w1 * 1.02, halo, m === 4 ? 0.8 : 0.6, 0.72);
  c.save(); c.globalAlpha = fade; c.imageSmoothingEnabled = false; c.drawImage(made(w1, h1, col, m, crack), X, Y); c.imageSmoothingEnabled = true; c.restore();
}
/** A falling perk: a capsule 26 px wide. */
function perk(c, x, y) {
  glow(c, x, y, 46, GD, 0.85); pixel(c, "perk", x, y, 27, 18, 1.5, (k) => { k.fillStyle = "#7A3E02"; k.beginPath(); k.roundRect(0, 0, 27, 18, 5); k.fill(); k.fillStyle = "#FFD23A"; k.beginPath(); k.roundRect(1.5, 1.5, 24, 15, 4); k.fill(); k.fillStyle = "#FFF8D0"; k.fillRect(4.5, 1.5, 18, 1.5); k.fillStyle = "#1A1034"; k.beginPath(); k.roundRect(3, 3, 21, 12, 2.4); k.fill(); for (const [a, b] of [[13.5, 6], [8.25, 12], [18.75, 12]]) { k.fillStyle = "#FFC21E"; k.fillRect(a - 2.25, b - 2.25, 4.5, 4.5); k.fillStyle = "#FFFBE0"; k.fillRect(a - 2.25, b - 2.25, 1.5, 1.5); } });
}
const disc = (c, x, y, r, col, q, ring) => pixel(c, `disc${r}${col}`, x, y, r * 2 + q, r * 2 + q, q, (k) => { const o = r + q / 2; k.translate(o, o); k.fillStyle = ring; k.beginPath(); k.arc(0, 0, r + 0.4, 0, TAU); k.fill(); k.fillStyle = col; k.beginPath(); k.arc(0, 0, r - q, 0, TAU); k.fill(); k.fillStyle = css(mix(col, "#05103A", 0.3)); k.fillRect(-r, r * 0.35, r * 2, q); k.fillStyle = "#FFFFFF"; k.fillRect(-r * 0.62, -r * 0.62, r * 0.7, r * 0.7); });
const flat = K.ball, bead = (c, x, y, dx, dy, col, w = 6) => { flat(c, x, y, dx, dy, col, w); disc(c, x, y, 7.5, col, 1.5, "#FFFFFF"); };
Object.assign(K, {
  brick, power: perk, ball: bead, low: 78, orb: (c, x, y, col, r = 5) => disc(c, x, y, r + 1, col, 1.5, "#0A0626"), stars: (c, W, H) => pixStars(c, W, H, 130, 12, { tones: ["#FFFFFF", "#FFE08A", "#7FF3FF", "#D9A0FF"], big: 0.06 }),
  shard: (c, W, H, L) => L.forEach(([x, y, r, k, z], i) => { glow(c, x, y, 60, "#FFB01E", 0.5); pixel(c, `sh${k}${z}${r}`, x, y, 135, 135, 3, (q) => piece(q, 67, 67, r, chunk[k].map(([p, o]) => [p * z, o * z]), "#FFC02E", { depth: 11, lit: "#FFFBE0", dark: "#6A3A04" })); }),
});
export const scenes = R2;
