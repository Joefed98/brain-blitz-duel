// Breaker: the signed-off round-4 screen, drawn to that standard. Hits read from material and cracks alone.
import { TAU, banked, bloom, clamp, css, edgeLight, glow, hash, lerp, mix, neon, piece, rng, shock, flare, stars, trail } from "./kit.js";
const ROW = ["#FF3158", "#FF6A2B", "#FFB01E", "#7BE03A", "#17D7A0", "#2CB7FF", "#6A74FF", "#B45CFF", "#FF4FB8"], CY = "#36E2F5", GD = "#FFD23A", RD = "#FF3B5C";
const BW = (W) => (W - 18) / 9, BH = 27;
const bx = (W, i) => 9 + i * BW(W), by = (j) => 34 + j * BH;

function field(c, W, H, { rail = CY, tint = "#2A3BFF" } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0E0B3A"); g.addColorStop(0.45, "#090B30"); g.addColorStop(1, "#04051A"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  glow(c, W * 0.5, H * 0.18, W * 1.0, tint, 0.26); glow(c, W * 0.12, H * 0.62, W * 0.6, "#8A2AE0", 0.2); glow(c, W * 0.95, H * 0.76, W * 0.55, "#0FA3C8", 0.2);
  // one grid, running away under the wall
  const hy = by(9) + 6; c.save(); c.beginPath(); c.rect(0, hy, W, H - hy); c.clip();
  for (let i = -12; i <= 12; i++) { const q = c.createLinearGradient(0, hy, 0, H); q.addColorStop(0, "rgba(90,110,255,0)"); q.addColorStop(0.3, "rgba(90,110,255,.2)"); q.addColorStop(1, "rgba(90,130,255,.36)"); c.strokeStyle = q; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2 + i * 17, hy); c.lineTo(W / 2 + i * 56, H); c.stroke(); }
  for (let k = 1; k < 13; k++) { const y = hy + (H - hy) * (k / 13) ** 1.6; c.strokeStyle = `rgba(90,120,255,${0.06 + 0.22 * (k / 13)})`; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore();
  stars(c, W, H, 90, 17, undefined, 0.75);
  neon(c, (p) => { p.moveTo(4, -5); p.lineTo(4, H + 5); p.moveTo(W - 4, -5); p.lineTo(W - 4, H + 5); }, rail, 3);
}
/** Gold light climbing both rails from the floor, as far as `k` of the way up. */
function climbRails(c, W, H, k) { const y = H * (1 - k); neon(c, (p) => { for (const x of [4, W - 4]) { p.moveTo(x, H + 5); p.lineTo(x, y); } }, GD, 4.4); for (const x of [4, W - 4]) { for (let q = y; q < H; q += 90) glow(c, x, q, 70, GD, 0.4); flare(c, x, y, 40, GD); } }
const CRACKS = [[[0.5, 0], [0.44, 0.34], [0.6, 0.52], [0.52, 1]], [[0.44, 0.34], [0.2, 0.55], [0.12, 0.95]], [[0.6, 0.52], [0.82, 0.4], [1, 0.62]], [[0.2, 0.55], [0, 0.4]], [[0.82, 0.4], [0.88, 0]]];
/** m: glass 1 · steel 2 · heavy 3 · gold 4. hits: how far the cracks have run. */
function brick(c, x, y, w, h, col, m, hits = 0, { dark = 0, seed = 0, lit = 0 } = {}) {
  const p = 1.3, X = x + p, Y = y + p, w1 = w - 2 * p, h1 = h - 2 * p, r = 3.2, box = () => { c.beginPath(); c.roundRect(X, Y, w1, h1, r); };
  if (dark >= 0.95) { // gone out: an empty shell, its colour only a thin line
    const g = c.createLinearGradient(0, Y, 0, Y + h1); g.addColorStop(0, "rgba(30,24,58,.72)"); g.addColorStop(1, "rgba(10,7,26,.72)"); box(); c.fillStyle = g; c.fill(); c.strokeStyle = css(mix(m === 4 ? GD : col, "#6A6690", 0.35), 0.62); c.lineWidth = 1.3; c.stroke(); return;
  }
  c.save(); if (!dark) glow(c, x + w / 2, y + h / 2, w * 0.95, m === 4 ? "#FFB01E" : col, m === 4 ? 0.62 : 0.26 + lit, 0.8);
  const lg = (...s) => { const g = c.createLinearGradient(0, Y, 0, Y + h1); s.forEach(([k, q]) => g.addColorStop(k, css(q))); return g; }, D = (q) => mix(q, "#0A0716", 0.8 * dark);
  box(); c.fillStyle = m === 4 ? lg([0, D("#FFF9D8")], [0.2, D("#FFE16A")], [0.52, D("#F7A81C")], [0.56, D("#C8740E")], [1, D("#FFCB4A")]) : m === 3 ? lg([0, D("#6A6C94")], [0.14, D("#2E3052")], [0.6, D("#14142C")], [1, D("#34365C")]) : m === 2 ? lg([0, D("#FFFFFF")], [0.16, D("#C6D2EE")], [0.5, D("#8595C2")], [0.54, D("#58668F")], [1, D("#A9B8DE")]) : lg([0, D(mix(col, "#FFFFFF", 0.72))], [0.16, D(mix(col, "#FFFFFF", 0.2))], [0.5, D(col)], [0.54, D(mix(col, "#0A0420", 0.24))], [1, D(mix(col, "#0A0420", 0.44))]);
  c.fill(); c.save(); box(); c.clip();
  if (m === 1) { c.fillStyle = `rgba(255,255,255,${0.24 * (1 - dark)})`; c.beginPath(); c.moveTo(X + w1 * 0.1, Y); c.lineTo(X + w1 * 0.36, Y); c.lineTo(X + w1 * 0.22, Y + h1); c.lineTo(X - w1 * 0.04, Y + h1); c.fill(); }
  if (m === 2) { // a colour window riveted in steel
    const ix = X + 6, iy = Y + 5.5, iw = w1 - 12, ih = h1 - 11, g = c.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, css(D(mix(col, "#FFFFFF", 0.5)))); g.addColorStop(1, css(D(mix(col, "#0A0420", 0.2)))); c.fillStyle = css("#1B2140", 0.9); c.fillRect(ix - 1.4, iy - 1.4, iw + 2.8, ih + 2.8); c.fillStyle = g; c.fillRect(ix, iy, iw, ih); c.fillStyle = `rgba(255,255,255,${0.6 * (1 - dark)})`; c.fillRect(ix + 2, iy + 1.4, iw * 0.4, 1.4);
  }
  if (m === 3) { // armour: two thick plates with a burning slot between them
    c.fillStyle = css(D("#0A0A1C")); c.fillRect(X, Y + h1 * 0.36, w1, h1 * 0.28); const g = c.createLinearGradient(X, 0, X + w1, 0); g.addColorStop(0, css(D(col), 0.35)); g.addColorStop(0.5, css(D(mix(col, "#FFFFFF", 0.45)))); g.addColorStop(1, css(D(col), 0.35)); c.fillStyle = g; c.fillRect(X + 4, Y + h1 * 0.43, w1 - 8, h1 * 0.14);
    for (const [u, v] of [[0.1, 0.18], [0.9, 0.18], [0.1, 0.82], [0.9, 0.82]]) { c.fillStyle = css(D("#C9D2F4")); c.beginPath(); c.arc(X + w1 * u, Y + h1 * v, 1.5, 0, TAU); c.fill(); }
  }
  if (m === 4) { c.fillStyle = `rgba(255,255,255,${0.75 * (1 - dark)})`; c.beginPath(); c.moveTo(X + w1 * 0.58, Y); c.lineTo(X + w1 * 0.76, Y); c.lineTo(X + w1 * 0.6, Y + h1); c.lineTo(X + w1 * 0.42, Y + h1); c.fill(); c.strokeStyle = css(D("#8A4E0A"), 0.7); c.lineWidth = 1.2; c.strokeRect(X + 5, Y + 4.5, w1 - 10, h1 - 9); }
  if (hits) { const flip = hash(seed, 3, 1) > 0.5; CRACKS.slice(0, hits === 1 ? 2 : hits === 2 ? 4 : 5).forEach((q) => { const path = (o) => { c.beginPath(); q.forEach(([u, v], i) => { const a = X + (flip ? 1 - u : u) * w1 + o, b = Y + v * h1 + o; i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); }; c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.2; path(1.1); c.strokeStyle = "#05030F"; c.lineWidth = 2.5; path(0); }); }
  c.restore(); box(); c.strokeStyle = m === 4 ? css(D("#FFF6C8"), 0.95) : css(D(mix(col, "#FFFFFF", 0.55)), 0.85); c.lineWidth = 1.1; c.stroke();
  c.restore();
}
const WALL = ["322242223", "111211121", "212141212", "111111111", "131212131", "111111111", "121141121", "111111111", "111111111"];
function wall(c, W, { gone = () => false, hits = () => 0, dark = () => 0 } = {}) { WALL.forEach((r, j) => [...r].forEach((m, i) => { if (!gone(i, j)) brick(c, bx(W, i), by(j), BW(W), BH, ROW[j], Number(m), Math.min(Number(m) - 1, hits(i, j)), { seed: i * 31 + j * 7, dark: dark(i, j) }); })); }

/** Today's trapezium paddle: the lights set in it are the stored powers. */
function paddle(c, x, y, { w = 88, lights = [], col = CY, broken = 0 } = {}) {
  const h = 17, half = (s, cx, cy, rot) => {
    c.save(); c.translate(cx, cy); c.rotate(rot);
    const pts = s === 0 ? [[-w / 2 + 12, -h / 2], [w / 2 - 12, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] : s < 0 ? [[-w / 2 + 12, -h / 2], [-3, -h / 2], [4, -1], [-5, 3], [2, h / 2], [-w / 2, h / 2]] : [[3, -h / 2], [w / 2 - 12, -h / 2], [w / 2, h / 2], [7, h / 2], [1, 3], [10, -1]];
    const path = (k) => { k.moveTo(...pts[0]); pts.slice(1).forEach((p) => k.lineTo(...p)); k.closePath(); };
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, css(mix(col, "#FFFFFF", 0.65))); g.addColorStop(0.2, css(mix(col, "#122048", 0.45))); g.addColorStop(1, css(mix(col, "#060A24", 0.82))); c.fillStyle = g; c.beginPath(); path(c); c.fill();
    neon(c, path, col, 2.2, { cap: "round" });
    c.fillStyle = "rgba(255,255,255,.95)"; const a = Math.min(...pts.filter((p) => p[1] < 0).map((p) => p[0])), b = Math.max(...pts.filter((p) => p[1] === -h / 2).map((p) => p[0])); c.fillRect(a + 2, -h / 2 + 0.6, b - a - 4, 1.8);
    c.restore();
  };
  if (!broken) { glow(c, x, y, 82, col, 0.6, 0.6); half(0, x, y, 0); } else { half(-1, x - 7 * broken, y + 3 * broken, -0.2 * broken); half(1, x + 9 * broken, y + 5 * broken, 0.26 * broken); }
  lights.forEach((l, i) => { const lx = x + (i - (lights.length - 1) / 2) * 20; glow(c, lx, y + 1.5, 19, l, 0.95); c.fillStyle = "#05061C"; c.beginPath(); c.arc(lx, y + 1.5, 5.6, 0, TAU); c.fill(); const g = c.createRadialGradient(lx - 1.4, y, 0, lx, y + 1.5, 4.8); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.45, css(mix(l, "#FFFFFF", 0.35))); g.addColorStop(1, l); c.fillStyle = g; c.beginPath(); c.arc(lx, y + 1.5, 4.6, 0, TAU); c.fill(); });
}
function ball(c, x, y, { vx = 0, vy = 0, col = CY, r = 7.5 } = {}) { if (vx || vy) { trail(c, x - vx, y - vy, x, y, r * 2.1, col, 0.85); trail(c, x - vx * 0.55, y - vy * 0.55, x, y, r, "#FFFFFF", 0.8); } glow(c, x, y, r * 4.6, col, 0.95); const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.5, css(mix(col, "#FFFFFF", 0.75))); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
const HEART = ["011000110", "111101111", "111111111", "111111111", "011111110", "001111100", "000111000", "000010000"];
function hearts(c, n, lit) { for (let k = 0; k < n; k++) { const on = k < lit, x = 13 + k * 25, y = 10; if (on) glow(c, x + 9, y + 8, 21, "#FF3B7C", 0.65); HEART.forEach((r, j) => [...r].forEach((b, i) => { if (b === "0") return; c.fillStyle = on ? css(j < 1 ? "#FF9AC0" : i < 3 && j < 3 ? "#FFC4DA" : mix("#FF4F8C", "#C01254", j / 8)) : "rgba(120,90,140,.34)"; c.fillRect(x + i * 2, y + j * 2, 2, 2); })); } }
/** A big falling power: a glowing capsule carrying its picture. */
function capsule(c, x, y, col, kind) {
  glow(c, x, y, 78, col, 0.6); trail(c, x, y - 92, x, y, 34, col, 0.5);
  c.fillStyle = "#080A26"; c.beginPath(); c.roundRect(x - 27, y - 16, 54, 32, 16); c.fill(); const g = c.createLinearGradient(0, y - 16, 0, y + 16); g.addColorStop(0, css(mix(col, "#FFFFFF", 0.3), 0.5)); g.addColorStop(0.4, css(col, 0.08)); g.addColorStop(1, css(col, 0.34)); c.fillStyle = g; c.fill(); neon(c, (p) => p.roundRect(x - 27, y - 16, 54, 32, 16), col, 2.6);
  if (kind === "triple") for (const [dx, dy] of [[-13, 4], [0, -5], [13, 4]]) { c.fillStyle = "#05061C"; c.beginPath(); c.arc(x + dx, y + dy, 7.4, 0, TAU); c.fill(); c.fillStyle = "#FFFDF0"; c.beginPath(); c.arc(x + dx, y + dy, 5.2, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 1.6; c.stroke(); }
  if (kind === "laser") neon(c, (p) => { p.moveTo(x - 8, y + 8); p.lineTo(x - 8, y - 8); p.moveTo(x + 8, y + 8); p.lineTo(x + 8, y - 8); }, "#FF3B7C", 4);
}
const chunk = [[[-19, -10], [9, -11], [17, 2], [6, 11], [-15, 9]], [[-13, -11], [15, -8], [18, 9], [-4, 12], [-17, 3]], [[-16, -8], [2, -13], [16, -4], [11, 11], [-12, 10]], [[-10, -10], [13, -11], [15, 7], [2, 11], [-16, 6]]];
function gone(i, j) { return j > 7 || (j === 7 && i > 1 && i !== 6) || (j === 6 && i > 2 && i < 6) || (j === 5 && (i === 3 || i === 4)) || (j === 4 && i === 4); }

export const scenes = {
  start(c, W, H) { field(c, W, H); wall(c, W); hearts(c, 3, 3); const y = H - 42; paddle(c, W / 2, y); ball(c, W / 2, y - 17); bloom(c, 8, 0.45); },
  mid(c, W, H) {
    field(c, W, H); wall(c, W, { gone, hits: (i, j) => (hash(i, j, 5) > 0.42 && j > 1 ? 2 : hash(i, j, 9) > 0.55 ? 1 : 0) }); hearts(c, 3, 2);
    const x = bx(W, 4) + BW(W) * 0.4, y = by(5) + 4; glow(c, x, y, 130, ROW[5], 0.75); shock(c, x, y, 42, "#BFF2FF", 3, 0.95); for (const [dx, dy, r, k] of [[-40, 28, -0.5, 0], [42, 36, 0.6, 1], [10, 58, 0.2, 3]]) { trail(c, x, y, x + dx, y + dy, 16, ROW[5], 0.5); piece(c, x + dx, y + dy, r, chunk[k].map(([a, b]) => [a * 0.72, b * 0.72]), ROW[5], { depth: 4 }); }
    ball(c, x, y, { vx: 34, vy: -170 }); ball(c, W * 0.8, H * 0.68, { vx: 44, vy: 120, col: "#FF6ADF" });
    capsule(c, W * 0.24, H * 0.62, GD, "triple"); paddle(c, W * 0.42, H - 42, { lights: ["#FF3B7C", "#4BFF7A", GD] }); bloom(c, 8, 0.47);
  },
  // Slow motion: the ball is inside the last brick and gold light is coming out through every crack.
  win1(c, W, H) {
    field(c, W, H, { tint: "#8A5A1E" }); hearts(c, 3, 2); const x = W * 0.5, y = H * 0.36, w = 112, h = 62; glow(c, x, y, 210, "#FFB01E", 0.5); climbRails(c, W, H, 0.3);
    for (let i = 7; i > 0; i--) { c.globalAlpha = 0.5 * (1 - i / 8); ball(c, x - 9 - i * 7.5, y + 24 + i * 27, { r: 12 - i * 0.7 }); } c.globalAlpha = 1;
    // rays through the cracks
    c.save(); c.globalCompositeOperation = "lighter"; for (const [a, L, q] of [[-2.5, 190, 0.1], [-1.9, 230, 0.07], [-1.2, 210, 0.11], [-0.55, 180, 0.08], [0.25, 170, 0.1], [2.8, 180, 0.09]]) { const g = c.createRadialGradient(x, y, 10, x, y, L); g.addColorStop(0, "rgba(255,240,180,.9)"); g.addColorStop(0.35, "rgba(255,200,80,.42)"); g.addColorStop(0.7, "rgba(255,170,30,.08)"); g.addColorStop(1, "rgba(255,170,30,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - q) * L, y + Math.sin(a - q) * L); c.lineTo(x + Math.cos(a + q) * L, y + Math.sin(a + q) * L); c.fill(); } c.restore();
    brick(c, x - w / 2, y - h / 2, w, h, GD, 4, 3, { seed: 2 });
    c.save(); c.beginPath(); c.roundRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, 4); c.clip(); CRACKS.forEach((q) => neon(c, (p) => q.forEach(([u, v], i) => (i ? p.lineTo : p.moveTo).call(p, x + (hash(2, 3, 1) > 0.5 ? 0.5 - u : u - 0.5) * (w - 3), y + (v - 0.5) * (h - 3))), "#FFE58A", 3.4)); c.restore();
    ball(c, x - 9, y + 33, { r: 12 }); glow(c, x - 8, y + 26, 34, "#FFFFFF", 0.7); paddle(c, W * 0.42, H - 42, { lights: [GD] }); bloom(c, 10, 0.55);
  },
  // The shockwave, and the last brick in five big pieces.
  win2(c, W, H) {
    field(c, W, H, { tint: "#C8841E" }); climbRails(c, W, H, 0.84); hearts(c, 3, 2); const x = W * 0.5, y = H * 0.36; glow(c, x, y, 330, "#FFB01E", 0.95); glow(c, x, y, 120, "#FFFFFF", 1);
    shock(c, x, y, 172, GD, 7); shock(c, x, y, 150, "#FFFFFF", 2, 0.5); shock(c, x, y, 246, CY, 3, 0.6); shock(c, x, y, 84, "#FFF3C0", 5, 0.9);
    for (const [a, d, r, k, z] of [[-2.65, 118, -0.7, 0, 2.3], [-0.75, 126, 0.55, 1, 2.2], [0.55, 112, 1.1, 2, 2.1], [2.3, 122, -0.35, 3, 2.35], [-1.65, 104, 0.2, 2, 1.9]]) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; trail(c, x + Math.cos(a) * 26, y + Math.sin(a) * 26, px, py, 44, "#FFC24A", 0.6); piece(c, px, py, r, chunk[k].map(([p, q]) => [p * z, q * z]), "#FFC02E", { depth: 11, lit: "#FFFBE0", dark: "#6A3A04" }); }
    paddle(c, W * 0.42, H - 42, { col: GD, lights: [GD] }); bloom(c, 12, 0.6);
  },
  win3(c, W, H) {
    field(c, W, H, { rail: GD, tint: "#C8841E" }); hearts(c, 3, 2); const x = W * 0.5, y = H * 0.36; glow(c, x, y, 380, "#FFA81E", 0.8); shock(c, x, y, Math.min(W * 0.78, 320), GD, 4, 0.5);
    for (const [px, py, r, k, z] of [[0.13, 0.16, -1.1, 0, 2.2], [0.88, 0.2, 0.9, 1, 2.1], [0.86, 0.63, 1.6, 2, 2], [0.15, 0.72, -0.8, 3, 2.2]]) piece(c, W * px, H * py, r, chunk[k].map(([p, q]) => [p * z, q * z]), "#FFC02E", { depth: 11, lit: "#FFFBE0", dark: "#6A3A04" });
    paddle(c, W * 0.42, H - 42, { col: GD, lights: [GD] }); edgeLight(c, W, H, "#FFA81E", 0.3); bloom(c, 10, 0.5); banked(c, W, H, [], true);
  },
  // The last ball has gone past: the paddle takes the crack.
  loss1(c, W, H) {
    field(c, W, H, { rail: RD, tint: "#5A1E5A" }); wall(c, W, { gone, hits: (i, j) => (hash(i, j, 5) > 0.42 ? 2 : 0), dark: (i, j) => (j < 1 ? 1 : j < 2 ? 0.6 : 0) }); hearts(c, 3, 0);
    const x = W * 0.42, y = H - 42; ball(c, W * 0.7, H - 8, { vx: 60, vy: 170, col: RD }); glow(c, W * 0.7, H, 120, RD, 0.9); glow(c, x, y, 110, RD, 0.8); paddle(c, x, y, { lights: [] });
    neon(c, (p) => { p.moveTo(x - 1, y - 11); p.lineTo(x + 5, y - 3); p.lineTo(x - 5, y + 2); p.lineTo(x + 3, y + 11); p.moveTo(x + 5, y - 3); p.lineTo(x + 20, y + 3); p.moveTo(x - 5, y + 2); p.lineTo(x - 21, y - 2); }, RD, 3); bloom(c, 9, 0.5);
  },
  loss2(c, W, H) {
    field(c, W, H, { rail: RD, tint: "#6A1430" }); wall(c, W, { gone, hits: (i, j) => (hash(i, j, 5) > 0.42 ? 2 : 0), dark: (i, j) => (j < 5 ? 1 : j < 6 ? 0.6 : 0) }); hearts(c, 3, 0);
    const x = W * 0.42, y = H - 58; glow(c, x, y, 190, RD, 0.95); glow(c, x, y + 4, 52, "#FFFFFF", 0.9); shock(c, x, y, 78, RD, 4, 0.9); paddle(c, x, y, { broken: 1.7, col: "#FF7A8E" }); bloom(c, 10, 0.55);
  },
  loss3(c, W, H) {
    field(c, W, H, { rail: RD, tint: "#8A1434" }); wall(c, W, { gone, hits: (i, j) => (hash(i, j, 5) > 0.42 ? 2 : 0), dark: () => 1 }); hearts(c, 3, 0);
    const x = W * 0.42, y = H - 46; glow(c, x, y, 150, RD, 0.6); paddle(c, x, y, { broken: 2.1, col: "#D8506A" }); edgeLight(c, W, H, RD, 0.34); bloom(c, 9, 0.45); banked(c, W, H, [], false, H * 0.56);
  },
};

// Shared with round 2.
export { climbRails, chunk, CRACKS };
