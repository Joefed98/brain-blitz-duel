// Meteor, round 2: round 1's sky, wormholes and shields; Codex's stars, rocks and incoming warnings; and today's live comet, sharpened and lit.
import { TAU, banked, bloom, clamp, css, edgeLight, flare, glow, lerp, mix, neon, ramp, shock } from "../kit.js";
import { CX, CZ, HOLES, K, P, PK, SPEC, heap, holes, launch, shields, sky, walk } from "../snake.js";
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

/* ── the comet: today's live one (drawOrbit in src/lib/arcade/snake.renderer.ts) ── */
/** Its head: the live gold ball, white at the upper left, cream, then orange at the rim, on its own pool of gold light. */
function ball(c, x, y, r, k = 1) {
  glow(c, x, y, r * 6.4, "#FFAA00", 0.62 * k); glow(c, x, y, r * 3.3, "#FFB800", 0.95 * k); const g = c.createRadialGradient(x - r * 0.24, y - r * 0.32, 0, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.22, "#FFFFF2"); g.addColorStop(0.55, "#FFF586"); g.addColorStop(0.84, "#FFBE2A"); g.addColorStop(1, "#FF9900"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = "rgba(255,250,210,.9)"; c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y, r * 0.95, Math.PI * 0.95, Math.PI * 1.75); c.stroke();
}
/** A bright bead of the recent tail: the live bead's white glint and its colour, a crisp lit rim, light all round it. */
function lit(c, x, y, r, col, k = 1) {
  glow(c, x, y, r * 3.1, col, 0.62 * k); const g = c.createRadialGradient(x - r * 0.28, y - r * 0.36, 0, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.26, css(mix(col, "#FFFFFF", 0.62))); g.addColorStop(0.6, css(col)); g.addColorStop(1, css(mix(col, "#30063A", 0.2))); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = css(mix(col, "#FFFFFF", 0.55), 0.85); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r - 0.5, Math.PI * 0.9, Math.PI * 1.8); c.stroke();
}
/** The older tail: the same bead with the light gone out of it, dark, with a hard edge. */
function dim(c, x, y, r, t, { col = null, a = 1 } = {}) {
  const k = col ?? mix(ramp(SPEC.slice(7), t), "#140C38", 0.3); c.globalAlpha = a; c.fillStyle = "#04020F"; c.beginPath(); c.arc(x, y, r + 1.4, 0, TAU); c.fill(); const g = c.createRadialGradient(x - r * 0.3, y - r * 0.38, 0, x, y, r); g.addColorStop(0, css(mix(k, "#FFFFFF", 0.4))); g.addColorStop(0.32, css(k)); g.addColorStop(1, css(mix(k, "#0A0720", 0.5))); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = css(mix(k, "#C9C4FF", 0.4)); c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r - 0.6, 0, TAU); c.stroke(); c.globalAlpha = 1;
}
const size = (W, H) => Math.min(CX(W), CZ(H)) * 0.5;
/** The live tail, one bead to a cell in the live colours: bright while it is recent, then dim and hard-edged. `gold`: how far gold has run up it. */
function comet(c, W, H, path, fresh, { gold = 0, head = 1.34 } = {}) {
  const p = path.map(([x, y]) => P(W, H, x, y)), n = p.length, r = size(W, H);
  for (let i = n - 1; i > 0; i--) { const on = gold > 1 - i / n; if (i > fresh) { const t = (i - fresh) / Math.max(1, n - fresh - 1); if (on) lit(c, ...p[i], r * lerp(1, 0.84, t), mix("#FFD84A", "#F09A1E", t), 0.8); else dim(c, ...p[i], r * lerp(0.96, 0.8, t), t); } else { const t = i / fresh; lit(c, ...p[i], r * lerp(1.07, 1, t), on ? mix("#FFE46A", "#FFC23A", t) : ramp(SPEC.slice(0, 8), t), lerp(1.1, 0.75, t)); } }
  if (head) ball(c, ...p[0], r * head);
}
Object.assign(HOLES, { mid: [[1.6, 7.6, PK, 0.4], [16.8, 17.2, PK, 1.6]], lose: [[3, 9, PK, 0.4], [16.4, 27, PK, 1.6]] });
// The finishes' comet.
const MID = walk(3, 31, "10R 5U 8L 11U 9R 6D 5L 10U");
Object.assign(K, { rock, bead: (c, x, y, r, t, o) => (o?.col ? lit(c, x, y, r, o.col, 0.35) : dim(c, x, y, r, t, o)), blaze: (c, x, y, r) => ball(c, x, y, r), mid: MID });
// Mid-play is the beat the loop closes. LOOP is the completed ring, from the crossing round and back to it; the comet goes on without it.
const LOOP = walk(9, 15, "5R 6D 5L 6U").reverse(), LEFT = [...walk(13, 28, "8L 13U 4R")].reverse().concat([[9, 14], [9, 13]]).reverse();
/** The loop going: a flash at the crossing, the ring burning white-gold on its far side and already gone where it closed, its light filling the inside. */
function dissolve(c, W, H) {
  const p = LOOP.map(([x, y]) => P(W, H, x, y)), n = p.length - 1, r = size(W, H), [mx, my] = P(W, H, 11.5, 18), heat = (i) => clamp((Math.min(i, n - i) / (n / 2)) * 1.25 - 0.12);
  const [ax, ay] = p[0], [bx, by] = P(W, H, 14, 21); c.save(); c.beginPath(); c.rect(ax, ay, bx - ax, by - ay); c.clip(); c.fillStyle = "rgba(255,176,40,.13)"; c.fillRect(ax, ay, bx - ax, by - ay); glow(c, mx, my, 120, "#FFB52E", 0.6); c.restore();
  for (let i = 1; i < n; i++) { const a = heat(i), b = heat(i + 1); neon(c, (k) => { k.moveTo(...p[i]); k.lineTo(...p[i + 1 > n - 1 ? i : i + 1]); }, mix("#FF8A2A", "#FFD75A", (a + b) / 2), r * lerp(0.2, 0.75, a), { a: Math.max(0.05, a), bloom: 0, core: null }); }
  for (let i = 1; i < n; i++) { const a = heat(i), [x, y] = p[i]; if (a > 0.55) { glow(c, x, y, r * 4.6, "#FFA51E", 0.4 * a); lit(c, x, y, r * lerp(0.8, 1.12, a), mix("#FFA526", "#FFDC6A", a), 0.5 * a); } else { c.strokeStyle = css(mix("#FF9A2E", "#FFE58A", a), 0.25 + a); c.lineWidth = lerp(1, 3, a * 1.8); c.beginPath(); c.arc(x, y, r * lerp(1.5, 0.95, a * 1.8), 0, TAU); c.stroke(); } }
}
/** The star it held, on its way to the head: swollen, white-hot, drawing its light after it. */
function taken(c, W, H) {
  const [x0, y0] = P(W, H, 12.3, 19.4), [x1, y1] = P(W, H, 10.9, 16.7), dx = x0 - x1, dy = y0 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, w = 11; const g = c.createLinearGradient(x1, y1, x0, y0); g.addColorStop(0, "rgba(190,255,255,.95)"); g.addColorStop(0.45, "rgba(0,229,255,.55)"); g.addColorStop(1, "rgba(0,200,255,0)");
  c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = g; line(c, [[x1 + nx * w, y1 + ny * w], [x0, y0], [x1 - nx * w, y1 - ny * w]]); c.fill(); c.restore(); glow(c, x1, y1, 62, "#00E5FF", 0.9); star(c, x1, y1, 18); glow(c, x1, y1, 17, "#FFFFFF", 0.6);
}
const group = (c, W, H, gx = 9, gy = 5.6) => { const [x, y] = P(W, H, gx, gy); for (let i = 0; i < 4; i++) { const q = -Math.PI / 2 + (i * TAU) / 4; star(c, x + Math.cos(q) * 47, y + Math.sin(q) * 47, 12.5); } star(c, x, y, 21, true); };
const rocks = (c, W, H) => { rock(c, ...P(W, H, 16.6, 5), 24, 0.2); rock(c, ...P(W, H, 1.9, 19.6), 22, 2.4); };
export const scenes = {
  start(c, W, H) { sky(c, W, H); holes(c, W, H, "mid"); rock(c, ...P(W, H, 3.4, 20), 24, 0.2); group(c, W, H, 11.2, 12); comet(c, W, H, walk(6, 30, "7U"), 7); shields(c, 2, 2); bloom(c, 8, 0.42); },
  mid(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rocks(c, W, H); group(c, W, H);
    shower(c, W, H, [[16.7, 21.9, 0.1], [16.4, 26, 0.5], [16.1, 29.6, 0.85]], 30, -52); dissolve(c, W, H); const [x, y] = P(W, H, 9, 15); glow(c, x, y, 60, "#FFE9A0", 0.8); shock(c, x, y, 27, "#FFE08A", 2.4, 0.6);
    comet(c, W, H, LEFT, 10); taken(c, W, H); shields(c, 1, 2); bloom(c, 8, 0.42);
  },
  // The last star is taken: gold runs up the whole tail into the head, and the head swells with it.
  win1(c, W, H) {
    sky(c, W, H); holes(c, W, H, "mid"); rocks(c, W, H); const [x, y] = P(W, H, ...MID[0]); glow(c, x, y, 220, "#FFB01E", 0.75); shock(c, x, y, 62, "#FFF3C0", 3.4, 0.9); shock(c, x, y, 96, "#FFC93D", 2.4, 0.5);
    comet(c, W, H, MID, 30, { gold: 0.8, head: 0 }); const [gx, gy] = P(W, H, ...MID[Math.round(MID.length * 0.2)]); flare(c, gx, gy, 44, "#FFC93D"); ball(c, x, y, 25); shields(c, 1, 2); bloom(c, 9, 0.46);
  },
  win2(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); launch(c, W, H, 0.15, true); bloom(c, 11, 0.5); },
  win3(c, W, H) { sky(c, W, H, { warm: "gold" }); holes(c, W, H, "mid", true); launch(c, W, H, -0.1, false); edgeLight(c, W, H, "#FFA81E", 0.24); bloom(c, 10, 0.5); banked(c, W, H, [], true, H * 0.62); },
  // The head meets a rock and stops dead; the tail is still coming.
  loss1(c, W, H) { sky(c, W, H); holes(c, W, H, "lose"); const [x, y] = P(W, H, ...K.lose[0]); rock(c, x + 3, y - 42, 32, 0.4); comet(c, W, H, K.lose, 17); glow(c, x, y - 6, 130, "#FF7A3A", 0.6); glow(c, x, y - 16, 34, "#FFFFFF", 0.8); shock(c, x, y - 12, 50, "#FFB08A", 4, 0.9, 0.7); shock(c, x, y - 4, 104, RED, 3.6, 0.95); shields(c, 0, 2); bloom(c, 9, 0.48); },
  loss2(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, 30, 1); shields(c, 0, 2); bloom(c, 9, 0.46); },
  loss3(c, W, H) { sky(c, W, H, { warm: "red" }); holes(c, W, H, "lose"); heap(c, W, H, K.lose.length, 0.5); edgeLight(c, W, H, "#FF3B5C", 0.3); shields(c, 0, 2); bloom(c, 9, 0.42); banked(c, W, H, [], false, H * 0.7); },
};
