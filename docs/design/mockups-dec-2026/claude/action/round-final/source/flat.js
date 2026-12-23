// What the three flat 2D pictures share: clean shapes in a few tones each, with the light laid over them in soft layers. No relief, no texture.
import { TAU, clamp, mix, ease, rng, rgba, hash, glow, lin, rad, path, spline, at, soft, sheet } from "/source/kit.js";
export const shape = (g, pts, fill, stroke, w = 1) => { path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = "round"; g.stroke(); } };
export const rr = (g, x, y, w, h, r, fill, stroke, lw = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export const disc = (g, x, y, r, fill, stroke, lw = 1, sy = 1) => { g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export const clip = (g, fn, draw) => { g.save(); fn(); g.clip(); draw(); g.restore(); };
/** #rrggbb between two colours. */
export const tint = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(t))).toString(16).padStart(2, "0")).join("");
/** A leaf in two flat halves, the lit one above. */
export const leaf = (g, x, y, a, L, w, [dark, mid, light], vein = true) => {
  g.save(); g.translate(x, y); g.rotate(a); const up = Math.cos(a) >= 0 ? -1 : 1;
  const half = (s, c) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.24, s * w, L * 0.68, s * w * 0.9, L, 0); g.closePath(); g.fillStyle = c; g.fill(); };
  half(-up, dark); half(up, mid);
  if (vein) { g.strokeStyle = light; g.lineWidth = Math.max(0.6, L * 0.028); g.lineCap = "round"; g.beginPath(); g.moveTo(L * 0.06, 0); g.lineTo(L * 0.86, 0); g.stroke(); }
  g.restore();
};
/** A four-pointed star. */
export const spark = (g, x, y, r, a) => { g.save(); g.globalAlpha = a; g.fillStyle = "#EAF1FF"; g.beginPath(); for (let i = 0; i < 8; i++) { const q = (i * TAU) / 8, k = i % 2 ? r * 0.16 : r; g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } g.closePath(); g.fill(); g.restore(); glow(g, x, y, r * 2.4, "#BFD2FF", 0.5 * a); };
/** A crisp ribbon of the same width all along, for trails and reeds. */
export const ribbon = (g, pts, w0, w1, col) => { const n = 60, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = at(pts, t), a = at(pts, t - 0.012), b = at(pts, t + 0.012), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = mix(w0, w1, t) / 2; L.push([p[0] - ((b[1] - a[1]) / d) * w, p[1] + ((b[0] - a[0]) / d) * w]); R.unshift([p[0] + ((b[1] - a[1]) / d) * w, p[1] - ((b[0] - a[0]) / d) * w]); } path(g, [...L, ...R]); g.fillStyle = col; g.fill(); };
