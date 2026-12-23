// Captain Joulz and the bank's guards from straight above, drawn in the same flat way as captain2d.js. Each stands at 0, 0 looking up the screen; the shoulders are about 56 across.
import { cel, poly, curve, SUIT, ARMOUR, GLOVE, GOLD, CYAN, INK } from "./captain2d.js";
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
/** step: 1 or -1, which boot is ahead. loot: 0 to 3. spent: down on his knees, hands on the floor. */
export function topCaptain(g, x, y, rot, k, { step = 1, loot = 0, spent = false, b = 1 } = {}) {
  turned(g, x, y, rot, k, (L) => {
    const o = (i = 1.8, ds = 3, dl = 1.4) => ({ L, ink: i * b, ds, dl }), hy = spent ? -17 : -8;
    if (!spent) { boot(g, -9 * step, -22, L, b); boot(g, 9 * step, 30, L, b); tube(g, [-9 * step, -2], [-9 * step, -14], 9, 7.4, SUIT, o()); cel(g, poly([[-9 * step - 7, -8], [-9 * step - 5.5, -16], [-9 * step, -20], [-9 * step + 5.5, -16], [-9 * step + 7, -8]]), ARMOUR, o(1.6, 2.4)); }
    else for (const s of [-1, 1]) { tube(g, [s * 11, 4], [s * 13, -14], 9, 8, SUIT, o()); }
    // the cape, fanned out behind him
    const hem = spent ? 34 : 45, wide = spent ? 32 : 27, sway = spent ? 0 : 3 * step, n = 5, P = [[-14, -1], [-wide * 0.82, hem * 0.42]]; for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; P.push([u * wide + sway, hem - Math.abs(u) * 7]); if (i < n) P.push([(u + 1 / n) * wide + sway, hem - 7 - Math.abs(u + 1 / n) * 7]); } P.push([wide * 0.82, hem * 0.42], [14, -1]);
    const cape = poly(P); g.lineWidth = 3.8 * b; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(cape); g.fillStyle = "#FFB225"; g.fill(cape); g.save(); g.clip(cape);
    for (let i = 0; i < n; i++) { const u = -1 + (2 * i) / n; g.fillStyle = "#DB8412"; g.fill(poly([[u * 13 + 3.4, -2], [u * wide + sway + wide * 0.22, hem + 2], [u * wide + sway + wide * 0.40, hem + 2], [u * 13 + 5.4, -2]])); g.fillStyle = "#FFD468"; g.fill(poly([[u * 13 + 0.6, -2], [u * wide + sway + wide * 0.05, hem + 2], [u * wide + sway + wide * 0.10, hem + 2], [u * 13 + 1.4, -2]])); } g.restore();
    if (loot < 2) bolt(g, sway * 0.5, spent ? 19 : 25, spent ? 70 : 86, "#0B0C11");
    // arms: one hand on the sack over his shoulder, the other out ahead
    if (spent) for (const s of [-1, 1]) { tube(g, [s * 20, -4], [s * 22, -20], 7.4, 6, SUIT, o()); tube(g, [s * 22, -18], [s * 15, -33], 6.6, 5.4, ARMOUR, o()); cel(g, curve([[s * 15 - 5, -33], [s * 15 - 4, -41], [s * 15 + 4, -41], [s * 15 + 5, -33]]), GLOVE, o(1.6, 2)); }
    else { tube(g, [-20, -2], [-25, -16], 7.2, 6, SUIT, o()); tube(g, [-25, -15], [-17, -29], 6.8, 5.2, ARMOUR, o()); cel(g, curve([[-21.5, -30], [-19, -37], [-12, -36], [-12, -29]]), GLOVE, o(1.6, 2)); line(g, [[-21.4, -27], [-13.6, -24.4]], 1.7, GOLD.base);
      if (loot) { tube(g, [20, -2], [25, 9], 7.2, 6, SUIT, o()); tube(g, [25, 8], [16, 13], 6.4, 5, ARMOUR, o()); } else { tube(g, [20, -2], [27, 9], 7.2, 6, SUIT, o()); tube(g, [27, 8], [25, 22], 6.6, 5.2, ARMOUR, o()); cel(g, curve([[20.6, 23], [21, 31], [28, 31], [29.4, 23]]), GLOVE, o(1.6, 2)); line(g, [[20.4, 20], [29.4, 20.4]], 1.7, GOLD.base); } }
    line(g, [[-13, 0.5], [0, 3], [13, 0.5]], 5.4 * b, INK); line(g, [[-13, 0.5], [0, 3], [13, 0.5]], 2.8, GOLD.light); // the collar of the cape
    for (const s of [-1, 1]) { const m = (p) => (s > 0 ? p : M(p)); cel(g, curve(m([[13, -9, 1], [20, -11.6], [27.6, -8], [31, 0], [27, 8.4], [19, 10.4], [13, 7.6, 1], [15.6, -1]])), ARMOUR, o(1.9, 4, 1.8)); g.fillStyle = "#59646F"; g.fill(poly(m([[19.6, -9.4], [26.4, -6.8], [29, -0.6], [21, -1]]))); line(g, m([[17.6, -0.4], [29, 0.4]]), 1, ARMOUR.light); line(g, m([[13.6, -8.4], [16, -1], [13.6, 7]]), 1.8, GOLD.base); }
    if (loot) { const r = [0, 10.5, 14.5, 19][loot], q = [[0, 0], [9, 19], [6, 22], [4, 25]][loot]; sack(g, q[0], q[1], r, L, loot > 1, b); line(g, [[15, 11], [q[0] + r * 0.3, q[1] - r * 0.3]], 2.2, "#E2B05C"); cel(g, curve([[11, 7], [18, 7.4], [18.4, 14], [11.6, 14.6]]), GLOVE, o(1.5, 2)); }
    // the helmet: a smooth dome, the level band over the brow, the glass a thin lit edge ahead of it, the bolt let into the forehead
    g.save(); g.translate(0, hy); const two = (p) => [...p, ...M(p).filter(([x]) => x).reverse()], glass = curve(two([[0, -19.6], [-6.8, -18], [-12, -13], [-12.6, -6, 1], [-9, -7, 1], [0, -12, 1]]));
    g.lineWidth = 3.4 * b; g.strokeStyle = INK; g.stroke(glass); g.save(); g.shadowColor = CYAN; g.shadowBlur = 16; g.fillStyle = CYAN; g.fill(glass); g.fill(glass); g.restore(); g.fillStyle = "#9CF6FF"; g.fill(curve(two([[0, -18.8], [-6.2, -17.2], [-10.6, -13], [-6, -15.8, 1], [0, -17.2, 1]])));
    for (const s of [-1, 1]) cel(g, poly((s > 0 ? (p) => p : M)([[11, -5], [14.6, -4.6], [15.2, 4], [13.6, 6.6], [11, 6.8]])), ARMOUR, o(1.6, 2, 1.4));
    cel(g, curve(two([[0, -14.6], [-7, -13], [-11.8, -7.6], [-13, 0], [-11.8, 8], [-7, 13.6], [0, 15.2]])), { base: "#232831", shade: "#11141A", light: "#A9B5C4" }, o(1.9, 4.6, 1.8)); g.fillStyle = "#59646F"; g.fill(curve([[-8.4, -2], [-6, -6.4], [0, -7], [3, -4.6], [0, 0.6], [-5.6, 3.4]]));
    for (const s of [-1, 1]) line(g, [[s * 5.2, -9.4], [s * 6, 0], [s * 5, 11.6]], 0.9, INK);
    cel(g, curve(two([[0, -16], [-7.4, -14.2], [-12.2, -9.2], [-13.4, -4.4, 1], [-11.8, -4.6, 1], [-9.6, -8.4], [-5.8, -11.6], [0, -13]])), { base: "#39424F", shade: "#1D232B", light: "#A9B5C4" }, o(1.5, 1.4, 1.5)); bolt(g, 0, -7.4, 26, CYAN, 4); g.restore();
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
