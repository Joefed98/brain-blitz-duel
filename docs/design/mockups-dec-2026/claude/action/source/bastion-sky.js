/* Iron Wall's sky, painted: a graded evening with lit cloud banks and the low sun. */
import { W, H, canvas, field, noise2, smooth, lerp, glow } from "./kit.js";
export function sky(g, { mode = "dusk", sun = { x: 306, y: 74 }, hz: o_hz = 200 } = {}) {
  const { fbm } = noise2(mode === "dusk" ? 21 : 33), hz = o_hz;
  const P = mode === "dusk" ? { top: [38, 58, 98], mid: [98, 124, 166], low: [206, 196, 190], lit: [255, 226, 196], shade: [70, 86, 122], s: [255, 232, 196], k: 0.55 } : { top: [66, 74, 122], mid: [196, 128, 118], low: [255, 196, 128], lit: [255, 206, 146], shade: [118, 78, 104], s: [255, 226, 160], k: 0.85 };
  field(g, (x, y) => {
    if (y > 320) return [0, 0, 0]; const t = Math.min(1, y / hz), a = smooth(0, 0.62, t), b = smooth(0.45, 1, t); let c = [0, 1, 2].map((i) => lerp(lerp(P.top[i], P.mid[i], a), P.low[i], b));
    const d = Math.hypot(x - sun.x, (y - sun.y) * 1.15), hl = Math.exp(-d / 90) * P.k; c = c.map((v, i) => v + (P.s[i] - v) * hl);
    const sx = x / (150 - 60 * t), sy = y / (30 - 12 * t), w = fbm(sx * 0.8, sy * 0.8 + 9, 4), n = fbm(sx + w * 0.9, sy + w * 0.7, 6), e = fbm(sx + w * 0.9 + (sun.x > x ? 0.10 : -0.10), sy + w * 0.7 - (sun.y > y ? -0.22 : 0.22), 6);
    const cov = smooth(0.49, 0.70, n) * smooth(0, 0.18, t) * (0.92 - 0.35 * b), lit = smooth(-0.05, 0.09, n - e) * (0.45 + 0.8 * Math.exp(-d / 170)); const q = [0, 1, 2].map((i) => lerp(P.shade[i], P.lit[i], Math.min(1, lit + 0.12 + 0.25 * b)));
    return c.map((v, i) => lerp(v, q[i], cov * 0.85));
  }, 1);
  g.fillStyle = mode === "dusk" ? "#fff3dc" : "#fff0c4"; g.save(); g.filter = "blur(1px)"; g.beginPath(); g.arc(sun.x, sun.y, 15, 0, 7); g.fill(); g.restore(); glow(g, sun.x, sun.y, 120, mode === "dusk" ? "#ffd9a6" : "#ffb45c", 0.55, 2); glow(g, sun.x, sun.y, 40, "#fff0d0", 0.7, 2);
}
/** The small gunner's sight. */
export function sight(g, x, y, r = 17) {
  for (const [c, w] of [["rgba(10,14,24,0.55)", 4.2], ["#ffffff", 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r - 8, y); g.lineTo(x - r + 5, y); g.moveTo(x + r - 5, y); g.lineTo(x + r + 8, y); g.moveTo(x, y - r - 8); g.lineTo(x, y - r + 5); g.moveTo(x, y + r - 5); g.lineTo(x, y + r + 8); g.stroke(); }
  g.fillStyle = "#ff9a2e"; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill();
}
