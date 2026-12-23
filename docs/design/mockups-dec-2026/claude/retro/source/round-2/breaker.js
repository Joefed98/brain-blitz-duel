// Breaker, round 2: Codex's round 4 screen, shape for shape, relit with round 1's glow and colour.
import { TAU, banked, bloom, css, edgeLight, flare, glow, hash, lerp, mix, neon, piece, rng, shock, trail } from "../kit.js";
import { chunk, climbRails } from "../breaker.js";
const ROW = ["#FF2E63", "#FF6B3D", "#FFB928", "#74EE45", "#0CE6BB", "#25DAFF", "#5E74FF", "#C45CFF", "#FF47B8"], CY = "#3FF2FF", GD = "#FFD23A", RD = "#FF3B5C";
const X0 = 12, BH = 19.4, PITCH = 22.4, TOP = 45;
function field(c, W, H, { rail = CY, tint = "#3A3BFF" } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#110C44"); g.addColorStop(0.45, "#0A0B36"); g.addColorStop(1, "#04051C"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  glow(c, W * 0.5, H * 0.2, W, tint, 0.3); glow(c, W * 0.1, H * 0.66, W * 0.62, "#9A2AF0", 0.27); glow(c, W * 0.94, H * 0.72, W * 0.56, "#10AEDC", 0.25);
  // Codex's grid: a level ceiling over the wall, the floor running away beneath it
  c.lineWidth = 1; for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(96,140,255,${0.22 - k * 0.025})`; c.beginPath(); c.moveTo(0, 6 + k * 8); c.lineTo(W, 6 + k * 8); c.stroke(); }
  const y0 = 40; for (let i = -8; i <= 8; i++) { const q = c.createLinearGradient(0, y0, 0, H); q.addColorStop(0, "rgba(90,130,255,.12)"); q.addColorStop(1, "rgba(80,150,255,.34)"); c.strokeStyle = q; c.beginPath(); c.moveTo(W / 2 + i * 30, y0); c.lineTo(W / 2 + i * 62, H); c.stroke(); } for (let y = 66, k = 0; y < H; y += 24 + k * 2.6, k++) { c.strokeStyle = `rgba(84,140,255,${0.1 + k * 0.011})`; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  if (K.stars) K.stars(c, W, H); else { const r = rng(12); for (let i = 0; i < 120; i++) { const s = r() > 0.85 ? 1.2 : 0.6; c.fillStyle = css(["#FFFFFF", "#FFE08A", "#7FF3FF", "#D9A0FF"][Math.floor(r() * 4)], 0.35 + r() * 0.6); c.beginPath(); c.arc(r() * W, r() * H, s, 0, TAU); c.fill(); }
  for (const [u, v] of [[0.35, 0.465], [0.1, 0.707], [0.93, 0.723], [0.88, 0.912]]) { const x = W * u, y = H * v; glow(c, x, y, 13, "#C9D6FF", 0.9); c.fillStyle = "rgba(255,255,255,.95)"; c.fillRect(x - 3.6, y - 0.6, 7.2, 1.2); c.fillRect(x - 0.6, y - 3.6, 1.2, 7.2); } }
  for (const x of [5, W - 5]) { const l = c.createLinearGradient(x < 9 ? 0 : W, 0, x < 9 ? 60 : W - 60, 0); l.addColorStop(0, css(rail, 0.3)); l.addColorStop(1, css(rail, 0)); c.fillStyle = l; c.fillRect(x < 9 ? 0 : W - 60, 0, 60, H); } neon(c, (p) => { for (const x of [5, W - 5]) { p.moveTo(x, -5); p.lineTo(x, H + 5); } }, rail, 2.4, { bloom: 0.9 });
}
/** Codex's four bricks: 1 glass, 2 steel window, 3 chrome slot, 4 gold window. */
function brick(c, x, y, w, h, col, m, crack, fade = 1) {
  if (fade < 0.1) { if (crack === "halo") return; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "rgba(34,26,62,.78)"); g.addColorStop(1, "rgba(10,7,26,.78)"); c.beginPath(); c.roundRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, 3); c.fillStyle = g; c.fill(); c.strokeStyle = css(mix(m === 4 ? GD : m === 2 ? "#A9C4FF" : col, "#6A6690", 0.35), 0.65); c.lineWidth = 1.2; c.stroke(); return; }
  const halo = m === 2 ? "#A9C4FF" : m === 4 ? "#FFB51E" : col; if (crack === "halo") return glow(c, x + w / 2, y + h / 2, w * 1.02, halo, m === 4 ? 0.8 : 0.6, 0.72); c.save(); c.globalAlpha = fade;
  const lg = (y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach(([p, k]) => g.addColorStop(p, css(k))); return g; }, box = (i, r) => { c.beginPath(); c.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, r); };
  if (m === 1) {
    box(0, 3); c.fillStyle = lg(y, y + h, [0, mix(col, "#FFFFFF", 0.62)], [0.12, mix(col, "#FFFFFF", 0.18)], [0.5, col], [0.8, mix(col, "#14042E", 0.16)], [1, mix(col, "#14042E", 0.45)]); c.fill(); c.save(); box(0, 3); c.clip(); const s = c.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, "rgba(255,255,255,.3)"); s.addColorStop(1, "rgba(255,255,255,.06)"); c.fillStyle = s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.78, y); c.lineTo(x + w * 0.56, y + h * 0.42); c.lineTo(x + w * 0.34, y + h * 0.5); c.lineTo(x + w * 0.2, y + h); c.lineTo(x, y + h); c.fill(); c.restore();
    c.fillStyle = "rgba(255,255,255,.92)"; c.fillRect(x + 3, y + 1, w - 6, 1.1); c.fillRect(x + 4, y + 2.6, w * 0.16, 1.5); box(0.5, 2.6); c.strokeStyle = css(mix(col, "#FFFFFF", 0.4), 0.9); c.lineWidth = 1; c.stroke();
  } else if (m === 3) {
    box(0, 3); c.fillStyle = css(col); c.fill(); box(1.6, 2.4); c.fillStyle = lg(y, y + h, [0, "#FFFFFF"], [0.2, "#9AA6C8"], [0.5, "#3A4468"], [0.8, "#A9B6D8"], [1, "#F4F8FF"]); c.fill(); box(4.6, 1.2); c.fillStyle = lg(y + 4, y + h - 4, [0, mix(col, "#12061E", 0.35)], [0.45, "#0E0A26"], [0.6, "#120C2C"], [1, mix(col, "#FFFFFF", 0.12)]); c.fill(); c.strokeStyle = "#0A0820"; c.lineWidth = 0.9; c.stroke(); neon(c, (p) => { p.moveTo(x + 8, y + h - 6.4); p.lineTo(x + w - 8, y + h - 6.4); }, col, 1.8, { core: null, a: 0.9 }); c.fillStyle = "rgba(255,255,255,.95)"; c.fillRect(x + 4, y + 2, w - 8, 1.1);
  } else {
    const G = m === 4, F = G ? ["#FFF8C8", "#FFC72E", "#C8760A", "#FFE27A"] : ["#FFFFFF", "#BCCBFF", "#7284CC", "#E2EAFF"]; box(0, 3); c.fillStyle = lg(y, y + h, [0, F[0]], [0.3, F[1]], [0.75, F[2]], [1, F[3]]); c.fill(); c.strokeStyle = css(F[0], 0.9); c.lineWidth = 0.9; box(0.5, 2.6); c.stroke(); box(4.4, 1); c.fillStyle = lg(y + 4, y + h - 4, ...(G ? [[0, "#D88A0C"], [0.5, "#FFC42E"], [0.72, "#FFE890"], [1, "#FFFFFF"]] : [[0, "#6E88E0"], [0.5, "#A9C2FF"], [0.72, "#D9E6FF"], [1, "#FFFFFF"]])); c.fill(); c.strokeStyle = G ? "#7A4204" : "#2A3670"; c.lineWidth = 1.1; c.stroke(); c.save(); box(4.8, 1); c.clip(); c.fillStyle = "rgba(255,255,255,.88)"; for (const k of [0.26, 0.38, 0.72]) { c.beginPath(); c.moveTo(x + w * k, y + 4); c.lineTo(x + w * k + 3, y + 4); c.lineTo(x + w * k - 4, y + h - 4); c.lineTo(x + w * k - 7, y + h - 4); c.fill(); } c.restore();
  }
  if (crack) { const K = crack > 1 ? [[[0.54, 0], [0.42, 0.34], [0.56, 0.48], [0.38, 0.72], [0.48, 1]], [[0.56, 0.48], [0.66, 0.34], [0.82, 0.66]]] : [[[0.56, 0], [0.42, 0.32], [0.56, 0.56]]]; for (const [o, q, z] of [[0.9, "rgba(255,255,255,.8)", 1.2], [0, "#05030F", 2.1]]) { c.strokeStyle = q; c.lineWidth = z; c.lineCap = c.lineJoin = "round"; K.forEach((l) => { c.beginPath(); l.forEach(([u, v], i) => (i ? c.lineTo : c.moveTo).call(c, x + u * w + o, y + v * h + o)); c.stroke(); }); } }
  c.restore();
}
// kind of each brick; the second map is how far it has cracked; "." has gone
const WALL = ["333144133", "112333211", "131111131", "211141112", "3131.1313", "12.....21", "1.......1", ".1.....1."], HIT = ["100020001", "000100000", "000000000", "000000000", "100000001", "000000020", "000000000", "000000000"];
function ball(c, x, y, dx, dy, col, w = 6) { c.save(); const L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, g = c.createLinearGradient(x, y, x + dx, y + dy); g.addColorStop(0, css(col, 1)); g.addColorStop(0.5, css(col, 0.6)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x + nx * w, y + ny * w); c.lineTo(x + dx, y + dy); c.lineTo(x - nx * w, y - ny * w); c.fill(); const h = c.createLinearGradient(x, y, x + dx * 0.6, y + dy * 0.6); h.addColorStop(0, "#FFFFFF"); h.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = h; c.beginPath(); c.moveTo(x + nx * w * 0.36, y + ny * w * 0.36); c.lineTo(x + dx * 0.6, y + dy * 0.6); c.lineTo(x - nx * w * 0.36, y - ny * w * 0.36); c.fill(); c.restore(); glow(c, x, y, 36, col, 1); const b = c.createRadialGradient(x - 2, y - 2.4, 0, x, y, 6.8); b.addColorStop(0, "#FFFFFF"); b.addColorStop(0.3, css(mix(col, "#FFFFFF", 0.8))); b.addColorStop(1, col); c.fillStyle = b; c.beginPath(); c.arc(x, y, 6.4, 0, TAU); c.fill(); c.strokeStyle = "#FFFFFF"; c.lineWidth = 1.4; c.stroke(); }
const HEART = ["011000110", "111101111", "111111111", "111111111", "011111110", "001111100", "000111000", "000010000"];
function orb(c, x, y, col, r = 5) { c.fillStyle = "#0A0626"; c.beginPath(); c.arc(x, y, r + 2.4, 0, TAU); c.fill(); const g = c.createRadialGradient(x - 1.6, y - 1.8, 0, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.4, css(mix(col, "#FFFFFF", 0.4))); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
/** Codex's striped trapezium, whole or snapped in two. */
function paddle(c, x, y, { col = CY, orbs = [GD, CY, CY], broken = 0 } = {}) {
  const w = 80, h = 13, n = 6, half = (t) => lerp(w / 2 - 10, w / 2, t); if (!broken) { glow(c, x, y, 118, col, 0.62); glow(c, x, y + 12, 90, col, 0.55, 0.26); }
  const bars = (l, r) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = half(t), yy = -h / 2 + (i * h) / n, z = [3, -2, 4, -3, 2, -1][i], p = l ? -a : z + 1, q = r ? a : z - 1; c.fillStyle = i === 0 || i === n - 1 ? "#FFFFFF" : i % 2 ? col : css(mix(col, "#0A3A8E", 0.42)); c.fillRect(p, yy, q - p, h / n + 0.4); if (i && i < n - 1) { c.fillStyle = "#FFFFFF"; if (l) c.fillRect(-a, yy, 2.4, h / n + 0.4); if (r) c.fillRect(a - 2.4, yy, 2.4, h / n + 0.4); } } };
  const put = (dx, dy, rot, l, r) => { c.save(); c.translate(x + dx, y + dy); c.rotate(rot); bars(l, r); c.restore(); }; if (broken) { put(-8 * broken, 3 * broken, -0.2 * broken, 1, 0); put(9 * broken, 5 * broken, 0.26 * broken, 0, 1); } else put(0, 0, 0, 1, 1);
  orbs.forEach((o, i) =>K.orb(c, x + (i - 1) * 13, y, o)); if (orbs[0] === GD) flare(c, x - 13, y, 12, GD, 0.6);
}
function power(c, x, y) { const w = 44, h = 29; glow(c, x, y, 82, GD, 0.85); c.fillStyle = "#100C2A"; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 6); c.fill(); neon(c, (p) => p.roundRect(x - w / 2, y - h / 2, w, h, 6), GD, 3); for (const [a, b] of [[0, -6], [-9, 6], [9, 6]]) { c.fillStyle = "#FFF6CF"; c.beginPath(); c.arc(x + a, y + b, 6.4, 0, TAU); c.fill(); const g = c.createRadialGradient(x + a - 1, y + b - 2, 0, x + a, y + b, 5.4); g.addColorStop(0, "#FFF3A0"); g.addColorStop(1, "#FFB01E"); c.fillStyle = g; c.beginPath(); c.arc(x + a, y + b, 4.7, 0, TAU); c.fill(); } }
const hearts = (c, n) => { for (let k = 0; k < 3; k++) { const X = 12 + k * 20.4, Y = 14; if (k < n) glow(c, X + 8, Y + 7, 19, "#FF3B8C", 0.7); HEART.forEach((r, j) => [...r].forEach((b, i) => { if (b === "1") { c.fillStyle = k < n ? css(i < 3 && j < 2 ? "#FFE4EE" : mix("#FF5A98", "#D01A5E", j / 8)) : "rgba(120,90,140,.36)"; c.fillRect(X + i * 1.8, Y + j * 1.8, 1.8, 1.8); } })); } };
const FULL = ["333144133", "112333211", "131111131", "211141112", "313111313", "121111121", "111313111", "112111211", "111111111"], NO = WALL.map(() => "000000000").concat("000000000");
/** The wall; `dark(j)`: which rows have gone out. */
const wall = (c, W, M = WALL, C = HIT, dark = () => false) => { const bw = (W - 2 * X0) / 9; for (const halo of [1, 0]) M.forEach((r, j) => [...r].forEach((m, i) => m !== "." && K.brick(c, X0 + i * bw + 0.8, TOP + j * PITCH, bw - 1.6, BH, ROW[j], Number(m), halo ? "halo" : Number(C[j][i]), dark(j) ? 0 : 1))); };
/** The last brick, twenty times life: the gold one, gold light coming out through its cracks. */
function last(c, x, y) { c.save(); c.translate(x, y); c.scale(2.8, 2.8); K.brick(c, -20, -10.5, 40, 21, GD, 4, 2); c.restore(); neon(c, (p) => { for (const l of [[[0.54, 0], [0.42, 0.34], [0.56, 0.48], [0.38, 0.72], [0.48, 1]], [[0.56, 0.48], [0.66, 0.34], [0.82, 0.66], [1, 0.52]], [[0.42, 0.34], [0.2, 0.5], [0, 0.4]], [[0.38, 0.72], [0.16, 1]]]) l.forEach(([u, v], i) => (i ? p.lineTo : p.moveTo).call(p, x + (u - 0.5) * 110, y + (v - 0.5) * 57)); }, "#FFE58A", 3.2); }
const shard = (c, W, H, L) => L.forEach(([px, py, r, k, z]) => piece(c, px, py, r, chunk[k].map(([p, q]) => [p * z, q * z]), "#FFC02E", { depth: 11, lit: "#FFFBE0", dark: "#6A3A04" }));
/** The parts round 3 swaps for its own; round 2 uses these. */
const K = { brick, power, ball, orb, shard, stars: null, low: 42 };
export { K };
export const scenes = {
  start(c, W, H) { field(c, W, H); wall(c, W, FULL, NO); hearts(c, 3); K.ball(c, W / 2, H - K.low - 14, 0, 1, CY); paddle(c, W / 2, H - K.low, { orbs: [] }); bloom(c, 8, 0.27); },
  mid(c, W, H) {
    field(c, W, H); const x = W / 2, y = TOP + 4 * PITCH + 1;
    hearts(c, 3); wall(c, W);
    // the hit: Codex's rings and level flares, over the colour of the row that broke
    glow(c, x, y + 24, 150, "#2FD890", 0.4); glow(c, x, y + 50, 108, "#5A5CFF", 0.62); glow(c, x, y, 46, GD, 0.5); shock(c, x, y + 26, 87, CY, 2.6, 0.8); shock(c, x, y + 26, 79, CY, 1, 0.35); shock(c, x, y + 52, 36, "#B96CFF", 2.6, 0.85); shock(c, x, y + 40, 28, "#5AC8FF", 2, 0.6); for (const [d, l, a] of [[0, 56, 0.9], [10, 70, 0.7], [32, 62, 0.6], [54, 52, 0.5]]) glow(c, x, y + d, l, "#FFFFFF", a, 0.035);
    K.ball(c, x, y, 0, H * 0.4, GD, 8); K.ball(c, W * 0.735, H * 0.754, -42, 78, CY); K.power(c, W * 0.215, H * 0.6); paddle(c, x, H - K.low); bloom(c, 8, 0.27);
  },
  // Slow motion: the ball is inside the last brick and gold light is coming out through every crack.
  win1(c, W, H) {
    field(c, W, H, { tint: "#8A5A1E" }); hearts(c, 2); climbRails(c, W, H, 0.3); const x = W * 0.5, y = H * 0.36; glow(c, x, y, 210, "#FFB01E", 0.5); shock(c, x, y, 96, GD, 2.4, 0.5);
    c.save(); c.globalCompositeOperation = "lighter"; for (const [a, l, q] of [[-2.5, 190, 0.1], [-1.9, 230, 0.07], [-1.2, 210, 0.11], [-0.55, 180, 0.08], [0.25, 170, 0.1], [2.8, 180, 0.09]]) { const g = c.createRadialGradient(x, y, 10, x, y, l); g.addColorStop(0, "rgba(255,240,180,.9)"); g.addColorStop(0.35, "rgba(255,200,80,.42)"); g.addColorStop(0.7, "rgba(255,170,30,.08)"); g.addColorStop(1, "rgba(255,170,30,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - q) * l, y + Math.sin(a - q) * l); c.lineTo(x + Math.cos(a + q) * l, y + Math.sin(a + q) * l); c.fill(); } c.restore();
    for (let i = 6; i > 0; i--) { c.globalAlpha = 0.5 * (1 - i / 7); K.ball(c, x - i * 5, y + 34 + i * 30, -8, 60, CY); } c.globalAlpha = 1; last(c, x, y); c.save(); c.translate(x, y + 33); c.scale(1.7, 1.7); K.ball(c, 0, 0, -14, 66, CY); c.restore(); paddle(c, W * 0.42, H - K.low); bloom(c, 10, 0.4);
  },
  // The shockwave, and the last brick in five big pieces.
  win2(c, W, H) {
    field(c, W, H, { tint: "#C8841E" }); climbRails(c, W, H, 0.84); hearts(c, 2); const x = W * 0.5, y = H * 0.36; glow(c, x, y, 330, "#FFB01E", 0.9); glow(c, x, y, 110, "#FFFFFF", 1); shock(c, x, y, 172, GD, 7); shock(c, x, y, 150, "#FFFFFF", 2, 0.5); shock(c, x, y, 246, CY, 3, 0.6); shock(c, x, y, 84, "#FFF3C0", 5, 0.9); shock(c, x, y + 20, 116, "#B96CFF", 2.6, 0.6);
    const P = [[-2.65, 118, -0.7, 0, 2.3], [-0.75, 126, 0.55, 1, 2.2], [0.55, 112, 1.1, 2, 2.1], [2.3, 122, -0.35, 3, 2.35], [-1.65, 104, 0.2, 2, 1.9]]; for (const [a, d] of P) trail(c, x + Math.cos(a) * 26, y + Math.sin(a) * 26, x + Math.cos(a) * d, y + Math.sin(a) * d, 44, "#FFC24A", 0.6); K.shard(c, W, H, P.map(([a, d, r, k, z]) => [x + Math.cos(a) * d, y + Math.sin(a) * d, r, k, z])); paddle(c, W * 0.42, H - K.low, { col: GD, orbs: [GD, GD, GD] }); bloom(c, 12, 0.48);
  },
  win3(c, W, H) {
    field(c, W, H, { rail: GD, tint: "#C8841E" }); hearts(c, 2); const x = W * 0.5, y = H * 0.36; glow(c, x, y, 380, "#FFA81E", 0.8); shock(c, x, y, Math.min(W * 0.78, 320), GD, 4, 0.5); K.shard(c, W, H, [[0.13, 0.16, -1.1, 0, 2.2], [0.88, 0.2, 0.9, 1, 2.1], [0.86, 0.63, 1.6, 2, 2], [0.15, 0.72, -0.8, 3, 2.2]].map(([u, v, ...r]) => [u * W, v * H, ...r]));
    paddle(c, W * 0.42, H - K.low, { col: GD, orbs: [GD, GD, GD] }); edgeLight(c, W, H, "#FFA81E", 0.3); bloom(c, 10, 0.42); banked(c, W, H, [], true);
  },
  // The last ball has gone past: the paddle takes the crack.
  loss1(c, W, H) {
    field(c, W, H, { rail: RD, tint: "#5A1E5A" }); wall(c, W, WALL, HIT, (j) => j < 1); hearts(c, 0); const x = W * 0.42, y = H - K.low; K.ball(c, W * 0.7, H - 8, -60, -170, RD, 7); glow(c, W * 0.7, H, 120, RD, 0.9); glow(c, x, y, 110, RD, 0.7); paddle(c, x, y, { orbs: [] });
    neon(c, (p) => { p.moveTo(x - 1, y - 10); p.lineTo(x + 5, y - 3); p.lineTo(x - 5, y + 2); p.lineTo(x + 3, y + 10); p.moveTo(x + 5, y - 3); p.lineTo(x + 20, y + 3); p.moveTo(x - 5, y + 2); p.lineTo(x - 21, y - 2); }, RD, 3); bloom(c, 9, 0.36);
  },
  loss2(c, W, H) { field(c, W, H, { rail: RD, tint: "#6A1430" }); wall(c, W, WALL, HIT, (j) => j < 5); hearts(c, 0); const x = W * 0.42, y = H - K.low - 16; glow(c, x, y, 190, RD, 0.9); glow(c, x, y + 4, 50, "#FFFFFF", 0.9); shock(c, x, y, 78, RD, 4, 0.9); paddle(c, x, y, { broken: 1.7, col: "#FF7A8E", orbs: [] }); bloom(c, 10, 0.42); },
  loss3(c, W, H) { field(c, W, H, { rail: RD, tint: "#8A1434" }); wall(c, W, WALL, HIT, () => true); hearts(c, 0); const x = W * 0.42, y = H - K.low - 4; glow(c, x, y, 150, RD, 0.6); paddle(c, x, y, { broken: 2.1, col: "#D8506A", orbs: [] }); edgeLight(c, W, H, RD, 0.34); bloom(c, 9, 0.38); banked(c, W, H, [], false, H * 0.56); },
};
