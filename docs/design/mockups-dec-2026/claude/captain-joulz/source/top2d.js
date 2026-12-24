// Captain Joulz and the bank's guards from straight above, drawn in the same flat way as captain2d.js. Each stands at 0, 0 looking up the screen; the shoulders are about 56 across.
import { cel, poly, curve, drawCaptain, ARMOUR, GLOVE, GOLD, INK } from "./captain2d.js";
const TAU = Math.PI * 2, BOLT = [[0.036, 0.150], [-0.084, -0.018], [-0.016, -0.018], [-0.052, -0.158], [0.086, 0.036], [0.018, 0.036], [0.082, 0.150]], M = (p) => p.map(([x, y, c]) => [-x, y, c]);
const line = (g, p, w, c) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const tube = (g, a, b, r0, r1, c, o) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], P = (q, r) => [q[0] + n[0] * r, q[1] + n[1] * r]; const e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; cel(g, curve([P(a, r0), P(b, r1), [b[0] + e[0] * r1, b[1] + e[1] * r1], P(b, -r1), P(a, -r0), [a[0] - e[0] * r0, a[1] - e[1] * r0]]), c, o); };
const bolt = (g, x, y, k, col, blur) => { g.save(); if (blur) { g.shadowColor = col; g.shadowBlur = blur * 2; } g.fillStyle = col; g.fill(poly(BOLT.map(([u, v]) => [x + u * k, y - v * k]))); g.restore(); };
const turned = (g, x, y, rot, k, fn) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); const a = Math.atan2(-0.83, -0.55) - rot; fn([Math.cos(a), Math.sin(a)]); g.restore(); };
const SHOE = { base: "#1D212B", shade: "#0F1218", light: "#3A4354" }; // the guards'
const boot = (g, x, y, L, b, c = GLOVE, lace = ARMOUR.light) => { cel(g, curve([[x - 5, y + 8], [x - 5.4, y - 2], [x - 3.6, y - 10], [x + 3.6, y - 10], [x + 5.4, y - 2], [x + 5, y + 8]]), c, { L, ink: 1.7 * b, ds: 2.4, dl: 1.2 }); line(g, [[x - 3, y - 5], [x + 3, y - 5]], 0.9, lace); };

/** A sack of gold: r its size; full ones show the bars at the mouth. */
export function sack(g, x, y, r, L = [-0.55, -0.83], bars = 0, b = 1) {
  const C = { base: "#C08A4C", shade: "#8A5A2A", light: "#E9BE80" };
  cel(g, curve([[x - r * 0.98, y + r * 0.1], [x - r * 0.72, y - r * 0.68], [x, y - r * 0.92], [x + r * 0.74, y - r * 0.66], [x + r, y + r * 0.14], [x + r * 0.66, y + r * 0.82], [x, y + r], [x - r * 0.68, y + r * 0.8]]), C, { L, ink: 1.8 * b, ds: r * 0.34, dl: r * 0.14 });
  for (const a of [0.3, 1.2, 2.1, 3.0, 4.2, 5.2]) line(g, [[x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42], [x + Math.cos(a + 0.12) * r * 0.8, y + Math.sin(a + 0.12) * r * 0.8]], 1.1, "#7A4C20");
  const h = curve([[x - r * 0.42, y], [x, y - r * 0.4], [x + r * 0.42, y], [x, y + r * 0.4]]); g.lineWidth = 2.6 * b; g.strokeStyle = "#5C3614"; g.stroke(h); g.fillStyle = "#3A2210"; g.fill(h);
  if (bars) for (const [a, b2, t] of [[-0.26, 0.12, -0.5], [0.24, 0.10, 0.45], [0, -0.16, 0.1]]) { g.save(); g.translate(x + a * r, y + b2 * r); g.rotate(t); const w = r * 0.52, h2 = r * 0.27; g.fillStyle = INK; g.fillRect(-w / 2 - 1, -h2 / 2 - 1, w + 2, h2 + 2); g.fillStyle = "#F0A91E"; g.fillRect(-w / 2, -h2 / 2, w, h2); g.fillStyle = "#FFE68C"; g.fillRect(-w / 2, -h2 / 2, w, h2 * 0.42); g.restore(); }
  else line(g, [[x - r * 0.4, y - r * 0.05], [x + r * 0.4, y + r * 0.05]], 2, "#E2B05C");
}
/** Him from straight above: his layers from drawn2d.py ("above-…"), turned to face the way he goes, his shoulders 40 across, so he fits the gaps he runs through. The sack is drawn here, so its gold can show. */
export function topCaptain(g, x, y, rot, k, layers, { loot = 0, b = 1 } = {}) {
  const at = layers.find((l) => l.chs).chs, s = layers.find((l) => l.sack)?.sack, q = 0.33;
  turned(g, x, y, rot, k, (L) => {
    g.save(); g.scale(q, q); g.translate(-at[0], -at[1]); drawCaptain(g, layers); g.restore();
    if (s && loot) { const r = [0, 9, 12.5, 16.5][loot], p = [(s[0] - at[0]) * q, (s[1] - at[1]) * q]; sack(g, p[0], p[1], r, L, loot > 1, b); }
  });
}
const BLUE = { base: "#3C66C8", shade: "#26448F", light: "#84ACFF" }, NAVY = { base: "#20336F", shade: "#142248", light: "#4C6AC0" }, SKIN = { base: "#E3A878", shade: "#B67A4E", light: "#FFD2A8" };
/** A guard. torch: held out ahead. Returns where its lens is. */
export function topGuard(g, x, y, rot, k, { step = 1, torch = true, b = 1 } = {}) {
  turned(g, x, y, rot, k, (L) => {
    const o = (i = 1.8, ds = 3, dl = 1.4) => ({ L, ink: i * b, ds, dl });
    if (step) { boot(g, -8 * step, -19, L, b, SHOE, "#7787A2"); boot(g, 8 * step, 21, L, b, SHOE, "#7787A2"); tube(g, [-8 * step, -2], [-8 * step, -12], 8, 7, NAVY, o()); tube(g, [8 * step, 2], [8 * step, 14], 8, 6.8, NAVY, o()); } else { boot(g, -8, -10, L, b, SHOE, "#7787A2"); boot(g, 8, -10, L, b, SHOE, "#7787A2"); }
    tube(g, [-19, 0], [-24, 11 * (step || 0.6)], 6.8, 5.6, BLUE, o()); tube(g, [-24, 10 * (step || 0.6)], [-21, 19 * (step || 0.4)], 5.8, 4.6, BLUE, o()); cel(g, curve([[-25, 18 * (step || 0.4)], [-24, 25 * (step || 0.5)], [-18, 25 * (step || 0.5)], [-17, 18 * (step || 0.4)]]), SKIN, o(1.5, 1.6));
    if (torch) { cel(g, poly([[6.6, -34], [13.4, -34], [12.8, -22], [7.2, -22]]), { base: "#8FA0C4", shade: "#5A6A90", light: "#E4ECFF" }, o(1.6, 2, 1.2)); cel(g, poly([[4.6, -42], [15.4, -42], [13.6, -33], [6.4, -33]]), { base: "#B9C6E4", shade: "#7484AC", light: "#FFFFFF" }, o(1.6, 2, 1.2)); g.fillStyle = "#FFF6CC"; g.fillRect(5.6, -43, 8.8, 2.6); }
    tube(g, [19, -1], [21, -14], 6.8, 5.8, BLUE, o()); tube(g, [21, -13], [12, -24], 5.8, 4.6, BLUE, o()); cel(g, curve([[6.6, -29], [8, -21.4], [14.6, -21.6], [14.4, -29.6]]), SKIN, o(1.5, 1.6));
    cel(g, curve([[-22, -4], [-13, -9.4], [0, -10.4], [13, -9.4], [22, -4], [23, 4], [13, 10], [0, 11], [-13, 10], [-23, 4]]), BLUE, o(2, 4.4, 1.8)); for (const s of [-1, 1]) { cel(g, poly([[s * 13, -6], [s * 21, -3.4], [s * 21, 2.4], [s * 13, 4]]), NAVY, o(1.1, 1.4, 1)); line(g, [[s * 15.4, -4], [s * 15.4, 2.4]], 1.3, GOLD.base); }
    cel(g, poly([[-16, 5], [-8, 6], [-8, 12], [-16, 11]]), { base: "#262C3C", shade: "#141824", light: "#6B7898" }, o(1.3, 1.4, 1)); line(g, [[-15, 5], [-18, -2]], 1.6, INK); // his radio
    cel(g, curve([[-10, -8], [-7, -15.6], [0, -18.4], [7, -15.6], [10, -8], [0, -5]]), { base: "#152144", shade: "#0B1228", light: "#5B7CD0" }, o(1.7, 2, 1.6)); // the peak shows which way he looks
    const c = new Path2D(); c.ellipse(0, 0, 12, 12.4, 0, 0, TAU); cel(g, c, { base: "#2A4699", shade: "#182A62", light: "#7FA2F4" }, o(2, 5, 2)); const t = new Path2D(); t.ellipse(0, 1.4, 7.6, 7.8, 0, 0, TAU); cel(g, t, { base: "#3557B4", shade: "#26428E", light: "#8DB0FF" }, { L, ink: 0, ds: 2.4, dl: 1.4 }); g.beginPath(); g.arc(0, 0, 10, -Math.PI * 0.72, -Math.PI * 0.28); g.lineWidth = 2.4; g.strokeStyle = "#F2C04A"; g.stroke(); cel(g, poly([[0, -12.6], [-2.8, -10.4], [-2, -7.2], [0, -6], [2, -7.2], [2.8, -10.4]]), GOLD, o(1, 1, 0.8));
  });
  const c = Math.cos(rot), s = Math.sin(rot), lx = 10 * k, ly = -43 * k; return [x + lx * c - ly * s, y + lx * s + ly * c];
}
/** The same shape, flat black, laid on the floor. */
export const cast = (g, fn, dx, dy, a) => { const c = document.createElement("canvas"); c.width = g.canvas.width; c.height = g.canvas.height; const q = c.getContext("2d"); q.setTransform(g.getTransform()); fn(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#030614"; q.fillRect(0, 0, c.width, c.height); const t = g.getTransform(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(c, dx * t.a, dy * t.a); g.restore(); };
/** Him with a thin cyan edge all round, so he is never lost on a dark floor. */
export function edged(g, put, [x, y], w = 1.3) {
  const k = 4, R = 90, make = () => { const c = document.createElement("canvas"); c.width = c.height = R * 2 * k; const q = c.getContext("2d"); return q; };
  const a = make(); a.scale(k, k); a.translate(R - x, R - y); put(a);
  const b = make(); b.shadowColor = "transparent"; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; b.drawImage(solidOf(a), Math.cos(t) * w * k, Math.sin(t) * w * k); }
  b.globalCompositeOperation = "source-in"; b.fillStyle = "#35E6FF"; b.fillRect(0, 0, R * 2 * k, R * 2 * k);
  g.save(); g.shadowColor = "rgba(53,230,255,0.75)"; g.shadowBlur = 7; g.drawImage(b.canvas, x - R, y - R, R * 2, R * 2); g.restore();
  g.drawImage(a.canvas, x - R, y - R, R * 2, R * 2);
}
/** Only what is solid: the glow round his visor would swell the edge. */
const cuts = new WeakMap();
function solidOf(a) {
  if (cuts.has(a)) return cuts.get(a);
  const { width: w, height: h } = a.canvas, d = a.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 215 ? 255 : 0;
  const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(d, 0, 0); cuts.set(a, c); return c;
}
