// Touchdown, round 2: round 1's world and lander; Codex's cut mesas, cloud bands and stony plain; a pad whose three zones read from the top of the screen.
import { TAU, banked, bloom, css, edgeLight, glow, hash, lerp, mix, neon, rng, shock, trail } from "../kit.js";
import { smoke } from "../hover.js";
import { CY, GD, GN, K, L, RD, bit, controls, fire, hud, land, lander, scenes as R1, sky, wind } from "../touchdown.js";
const poly = (c, P, f) => { c.fillStyle = f; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** Codex's long flat bands of cloud, lit from the horizon. */
function clouds(c, W, y0, y1, mood) { const r = rng(6), n = 9; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(y0, y1, t), x = r() * W * 0.7 - W * 0.25, w = W * (0.7 + 0.5 * r()), h = 5 + 4 * r(), g = c.createLinearGradient(x, 0, x + w, 0), col = mood === "red" ? mix("#A02A5A", "#FF6A5A", t) : mood === "gold" ? mix("#E06A9A", "#FFD88A", t) : mix("#E45AC8", "#FFC48A", t), a = lerp(0.2, 0.42, t); g.addColorStop(0, css(col, 0)); g.addColorStop(0.35, css(col, a)); g.addColorStop(0.7, css(col, a * 0.8)); g.addColorStop(1, css(col, 0)); poly(c, [[x, y + h * 0.6], [x + w * 0.2, y + h * 0.1], [x + w * 0.38, y + h * 0.3], [x + w * 0.6, y - h * 0.35], [x + w * 0.8, y + h * 0.1], [x + w, y], [x + w * 0.7, y + h * 0.8], [x + w * 0.4, y + h * 0.7], [x + w * 0.2, y + h]], g); } }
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
/** The plain: one solid colour of ground under `crest`, cut by seams running to the horizon, strewn with flat stones. No fade. */
function plain(c, W, H, crest, { px = W / 2, rim = CY, mood = null } = {}) {
  const Q = mood === "red" ? ["#43163E", "#371034", "#4E1C46", "#A8506A", "#6A2448", "#E88A8E"] : ["#4A2370", "#3E1C62", "#552A80", "#C873B4", "#6C3A92", "#FFB6C8"], y = Math.max(...crest.map((p) => p[1])), path = (k, f) => crest.forEach((p, i) => (i || !f ? k.lineTo(...p) : k.moveTo(...p)));
  c.save(); c.beginPath(); c.moveTo(-6, H + 6); path(c); c.lineTo(W + 6, H + 6); c.closePath(); c.fillStyle = Q[0]; c.fill(); c.clip();
  // broad plates of the same rock, one tone up and one tone down
  const at = (u, t) => [px + (u - px) * lerp(1, 2.1, t), lerp(y - 2, H + 4, t)]; for (let j = 0; j < 5; j++) for (let i = -2; i < 9; i++) { const t0 = (j / 5) ** 1.35, t1 = ((j + 1) / 5) ** 1.35, s = W / 6.5, n = hash(i, j, 9); if (n < 0.36 || n > 0.74) poly(c, [at(i * s, t0), at((i + 1) * s, t0), at((i + 1) * s, t1), at(i * s, t1)], n < 0.36 ? Q[1] : Q[2]); }
  for (let i = -2; i < 9; i++) { const s = W / 6.5, [a, b] = at(i * s, 0), [d, e] = at(i * s, 1); c.strokeStyle = mood === "red" ? "rgba(240,130,150,.3)" : "rgba(206,140,240,.38)"; c.lineWidth = 1; c.beginPath(); c.moveTo(a, b - 30); c.lineTo(d, e); c.stroke(); }
  const r = rng(21); for (let i = 0; i < 58; i++) { const t = r() ** 0.8, X = r() * (W + 30) - 15, Y = lerp(y + 4, H - 2, t), w = lerp(6, 17, t) * (0.7 + 0.6 * r()), h = w * 0.36, lit = r() > 0.45; poly(c, [[X, Y + h * 0.5 + 2], [X + w * 0.36, Y + h + 2], [X + w, Y + h * 0.55 + 2], [X + w * 0.7, Y + 2]], "#241042"); poly(c, [[X, Y + h * 0.5], [X + w * 0.3, Y], [X + w * 0.72, Y + h * 0.1], [X + w, Y + h * 0.5], [X + w * 0.36, Y + h]], lit ? Q[3] : Q[4]); if (lit) poly(c, [[X, Y + h * 0.5], [X + w * 0.3, Y], [X + w * 0.72, Y + h * 0.1], [X + w * 0.3, Y + h * 0.5]], Q[5]); }
  c.restore(); neon(c, (k) => path(k, true), rim, 2.6);
}
const crest = (W, y, px, w = 212) => { const h = w * 0.5 + 22, l = px - h, r = px + h; return [[Math.min(-6, l - 90), y - 26], [l - 34, y - 20], [l - 16, y - 4], [l, y + 8], [r, y + 8], [r + 16, y - 2], [r + 40, y - 14], [Math.max(W + 6, r + 90), y - 30]]; };
const WK = "#FF5A3C";
/** Three zones, three lights: green dead centre and tallest, gold each side of it, red out at the edges and lowest.
    `tall`: how high the light stands (the whole field at 1). `on`: how lit the pad is. `win`: every zone turned gold. */
function pad(c, x, y, { w = 212, H = 792, on = 1, tall = 1, win = 0 } = {}) {
  const s = w / 212, B = win ? [GD, "#FFE58A", "#FFFFFF"] : [WK, "#FFC22E", GN], Z = [[-0.5, -0.32, 0, 0.62, 0.2], [0.32, 0.5, 0, 0.62, 0.2], [-0.32, -0.115, 1, 0.72, 0.36], [0.115, 0.32, 1, 0.72, 0.36], [-0.115, 0.115, 2, 0.86, 0.66]], off = (q) => mix("#1C1A34", q, 0.12 + 0.88 * on);
  // the light standing on it
  if (tall && on > 0.2) { c.save(); for (const [a, b, z, k0, h] of Z) { const col = B[z], k = k0 * on, top = y - H * h * tall, g = c.createLinearGradient(0, y, 0, top); g.addColorStop(0, css(col, k)); g.addColorStop(0.3, css(col, k * 0.62)); g.addColorStop(0.65, css(col, k * 0.3)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x + a * w + 1, top, (b - a) * w - 2, H * h * tall); for (const e of [a, b]) { const l = c.createLinearGradient(0, y, 0, top); l.addColorStop(0, css(mix(col, "#FFFFFF", 0.4), k)); l.addColorStop(1, css(col, 0)); c.fillStyle = l; c.fillRect(x + e * w - 0.8 + (e === a ? 1.6 : -1.6), top, 1.6, H * h * tall); } } c.restore(); }
  // legs, hull and deck
  c.save(); c.translate(x, y); c.scale(s, Math.max(s, 0.62)); for (const k of [-72, 72]) { poly(c, [[k - 9, 26], [k + 9, 26], [k + 17, 46], [k - 17, 46]], "#160B34"); c.fillStyle = "#6E7CC0"; c.fillRect(k - 17, 44, 34, 2); } const g = c.createLinearGradient(0, 12, 0, 30); g.addColorStop(0, "#8A98DC"); g.addColorStop(0.18, "#38427C"); g.addColorStop(1, "#141536"); poly(c, [[-112, 12], [112, 12], [100, 30], [-100, 30]], g); poly(c, [[-106, -2], [106, -2], [112, 13], [-112, 13]], "#0A0A24");
  for (const [a, b, z] of Z) { const col = off(B[z]), f = 1.057, m = 1.6, P = [[a * 212 + m, 0], [b * 212 - m, 0], [b * 212 * f - m, 11.4], [a * 212 * f + m, 11.4]], mid = z === 2, d = c.createLinearGradient(0, 0, 0, 12); d.addColorStop(0, css(mix(col, "#FFFFFF", (mid ? 0.72 : 0.35) * on))); d.addColorStop(1, css(mix(col, mid ? "#FFFFFF" : "#1A0820", (mid ? 0.25 : 0.1) * on))); poly(c, P, d); if (on > 0.1) glow(c, ((a + b) / 2) * 212, 5, (b - a) * 244, col, (mid ? 0.8 : 0.5) * on, 0.5); neon(c, (p) => { P.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); }, css(col).replace(/rgba\((\d+),(\d+),(\d+).*/, (_, r, q, u) => "#" + [r, q, u].map((v) => Number(v).toString(16).padStart(2, "0")).join("")), 1.4, { core: null, bloom: on }); }
  for (const k of [-107, 107]) { c.fillStyle = "#4A568E"; c.fillRect(k - 3, -15, 6, 17); if (on > 0.2) glow(c, k, -18, 22, win ? GD : WK, 0.9 * on); c.fillStyle = css(off(win ? "#FFFDF0" : "#FFE4DA")); c.beginPath(); c.arc(k, -18, 4.4, 0, TAU); c.fill(); } c.restore();
}
/** Round 1's mountains with Codex's cloud bands, lit horizon and two rows of cut mesas in front. `y`: where the plain begins. */
function world(c, W, H, hz, { mood = null, shift = 60, y = L(W, H).y + 4, deep = 0 } = {}) {
  const big = H > 700, red = mood === "red"; glow(c, W * 0.64, hz + 20, W * 0.85, red ? "#FF4A4A" : "#FF9A4A", 0.5, 0.42); clouds(c, W, H * 0.3, hz - 34, mood); land(c, W, H, hz - 6, { mood, shift });
  const A = { top: "#FF8FB4", foot: "#B0408E", dark: "#7E2E8A", darkFoot: "#6A2684", edge: "#FFC2B0", groove: "#8A2E78" }, B = { top: "#D24A9C", foot: "#6E2378", dark: "#34165C", darkFoot: "#2A1150", edge: "#FF7AD0", groove: "#4A1658" }, R = (o) => (red ? Object.fromEntries(Object.entries(o).map(([k, v]) => { const m = mix(v, k === "edge" ? "#FF6A5A" : "#5A0E22", 0.5); return [k, m]; })) : o), hex = (o) => ({ ...o, edge: typeof o.edge === "string" ? o.edge : "#FF8A7A" });
  mesas(c, W, y - 4, big ? 118 : 96, 92, 31, hex(R(A))); mesas(c, W, y + 6, big ? 72 : 58, 74, 47, hex(R(B))); if (deep) { c.fillStyle = hex(R(B)).dark; c.fillRect(0, y + 5, W, H - y); mesas(c, W, deep, big ? 86 : 70, 84, 63, hex(R(B))); }
}
// the finish's pulled-back valley, in this world
let VH = 792; Object.assign(K, {
  land: (c, W, H, hz, { mood }) => { VH = H; world(c, W, H, hz, { mood, y: H * 0.78, deep: H * 0.88 }); },
  ground: (c, W, H, pts, { rim, mood }) => plain(c, W, H, pts, { rim, mood }),
  pad: (c, x, y, { w, on = 1, col, beam }) => pad(c, x, y, { w, H: VH, on, tall: beam ? 0 : 0.2, win: col === GD ? 1 : 0 }),
});
const field = (c, W, H, { px = W * 0.5, on = 1, tall = 1, mood = null, rim = CY, blow = false } = {}) => { const l = L(W, H), y = l.y + 4; sky(c, W, H, l.hz, { mood }); world(c, W, H, l.hz, { mood }); plain(c, W, H, crest(W, y + 12, px), { px, rim, mood }); pad(c, px, y, { H, on, tall }); if (blow) wind(c, W, H * 0.13, H * 0.4, H > 700 ? 9 : 7, 5); return { y, px }; };
export const scenes = {
  start(c, W, H) { field(c, W, H, { px: W * 0.6 }); lander(c, W * 0.22, H * 0.25, { rot: 0.14, thrust: 0.35 }); hud(c, W, H, { v: [0.24, 0.6, 0.56], done: 0, fuel: 1 }); controls(c, W, H); bloom(c, 8, 0.4); },
  mid(c, W, H) { field(c, W, H, { blow: true }); lander(c, W * 0.37, H * (H > 700 ? 0.335 : 0.35), { rot: 0.12, thrust: 0.9 }); hud(c, W, H, { v: [0.56, 0.66, 0.6], done: 2, fuel: 0.52 }); controls(c, W, H, { press: true }); bloom(c, 9, 0.42); },
  win1: R1.win1, win2: R1.win2, win3: R1.win3,
  // Crash: a foot misses the edge of the pad.
  crash1(c, W, H) {
    const { y } = field(c, W, H, { px: W * 0.4, tall: 0.6 }), x = W * 0.76, Y = y - 14; trail(c, x - 60, Y - 180, x, Y, 58, "#FF9A3C", 0.4); glow(c, x - 12, Y + 24, 110, "#FF7A2A", 0.9); lander(c, x, Y, { rot: 0.4, thrust: 0 }); glow(c, x - 22, Y + 18, 42, "#FFFFFF", 1); shock(c, x - 22, Y + 18, 46, "#FFC24A", 3.4, 0.95, 0.5); hud(c, W, H, { v: [0.96, 0.9, 0.82], done: 2, fuel: 0.4 }); controls(c, W, H, { a: 0.45 }); bloom(c, 10, 0.46);
  },
  crash2(c, W, H) {
    const { y } = field(c, W, H, { px: W * 0.4, on: 0.3, tall: 0, mood: "red", rim: "#FF6A4A" }), x = W * 0.66, Y = y - 62; shock(c, x, Y, 128, "#FFB04A", 4, 0.75); fire(c, x, Y, 78);
    for (const [k, dx, dy, r, s] of [["dome", -18, -168, -0.5, 1.8], ["left", -148, -72, -0.8, 1.75], ["right", 78, -112, 0.7, 1.6], ["leg", -112, 34, -1.3, 1.5], ["leg", 92, 10, 1.1, 1.45], ["noz", -78, -148, 0.6, 1.7]]) { trail(c, x + dx * 0.25, Y + dy * 0.25, x + dx, Y + dy, 34, "#FF9A3C", 0.6); bit(c, k, x + dx, Y + dy, r, s * 1.12); } hud(c, W, H, { v: [1, 0.95, 0.9], done: 2, fuel: 0.4, dead: true }); bloom(c, 10, 0.5);
  },
  crash3(c, W, H) {
    const { y, px } = field(c, W, H, { px: W * 0.4, on: 0.1, tall: 0, mood: "red", rim: "#FF5A5A" }); for (const [dy, r, a] of [[-60, 40, 0.7], [-120, 52, 0.55], [-190, 62, 0.35]]) smoke(c, W * 0.78 + dy * 0.12, y + 10 + dy, r, a, 0.3);
    fire(c, W * 0.79, y + 4, 30, 0.9); bit(c, "right", W * 0.87, y + 6, -0.32, 1.5); bit(c, "left", W * 0.16, y + 40, 0.42, 1.5); bit(c, "dome", px + 30, y - 18, 0.24, 1.5); bit(c, "leg", px - 44, y - 12, 1.52, 1.2); bit(c, "noz", W * 0.64, y + 46, -0.5, 1.3); edgeLight(c, W, H, RD, 0.25); bloom(c, 9, 0.42); banked(c, W, H, [], false, H * 0.4);
  },
  // Out of fuel: the engine coughs, then dies.
  fuel1(c, W, H) {
    field(c, W, H, { px: W * 0.56 }); const x = W * 0.36, y = H * 0.36; for (const [dx, dy, r, a, w] of [[2, 46, 13, 1, 0.9], [-8, 74, 17, 0.9, 0.5], [6, 106, 22, 0.7, 0.2], [-10, 144, 27, 0.5, 0]]) smoke(c, x + dx, y + dy, r, a, w); lander(c, x, y, { rot: 0.12, thrust: 0.34 }); for (const [q, l, w] of [[1.2, 46, 9], [1.95, 40, 8], [1.5, 62, 7]]) trail(c, x + Math.cos(q) * l, y + 20 + Math.sin(q) * l, x - 1, y + 20, w, "#FFD24A", 1); hud(c, W, H, { v: [0.55, 0.58, 0.56], done: 3, fuel: 0 }); controls(c, W, H, { press: true }); bloom(c, 9, 0.42);
  },
  fuel2: R1.fuel2, fuel3: R1.fuel3,
};
