// Meteor, round 2: round 1's sky, wormholes and shields; Codex's stars, rocks and incoming warnings; two new comets on one screen.
import { TAU, bloom, clamp, css, cv, glow, hash, lerp, mix, neon, ramp, rng } from "../kit.js";
import { CX, CZ, GN, P, PK, shields, sky, walk, worm } from "../snake.js";
const RED = "#FF2430";
const line = (c, pts, close = true) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };

/** Codex's stars: one clean colour, a white edge; the gold one larger with a second star set in it. */
function star(c, x, y, r, gold = false) {
  const at = (R, k = 0.5) => Array.from({ length: 10 }, (_, i) => { const q = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? R * k : R; return [x + Math.cos(q) * d, y + Math.sin(q) * d]; });
  glow(c, x, y, r * 3.4, gold ? "#FFB000" : "#00E5FF", gold ? 1 : 0.85); c.save(); c.lineJoin = "round"; line(c, at(r)); const g = c.createLinearGradient(0, y - r, 0, y + r * 0.85); (gold ? [[0, "#FFF3B0"], [0.45, "#FFC93A"], [1, "#FF7A0A"]] : [[0, "#5CFFFF"], [0.5, "#00F0FF"], [1, "#00B8E8"]]).forEach((q) => g.addColorStop(...q)); c.fillStyle = g; c.fill(); c.strokeStyle = "#F4FFFF"; c.lineWidth = gold ? 2.4 : 1.9; c.stroke();
  if (gold) { line(c, at(r * 0.52)); c.fillStyle = "#FFDC5A"; c.fill(); c.strokeStyle = "#FFF6C8"; c.lineWidth = 1.8; c.stroke(); } c.restore();
}
/** Codex's rock: two boulders grown together, pale on top, near-black below, cracked, with a warm lit edge. */
function rock(c, x, y, r, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(r, r); c.lineJoin = "round"; glow(c, 0, 0, 1.9, "#FF6A3A", 0.42);
  const O = [[-0.62, -0.86], [0.1, -0.76], [0.26, -0.5], [0.8, -0.58], [0.98, 0.1], [0.5, 0.82], [-0.42, 0.8], [-0.52, 0.5], [-0.98, 0.42], [-1, -0.26]], F = (p, col) => { line(c, p); c.fillStyle = col; c.fill(); c.strokeStyle = col; c.lineWidth = 0.02; c.stroke(); };
  F(O, "#6E6876"); F([[-0.62, -0.86], [0.1, -0.76], [0.24, -0.42], [-0.3, -0.24], [-0.96, -0.24]], "#D9CFC4"); F([[-0.62, -0.86], [0.1, -0.76], [-0.02, -0.6], [-0.56, -0.66], [-0.86, -0.26], [-1, -0.26]], "#FFF0D4"); F([[-1, -0.26], [-0.6, -0.02], [-0.66, 0.22], [-0.98, 0.42]], "#8E848A"); F([[-0.6, -0.02], [-0.3, -0.24], [0.2, -0.42], [0.2, 0.02], [-0.22, 0.32], [-0.66, 0.22]], "#7D7787"); F([[0.26, -0.5], [0.8, -0.58], [0.86, -0.2], [0.42, -0.04], [0.2, -0.1]], "#B7ACB2"); F([[0.42, -0.04], [0.86, -0.2], [0.98, 0.1], [0.5, 0.82], [0.2, 0.36]], "#38323E"); F([[-0.52, 0.5], [-0.3, 0.22], [0.2, 0.2], [0.34, 0.5], [0.5, 0.82], [-0.42, 0.8]], "#4C4450"); F([[-0.42, 0.8], [-0.2, 0.52], [0.34, 0.5], [0.5, 0.82]], "#2A252F");
  c.lineCap = "round"; c.strokeStyle = "#15111C"; c.lineWidth = 0.1; for (const p of [[[-0.2, -0.16], [-0.46, -0.02], [-0.5, 0.2], [-0.8, 0.34]], [[0.76, 0], [0.52, 0.16], [0.44, 0.5]]]) { line(c, p, false); c.stroke(); }
  line(c, O); c.strokeStyle = "#FFC79A"; c.lineWidth = 0.075; c.stroke(); c.restore();
}
/** Codex's warning: a red ring closing on each landing spot, the falling rock's own fire trail coming in to it. */
function shower(c, W, H, list, dx, dy) {
  for (const [x, y, k] of list) { const [px, py] = P(W, H, x, y), L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, w = 6; c.save(); const g = c.createLinearGradient(px, py, px + dx, py + dy); g.addColorStop(0, css("#FF5A44", 1)); g.addColorStop(0.55, css("#FF4A3A", 0.62)); g.addColorStop(1, css("#FF3A2A", 0)); c.fillStyle = g; line(c, [[px + nx * w, py + ny * w], [px + dx, py + dy], [px - nx * w, py - ny * w]]); c.fill(); c.restore(); }
  for (const [x, y, k] of list) { const [px, py] = P(W, H, x, y), R = lerp(25, 14, k); glow(c, px, py, R * 2.3, RED, 0.7); c.fillStyle = css("#5A0612", 0.42); c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill(); neon(c, (p) => p.arc(px, py, R, 0, TAU), RED, 4.2, { core: "#FF9A90" }); const g = c.createRadialGradient(px - 2, py - 2.4, 0, px, py, 7); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.35, "#FFC9BE"); g.addColorStop(0.7, "#FF4A3A"); g.addColorStop(1, "#C01422"); c.fillStyle = g; c.beginPath(); c.arc(px, py, 6.4, 0, TAU); c.fill(); c.strokeStyle = "#FFF4F0"; c.lineWidth = 1.5; c.stroke(); }
}

/* ── the comets ── */
/** The path, head first, turned into closely spaced points with rounded corners: [x, y, tangent x, tangent y, distance]. */
function trace(W, H, path) {
  const p = path.map(([x, y]) => P(W, H, x, y)), raw = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2], b = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; raw.push([u * u * a[0] + 2 * u * t * p[i][0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[i][1] + t * t * b[1]]); } } raw.push(p[p.length - 1]);
  const o = []; let d = 0; for (let i = 0; i < raw.length; i++) { const a = raw[Math.max(0, i - 2)], b = raw[Math.min(raw.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) d += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); o.push([raw[i][0], raw[i][1], (b[0] - a[0]) / L, (b[1] - a[1]) / L, d]); } return o;
}
const run = (c, S, d0, w, f) => { c.lineCap = "round"; c.lineJoin = "round"; for (let i = S.length - 2; i >= 0; i--) { if (S[i][4] < d0) break; const t = (S[i][4] - d0) / (S[S.length - 1][4] - d0); c.strokeStyle = f(t); c.lineWidth = w(t); c.beginPath(); c.moveTo(S[i][0], S[i][1]); c.lineTo(S[i + 1][0], S[i + 1][1]); c.stroke(); } };
/** The newest stretch, still only light: soft, see-through, no edge. This is the part a loop is closed across. */
function fresh(c, W, H, S, d1, r, col) { const t = cv(W * 2, H * 2), x = t.getContext("2d"); x.scale(2, 2); x.lineCap = "round"; for (let i = 0; i < S.length - 1 && S[i][4] < d1; i++) { x.strokeStyle = css(ramp(col, S[i][4] / d1)); x.lineWidth = r * lerp(1.5, 0.9, S[i][4] / d1); x.beginPath(); x.moveTo(S[i][0], S[i][1]); x.lineTo(S[i + 1][0], S[i + 1][1]); x.stroke(); } c.save(); c.globalCompositeOperation = "lighter"; for (const [b, a] of [[14, 0.75], [5, 0.7]]) { c.globalAlpha = a; c.filter = `blur(${b}px)`; c.drawImage(t, 0, 0, W, H); } c.restore(); }
const tongue = (c, x, y, a, L, w, col, al) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, css(col, al)); g.addColorStop(0.55, css(col, al * 0.7)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-w * 0.3, -w * 0.5); c.quadraticCurveTo(L * 0.42, -w * 0.62, L, w * 0.25); c.quadraticCurveTo(L * 0.4, w * 0.34, -w * 0.3, w * 0.5); c.fill(); c.restore(); };

/** A: the fireball. A burning head, and behind it a wall of fire: molten red, dark crust, flames off both sides. */
function fireball(c, W, H, path) {
  const S = trace(W, H, path), r = Math.min(CX(W), CZ(H)) * 0.5, d0 = 78, D = S[S.length - 1][4], [hx, hy, tx, ty] = S[0], back = Math.atan2(ty, tx);
  fresh(c, W, H, S, d0 + 22, r, ["#FFF6C8", "#FFC93D", "#FF7A2A"]);
  c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < S.length; i += 9) if (S[i][4] > d0) glow(c, S[i][0], S[i][1], r * 4, "#FF3A14", 0.2); c.restore();
  // flames licking off both sides, swept back along the tail
  for (const [col, L0, w0, al] of [["#E8240E", 25, 12, 0.95], ["#FF6A14", 18, 9.5, 1], ["#FFC23A", 11, 6, 1]]) { let last = -99; for (let i = S.length - 1, n = 0; i >= 0; i--) { const [x, y, ux, uy, d] = S[i]; if (d < d0 || Math.abs(d - last) < 8.5) continue; last = d; n++; const t = (d - d0) / (D - d0), k = lerp(1, 0.6, t) * (0.72 + 0.55 * hash(n, L0, 4)); for (const s of [-1, 1]) { const nx = -uy * s, ny = ux * s, a = Math.atan2(ny * 0.95 + uy * 0.8, nx * 0.95 + ux * 0.8); tongue(c, x + nx * r * 0.62, y + ny * r * 0.62, a, L0 * k, w0 * k, col, al); } } }
  const w = (k) => (t) => r * k * lerp(1, 0.66, t); run(c, S, d0, w(2.1), () => "#2A0408"); run(c, S, d0, w(1.72), (t) => css(ramp(["#FF8A1E", "#F0401A", "#B8182A"], t))); run(c, S, d0, w(1.16), (t) => css(ramp(["#8E1A0E", "#5A0A14", "#36061A"], t)));
  // the crust, split by white-hot seams
  let last = -99; for (let i = S.length - 1, n = 0; i >= 0; i--) { const [x, y, ux, uy, d] = S[i]; if (d < d0 + 6 || Math.abs(d - last) < 11) continue; last = d; n++; const t = (d - d0) / (D - d0), q = r * lerp(0.8, 0.52, t), f = n % 2 ? 1 : -1; neon(c, (p) => { p.moveTo(x - uy * q * f - ux * 4, y + ux * q * f - uy * 4); p.lineTo(x + uy * q * 0.1 * f + ux * 1, y - ux * q * 0.1 * f + uy * 1); p.lineTo(x + uy * q * 0.86 * f + ux * 5.4, y - ux * q * 0.86 * f + uy * 5.4); }, css(ramp(["#FFC23A", "#FF7A1E", "#F0402A"], t)).startsWith("rgba") ? mix(t < 0.5 ? "#FFC23A" : "#FF7A1E", t < 0.5 ? "#FF7A1E" : "#F0402A", (t * 2) % 1) : "#FF7A1E", lerp(2.2, 1.6, t), { core: "#FFF3C0", bloom: 0.8 }); }
  // the head
  const R = 17; glow(c, hx, hy, 118, "#FF7A0A", 0.85); glow(c, hx, hy, 60, "#FFC93D", 0.9);
  c.save(); c.globalCompositeOperation = "source-over"; for (const [col, L, ww, sp, n] of [["#F0300E", 74, 21, 0.94, 7], ["#FF7A14", 60, 17, 0.8, 6], ["#FFC62E", 46, 13, 0.62, 5]]) for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, k = 1 - 0.34 * Math.abs(u) + 0.12 * (hash(i, L, 2) - 0.5); tongue(c, hx + Math.cos(back + (u * Math.PI) / 2) * R * 0.66, hy + Math.sin(back + (u * Math.PI) / 2) * R * 0.66, back + u * sp * 0.5, L * k, ww, col, 0.95); } c.restore();
  const g = c.createRadialGradient(hx - tx * 5, hy - ty * 5, 1, hx, hy, R); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.45, "#FFFCDA"); g.addColorStop(0.7, "#FFE25A"); g.addColorStop(0.9, "#FF9A14"); g.addColorStop(1, "#F0520E"); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, R, 0, TAU); c.fill(); c.lineCap = "round"; c.strokeStyle = "#FFFFFF"; c.lineWidth = 2.6; c.beginPath(); c.arc(hx, hy, R + 0.6, back + Math.PI - 1.05, back + Math.PI + 1.05); c.stroke(); glow(c, hx - tx * 6, hy - ty * 6, 24, "#FFFFFF", 0.9);
}
/** B: the burning rock. A cracked meteor under a white bow wave, dragging a line of spiked, glowing shards. */
function meteorite(c, W, H, path) {
  const S = trace(W, H, path), r = Math.min(CX(W), CZ(H)) * 0.5, d0 = 74, D = S[S.length - 1][4], [hx, hy, tx, ty] = S[0], back = Math.atan2(ty, tx);
  fresh(c, W, H, S, d0 + 18, r, ["#E9FCFF", "#7FE3FF", "#4A8CFF"]);
  // a ridge of crystal blades, one to each side in turn: long, faceted, and pointing outwards the whole way down
  c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < S.length; i += 9) if (S[i][4] > d0) glow(c, S[i][0], S[i][1], r * 4.2, "#A01CFF", 0.24); c.restore();
  const T = ["#B45CFF", "#F03AE0", "#FF2E8A"], B = []; let last = -99; for (let i = 0, n = 0; i < S.length; i++) { const [x, y, ux, uy, d] = S[i]; if (d < d0 || d - last < 9.5) continue; last = d; B.push([x, y, ux, uy, (d - d0) / (D - d0), n++]); }
  run(c, S, d0, (t) => r * lerp(1.25, 0.9, t) + 3, () => "#0B0420");
  for (const [x, y, ux, uy, t, n] of B.reverse()) for (const s of n % 2 ? [-1, 1] : [1, -1]) {
    const col = ramp(T, t), L = r * lerp(2.05, 1.4, t) * (0.78 + 0.4 * hash(n, s + 2, 5)), w = r * lerp(0.62, 0.46, t), nx = -uy * s, ny = ux * s, sw = 0.34, tip = [x + nx * L + ux * L * sw, y + ny * L + uy * L * sw], a = [x - ux * w, y - uy * w], b = [x + ux * w, y + uy * w], m = [x + nx * L * 0.42 + ux * L * sw * 0.2, y + ny * L * 0.42 + uy * L * sw * 0.2];
    line(c, [a, tip, b]); c.lineJoin = "miter"; c.strokeStyle = "#0B0420"; c.lineWidth = 3.4; c.stroke(); line(c, [a, tip, m]); c.fillStyle = css(mix(col, "#FFFFFF", 0.62)); c.fill(); line(c, [m, tip, b]); c.fillStyle = css(mix(col, "#1C0646", 0.52)); c.fill(); line(c, [a, m, b]); c.fillStyle = css(col); c.fill(); line(c, [a, tip, b], false); c.strokeStyle = css(mix(col, "#FFFFFF", 0.3)); c.lineWidth = 1.1; c.stroke();
  }
  run(c, S, d0, (t) => r * lerp(1.0, 0.7, t), (t) => css(ramp(["#5A14B8", "#7A1290", "#6A0E4E"], t))); run(c, S, d0, (t) => lerp(3.6, 2.2, t), (t) => css(ramp(["#FFFFFF", "#FFC4F4", "#FF7AB8"], t)));
  // the head: burning gas behind, the rock itself, molten cracks, and the shock standing off its nose
  glow(c, hx, hy, 122, "#2F9CFF", 0.8); for (const [col, L, ww, sp, n] of [["#1E5CFF", 84, 24, 0.8, 5], ["#35C8FF", 66, 19, 0.6, 5], ["#E4FBFF", 46, 13, 0.4, 3]]) for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; tongue(c, hx + Math.cos(back + (u * Math.PI) / 2) * 13, hy + Math.sin(back + (u * Math.PI) / 2) * 13, back + u * sp * 0.4, L * (1 - 0.3 * Math.abs(u)), ww, col, 0.9); }
  c.save(); c.translate(hx, hy); c.rotate(back - Math.PI / 2); const R = 20.5, O = [[-0.62, -0.84], [0.1, -1.04], [0.86, -0.72], [0.9, -0.02], [1.08, 0.42], [0.36, 0.98], [-0.34, 0.8], [-0.98, 0.62], [-0.9, -0.2]].map(([a, b]) => [a * R, b * R]), M = O.map(([a, b], i) => [a * (0.46 + 0.12 * hash(i, 1, 8)), b * (0.46 + 0.12 * hash(i, 2, 8))]); line(c, O); c.strokeStyle = "#0A0418"; c.lineWidth = 4; c.stroke();
  O.forEach((p, i) => { const j = (i + 1) % 9, q = O[j], my = (p[1] + q[1]) / 2 / R, mx = (p[0] + q[0]) / 2 / R, l = clamp(0.5 - my * 0.5 - mx * 0.16), T = ["#1C1226", "#4A3040", "#9A6A58", "#FFC48A", "#FFF6DC"]; line(c, [p, q, M[j], M[i]]); c.fillStyle = css(ramp(T, l)); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 0.6; c.stroke(); }); line(c, M); c.fillStyle = "#7A4E4A"; c.fill(); line(c, [M[8], M[0], M[1], M[2], [0, 0]]); c.fillStyle = "#C88A6A"; c.fill();
  neon(c, (p) => { p.moveTo(-0.72 * R, -0.36 * R); p.lineTo(-0.2 * R, -0.12 * R); p.lineTo(0.06 * R, 0.24 * R); p.lineTo(0.56 * R, 0.42 * R); p.moveTo(-0.2 * R, -0.12 * R); p.lineTo(0.3 * R, -0.52 * R); p.moveTo(0.06 * R, 0.24 * R); p.lineTo(-0.26 * R, 0.76 * R); }, "#FF7A1E", 3, { core: "#FFF3B0" });
  line(c, O); c.strokeStyle = "rgba(255,240,214,.85)"; c.lineWidth = 1.3; c.stroke();
  for (const [q, w, col, a] of [[R + 9, 9, "#3FB8FF", 0.4], [R + 6.4, 5, "#A8F0FF", 0.9], [R + 5.4, 2.4, "#FFFFFF", 1]]) { c.strokeStyle = css(col, a); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.arc(0, 2, q, -Math.PI / 2 - 1.0, -Math.PI / 2 + 1.0); c.stroke(); } glow(c, 0, -R - 4, 40, "#BFF4FF", 0.9, 0.6); c.restore();
}
const A = walk(2, 31, "5R 6U 5L 6U 3R 6U"), B = walk(17, 32, "5L 6U 4R 6U 3L 6U");
export const scenes = {
  mid(c, W, H) {
    sky(c, W, H); worm(c, ...P(W, H, 1.6, 7.6), 20, PK, 0.4); worm(c, ...P(W, H, 16.8, 17), 20, PK, 1.6);
    rock(c, ...P(W, H, 16.6, 5), 24, 0.2); rock(c, ...P(W, H, 9, 17.4), 22, 2.4);
    const [gx, gy] = P(W, H, 9, 6.2); for (let i = 0; i < 4; i++) { const q = -Math.PI / 2 + (i * TAU) / 4; star(c, gx + Math.cos(q) * 47, gy + Math.sin(q) * 47, 12.5); } star(c, gx, gy, 21, true); star(c, ...P(W, H, 3, 16.6), 12.5);
    fireball(c, W, H, A); meteorite(c, W, H, B); shower(c, W, H, [[9.4, 21.4, 0.1], [9.2, 24.4, 0.5], [9, 27.2, 0.85]], 42, -56); shields(c, 1, 2); bloom(c, 8, 0.42);
  },
};
