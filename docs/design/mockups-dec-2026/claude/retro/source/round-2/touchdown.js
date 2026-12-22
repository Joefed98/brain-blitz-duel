// Touchdown, round 2: round 1's world and lander; Codex's cut mesas, cloud bands and stony plain; a pad whose three zones read from the top of the screen.
import { TAU, bloom, css, glow, hash, lerp, mix, neon, rng } from "../kit.js";
import { AM, CY, GN, L, controls, hud, land, lander, sky, wind } from "../touchdown.js";
const poly = (c, P, f) => { c.fillStyle = f; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** Codex's long flat bands of cloud, lit from the horizon. */
function clouds(c, W, y0, y1) { const r = rng(6), n = 9; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(y0, y1, t), x = r() * W * 0.7 - W * 0.25, w = W * (0.7 + 0.5 * r()), h = 5 + 4 * r(), g = c.createLinearGradient(x, 0, x + w, 0), col = mix("#E45AC8", "#FFC48A", t), a = lerp(0.2, 0.42, t); g.addColorStop(0, css(col, 0)); g.addColorStop(0.35, css(col, a)); g.addColorStop(0.7, css(col, a * 0.8)); g.addColorStop(1, css(col, 0)); poly(c, [[x, y + h * 0.6], [x + w * 0.2, y + h * 0.1], [x + w * 0.38, y + h * 0.3], [x + w * 0.6, y - h * 0.35], [x + w * 0.8, y + h * 0.1], [x + w, y], [x + w * 0.7, y + h * 0.8], [x + w * 0.4, y + h * 0.7], [x + w * 0.2, y + h]], g); } }
/** One row of Codex's mesas: a flat cut top, a lit left face scored with grooves, a dark right shoulder. */
function mesas(c, W, base, h, step, seed, { top, foot, dark, darkFoot, edge, groove }) {
  const M = []; for (let i = 0, x = -step * 0.6; x < W + step * 0.3; i++) { const w = step * (0.8 + 0.6 * hash(i, 1, seed)), t = h * (0.5 + 0.5 * hash(i, 2, seed)); M.push([x, w, t, i]); x += w * (0.55 + 0.3 * hash(i, 3, seed)); }
  M.sort((a, b) => b[2] - a[2]); for (const [x, w, t, i] of M) {
    const Y = base - t, g = c.createLinearGradient(0, Y, 0, base), d = c.createLinearGradient(0, Y, 0, base); g.addColorStop(0, css(top)); g.addColorStop(1, css(foot)); d.addColorStop(0, css(dark)); d.addColorStop(1, css(darkFoot)); const a = [x + w * 0.2, Y + 5], b = [x + w * 0.6, Y], q = (k) => (hash(i, k, seed) - 0.5) * w * 0.06;
    poly(c, [[x, base + 4], [x + w * 0.05, base - t * 0.36], [x + w * 0.13, base - t * 0.42], a, b, [x + w * 0.76 + q(5), Y + t * 0.3], [x + w * 0.88, Y + t * 0.4], [x + w * 1.04, Y + t * 0.8], [x + w * 1.08, base + 4]], d); poly(c, [[x, base + 4], [x + w * 0.05, base - t * 0.36], [x + w * 0.13, base - t * 0.42], a, b, [x + w * 0.46 + q(6), Y + t * 0.28], [x + w * 0.3, Y + t * 0.4], [x + w * 0.22, base + 4]], g);
    for (let k = 0; k < 6; k++) { const u = 0.23 + 0.26 * hash(i, k + 10, seed), v = 0.07 + 0.1 * hash(i, k + 20, seed), l = t * (0.06 + 0.2 * hash(i, k + 30, seed)); c.fillStyle = css(groove, 0.4); c.fillRect(x + w * u, Y + t * v + 3, 2 + 2 * hash(i, k + 40, seed), l); }
    neon(c, (p) => { p.moveTo(x + w * 0.05, base - t * 0.36); p.lineTo(x + w * 0.13, base - t * 0.42); p.lineTo(...a); p.lineTo(...b); }, edge, 1.4, { core: null, a: 0.85, bloom: 0.8 });
  }
}
/** The plain: one solid colour of ground, cut by seams running to the horizon, strewn with flat stones. No fade. */
function plain(c, W, H, y, px) {
  const crest = [[-6, y - 24], [W * 0.05, y - 26], [W * 0.1, y - 8], [px - 128, y + 8], [px + 128, y + 8], [W * 0.95, y - 10], [W + 6, y - 32]].filter((p, i, a) => i < 3 || i > 4 || (p[0] > a[2][0] && p[0] < a[5][0])), path = (k, f) => crest.forEach((p, i) => (i || !f ? k.lineTo(...p) : k.moveTo(...p)));
  c.save(); c.beginPath(); c.moveTo(-6, H + 6); path(c); c.lineTo(W + 6, H + 6); c.closePath(); c.fillStyle = "#4A2370"; c.fill(); c.clip();
  // broad plates of the same rock, one tone up and one tone down
  const hz = y - 40, at = (u, t) => [px + (u - px) * lerp(1, 2.1, t), lerp(y + 6, H + 4, t)]; for (let j = 0; j < 5; j++) for (let i = -2; i < 9; i++) { const t0 = (j / 5) ** 1.35, t1 = ((j + 1) / 5) ** 1.35, s = W / 6.5, n = hash(i, j, 9); if (n < 0.36 || n > 0.74) poly(c, [at(i * s, t0), at((i + 1) * s, t0), at((i + 1) * s, t1), at(i * s, t1)], n < 0.36 ? "#3E1C62" : "#552A80"); }
  for (let i = -2; i < 9; i++) { const s = W / 6.5, [a, b] = at(i * s, 0), [d, e] = at(i * s, 1); c.strokeStyle = "rgba(206,140,240,.38)"; c.lineWidth = 1; c.beginPath(); c.moveTo(a, b - 30); c.lineTo(d, e); c.stroke(); }
  const r = rng(21); for (let i = 0; i < 58; i++) { const t = r() ** 0.8, X = r() * (W + 30) - 15, Y = lerp(y + 12, H - 2, t), w = lerp(6, 17, t) * (0.7 + 0.6 * r()), h = w * 0.36, lit = r() > 0.45; poly(c, [[X, Y + h * 0.5 + 2], [X + w * 0.36, Y + h + 2], [X + w, Y + h * 0.55 + 2], [X + w * 0.7, Y + 2]], "#241042"); poly(c, [[X, Y + h * 0.5], [X + w * 0.3, Y], [X + w * 0.72, Y + h * 0.1], [X + w, Y + h * 0.5], [X + w * 0.36, Y + h]], lit ? "#C873B4" : "#6C3A92"); if (lit) poly(c, [[X, Y + h * 0.5], [X + w * 0.3, Y], [X + w * 0.72, Y + h * 0.1], [X + w * 0.3, Y + h * 0.5]], "#FFB6C8"); }
  c.restore(); neon(c, (k) => path(k, true), CY, 2.6);
}
const WK = "#FF5A3C";
/** Three zones, three lights: green dead centre and tallest, gold each side of it, red out at the edges and lowest. */
function pad(c, x, y, H) {
  const w = 212, Z = [[-0.5, -0.32, WK, 0.62, 0.2], [0.32, 0.5, WK, 0.62, 0.2], [-0.32, -0.115, "#FFC22E", 0.72, 0.36], [0.115, 0.32, "#FFC22E", 0.72, 0.36], [-0.115, 0.115, GN, 0.86, 0.66]];
  // the light standing on it
  c.save(); for (const [a, b, col, k, h] of Z) { const top = y - H * h, g = c.createLinearGradient(0, y, 0, top); g.addColorStop(0, css(col, k)); g.addColorStop(0.3, css(col, k * 0.62)); g.addColorStop(0.65, css(col, k * 0.3)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x + a * w + 1, top, (b - a) * w - 2, H * h); for (const e of [a, b]) { const l = c.createLinearGradient(0, y, 0, top); l.addColorStop(0, css(mix(col, "#FFFFFF", 0.4), k)); l.addColorStop(1, css(col, 0)); c.fillStyle = l; c.fillRect(x + e * w - 0.8 + (e === a ? 1.6 : -1.6), top, 1.6, H * h); } } c.restore();
  // legs, hull and deck
  for (const k of [-0.34, 0.34]) { poly(c, [[x + k * w - 9, y + 26], [x + k * w + 9, y + 26], [x + k * w + 17, y + 46], [x + k * w - 17, y + 46]], "#160B34"); c.fillStyle = "#6E7CC0"; c.fillRect(x + k * w - 17, y + 44, 34, 2); } const s = c.createLinearGradient(0, y + 12, 0, y + 30); s.addColorStop(0, "#8A98DC"); s.addColorStop(0.18, "#38427C"); s.addColorStop(1, "#141536"); poly(c, [[x - w / 2 - 6, y + 12], [x + w / 2 + 6, y + 12], [x + w / 2 - 6, y + 30], [x - w / 2 + 6, y + 30]], s);
  poly(c, [[x - w / 2, y - 2], [x + w / 2, y - 2], [x + w / 2 + 6, y + 13], [x - w / 2 - 6, y + 13]], "#0A0A24");
  for (const [a, b, col, k] of Z) { const f = 1.057, m = 1.6, P = [[x + a * w + m, y], [x + b * w - m, y], [x + b * w * f - m, y + 11.4], [x + a * w * f + m, y + 11.4]], mid = col === GN, g = c.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, css(mix(col, "#FFFFFF", mid ? 0.72 : 0.35))); g.addColorStop(1, css(mix(col, mid ? "#FFFFFF" : "#1A0820", mid ? 0.25 : 0.1))); poly(c, P, g); glow(c, x + ((a + b) / 2) * w, y + 5, (b - a) * w * 1.15, col, mid ? 0.8 : 0.5, 0.5); neon(c, (p) => { P.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); }, col, 1.4, { core: null }); }
  for (const k of [-1, 1]) { const X = x + k * (w / 2 + 1); c.fillStyle = "#4A568E"; c.fillRect(X - 3, y - 15, 6, 17); glow(c, X, y - 18, 22, WK, 0.9); c.fillStyle = "#FFE4DA"; c.beginPath(); c.arc(X, y - 18, 4.4, 0, TAU); c.fill(); }
}
export const scenes = {
  mid(c, W, H) {
    const l = L(W, H), big = H > 700, y = l.y + 4, px = W * 0.5; sky(c, W, H, l.hz); glow(c, W * 0.64, l.hz + 20, W * 0.85, "#FF9A4A", 0.5, 0.42); clouds(c, W, H * 0.3, l.hz - 34); land(c, W, H, l.hz - 6, { shift: 60 });
    mesas(c, W, y - 4, big ? 118 : 96, 92, 31, { top: "#FF8FB4", foot: "#B0408E", dark: "#7E2E8A", darkFoot: "#6A2684", edge: "#FFC2B0", groove: "#8A2E78" }); mesas(c, W, y + 6, big ? 72 : 58, 74, 47, { top: "#D24A9C", foot: "#6E2378", dark: "#34165C", darkFoot: "#2A1150", edge: "#FF7AD0", groove: "#4A1658" });
    plain(c, W, H, y + 12, px); pad(c, px, y, H); wind(c, W, H * 0.13, H * 0.4, big ? 9 : 7, 5); lander(c, W * 0.37, H * (big ? 0.335 : 0.35), { rot: 0.12, thrust: 0.9 }); hud(c, W, H, { v: [0.56, 0.66, 0.6], done: 2, fuel: 0.52 }); controls(c, W, H, { press: true }); bloom(c, 9, 0.42);
  },
};
