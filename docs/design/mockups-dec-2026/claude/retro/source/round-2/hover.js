// Hover, round 2: Codex's deep violet space, round 1's ship drawn smooth, and Joe's arrow gate, whose mark says how to fly it.
import { TAU, bloom, clamp, css, cv, fbm, glow, lerp, mix, neon, rng, shock } from "../kit.js";
import { CY, GD, HALF, K, MG, OR, gateA, goldEnd, saucerVec, scenes as R1 } from "../hover.js";

function space(c, W, H, { warm = null } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#010208"); g.addColorStop(0.42, "#050618"); g.addColorStop(1, "#040720"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Codex's slow violet clouds: broad, soft and few
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), t = cv(w, h), x = t.getContext("2d"), im = x.createImageData(w, h), f = fbm(58, 5), B = [[0.1, 0.2, 0.46, 0.17, "#4A2A9A"], [0.78, 0.4, 0.62, 0.2, "#7A2F9E"], [0.3, 0.46, 0.7, 0.13, "#2C3A9C"], [0.1, 0.7, 0.5, 0.17, "#6A2A92"], [0.9, 0.8, 0.5, 0.17, "#3A2F9A"]].map((b, i) => (warm ? [b[0], b[1], b[2] * 1.25, b[3] * 1.35, mix(warm, b[4], i % 2 ? 0.45 : 0.15)] : b)), lift = warm ? 0.7 : 0.66;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = 0.35 + 1.25 * clamp(f(i / 34, j / 26) - 0.2); let r = 0, q = 0, b = 0; for (const [u, v, su, sv, col] of B) { const d = ((i / w - u) / su) ** 2 + ((j / h - v) / sv) ** 2, a = Math.exp(-d * 1.5) * n * lift, k = mix(col, col, 0); r += k[0] * a; q += k[1] * a; b += k[2] * a; } const k = (j * w + i) * 4; im.data[k] = r; im.data[k + 1] = q; im.data[k + 2] = b; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H); c.restore();
  // still points of light: nothing in the background is drawn out into a line
  const r = rng(27); for (let i = 0; i < 260; i++) { const m = r(), X = r() * W, Y = r() * H, s = m > 0.95 ? 1.15 : m > 0.7 ? 0.75 : 0.45, col = ["#FFFFFF", "#C9D6FF", "#FFE3B8", "#D9BCFF"][Math.floor(r() * 4)]; c.fillStyle = css(col, 0.35 + 0.6 * r()); c.beginPath(); c.arc(X, Y, s, 0, TAU); c.fill(); if (m > 0.95) glow(c, X, Y, 9, col, 0.6); }
}
const art = {};
/** Joe's A / B: today's live ship in place of the saucer, block for block: shape and colours are drawSaucerBody's own (src/lib/arcade/hover.renderer.ts, disc radius 13.5, 2 px blocks), drawn crisp and lit from the upper left. Like the live ship it leans by a shear, not a turn. */
let LIVE = false, lean = 0;
const block = (dx, dy, R = 13.5) => {
  if (dx * dx + dy * dy > R * R) return null; const dome = dy + R * 0.12, rr = dx * dx + dome * dome, ey = (dy - R * 0.18) / (R * 0.52);
  if (dome < 0 && rr <= (R * 0.66) ** 2) return dx < -R * 0.08 && dx > -R * 0.5 && dome < -R * 0.22 && dome > -R * 0.52 ? "#E9FBFF" : rr > (R * 0.5) ** 2 ? "#2E8FC4" : "#5CD0FF";
  if ((dx / R) ** 2 + ey * ey > 1) return null; return ey > 0.4 ? (Math.floor((dx + R) / 4) % 3 === 0 ? "#FFFFFF" : "#B8901C") : ey < -0.45 ? "#FFF1B0" : ey > 0.1 ? "#E2B32E" : "#FFD84A";
};
function liveShip(c, w) {
  const z = w / 28, b = 2 * z, big = w > 30, at = (i, j) => block((i + 0.5) * 2, (j + 0.5) * 2); c.save(); c.rotate(-lean);
  if (big) { c.strokeStyle = "rgba(255,223,118,.85)"; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 13 * z, 0, TAU); c.stroke(); }
  c.transform(1, Math.tan(lean), 0, 1, 0, 0);
  for (let j = -7; j < 7; j++) for (let i = -7; i < 7; i++) { const q = at(i, j); if (!q) continue; c.fillStyle = css(mix(q, "#3A1A08", big ? clamp((i + 1) / 7) * 0.26 : 0)); c.fillRect(i * b, j * b, b + 0.15, b + 0.15); if (!big) continue;
    if (!at(i, j - 1)) { c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(i * b, j * b, b + 0.15, 0.9); } if (!at(i - 1, j)) { c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(i * b, j * b, 0.8, b); } if (!at(i, j + 1) && q !== "#FFFFFF") { c.fillStyle = "rgba(70,34,4,.6)"; c.fillRect(i * b, (j + 1) * b - 1, b + 0.15, 1); } }
  c.restore();
}
/** Round 1's saucer from its own curves, never through the pixel grid. */
function hull(c, w, dead = false) { if (LIVE) return liveShip(c, w); const k = dead ? "d" : "l"; if (!art[k]) { const t = cv(42 * 12, 27 * 12), x = t.getContext("2d"); x.scale(12, 12); saucerVec(dead)(x); art[k] = t; } c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(art[k], -w / 2, (-w * 27) / 84, w, (w * 27) / 42); }
function ship(c, x, y, { tilt = 0, w = 46, shields = 0, dead = 0, beam = 1, up = 0 } = {}) {
  if (w === 42) w = 46; const z = w / 46; if (!dead) glow(c, x, y, 66 * z, "#FFC24A", 0.5); c.save(); c.translate(x, y); c.rotate(tilt); lean = tilt;
  if (beam) { c.save(); c.globalCompositeOperation = "lighter"; const L = 38 + 46 * up, g = c.createLinearGradient(0, 11, 0, 11 + L); g.addColorStop(0, css("#FFF3C0", 0.85 * beam)); g.addColorStop(0.25, css("#FFC23A", 0.45 * beam)); g.addColorStop(1, css("#FF7A2A", 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-9, 11); c.lineTo(9, 11); c.lineTo(17, 11 + L); c.lineTo(-17, 11 + L); c.fill(); c.fillStyle = css("#FFFFFF", 0.6 * beam); c.beginPath(); c.moveTo(-5.5, 12); c.lineTo(5.5, 12); c.lineTo(0, 12 + L * 0.45); c.fill(); c.restore(); }
  hull(c, w, !!dead); if (!dead && !LIVE) { glow(c, -4 * z, -9 * z, 14, "#8FE8FF", 0.6); for (const k of [-18, -3.6, 10.8]) glow(c, k * z, 4.4 * z, 7, "#FF5AD8", 0.7); }
  for (let i = 0; i < shields; i++) { const r = 32 + i * 5.5; neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, -0.95, 0.95), "#59D8FF", 1.8, { a: 0.95 - i * 0.18 }); if (beam > 0.5) neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, Math.PI - 0.6, Math.PI + 0.6), "#59D8FF", 1.4, { a: 0.55 - i * 0.12, core: null }); } c.restore();
}
function race(c, W, p, col = CY) {
  const x0 = 16, x1 = W - 16, y = 14, x = lerp(x0, x1, p); c.fillStyle = "rgba(4,6,28,.7)"; c.beginPath(); c.roundRect(x0 - 5, y - 5, x1 - x0 + 10, 10, 5); c.fill(); c.strokeStyle = "rgba(170,190,255,.42)"; c.lineWidth = 1; c.stroke();
  if (p > 0.01) neon(c, (k) => { k.moveTo(x0, y); k.lineTo(x, y); }, col, 3); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF"; c.fillRect(x1 - 12 + i * 4, y - 8 + j * 4, 4, 4); } glow(c, x, y, 18, GD, 0.9); c.save(); c.translate(x, y); lean = 0; hull(c, 24); c.restore();
}
/** The third mark: a flat arrow, straight on. */
function level(c, x, y, col, a) { c.lineCap = "round"; c.lineJoin = "round"; for (const [w, al, q] of [[9, 0.2, col], [4.4, 0.95, col], [1.6, 0.85, "#FFFFFF"]]) { c.strokeStyle = css(q, al * a); c.lineWidth = w; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x + 11, y); c.moveTo(x + 4.5, y - 6.4); c.lineTo(x + 11.5, y); c.lineTo(x + 4.5, y + 6.4); c.stroke(); } }
Object.assign(K, { sky: space, saucer: ship, progress: race, streaks: () => {}, still: true, cap: goldEnd, mark: level });
const gate = (c, H, x, top, bot, dir, col, k = 1) => { gateA(c, x, -6, top, dir, col, k, 1, goldEnd); gateA(c, x, bot, H + 6, dir, col, k, 0, goldEnd); };
/** A gate flown the right way: every arrow lights at once, and the light runs down the tube to the boost line. */
function flared(c, W, H, x, top, bot, dir, col) {
  glow(c, x, (top + bot) / 2, 170, col, 0.42); gate(c, H, x, top, bot, dir, col, 0.9); c.save(); c.beginPath(); c.rect(x - HALF, 0, HALF * 2, top); c.rect(x - HALF, bot, HALF * 2, H - bot); c.clip(); c.globalCompositeOperation = "lighter";
  const g = c.createLinearGradient(0, bot, 0, H); g.addColorStop(0, css("#FF9A1E", 0.42)); g.addColorStop(1, css("#FF9A1E", 0.3)); c.fillStyle = g; c.fillRect(x - HALF, bot, HALF * 2, H - bot); const u = c.createLinearGradient(0, top, 0, 0); u.addColorStop(0, css(GD, 0.5)); u.addColorStop(1, css(GD, 0)); c.fillStyle = u; c.fillRect(x - HALF, 0, HALF * 2, top);
  for (const [e, s, n] of [[top - 13, -1, top], [bot + 13, 1, H - bot]]) for (let i = 0; i * 21 < n; i++) { const y = e + s * i * 21, a = s > 0 ? 1 : lerp(1, 0.15, clamp((i * 21) / 230)), d = dir * 7; for (const [w, al, q] of [[8, 0.42, "#FFB52E"], [4, 0.95, "#FFE58A"], [1.6, 1, "#FFFFFF"]]) { c.strokeStyle = css(q, al * a); c.lineWidth = w; c.beginPath(); c.moveTo(x - HALF - 1, y + d); c.lineTo(x, y - d); c.lineTo(x + HALF + 1, y + d); c.stroke(); } } c.restore();
  for (const y of [top, bot]) { glow(c, x, y, 70, GD, 0.7, 0.5); goldEnd(c, x, y, y === top ? 1 : 0, 0.5); }
}
/** The boost line. `add` is the stretch a gate has just put in it, still white-hot. */
function boostLine(c, W, H, v, add = 0, from = null) {
  const L = W * 0.5, x0 = (W - L) / 2, y = H - 26, X = (t) => x0 + L * t; c.fillStyle = "rgba(4,6,28,.78)"; c.beginPath(); c.roundRect(x0 - 4, y - 6, L + 8, 12, 6); c.fill(); c.strokeStyle = "rgba(190,205,255,.6)"; c.lineWidth = 1; c.stroke();
  if (from !== null) glow(c, from, y, 60, GD, 1, 0.6); neon(c, (p) => { p.moveTo(X(0) + 2, y); p.lineTo(X(v) - 2, y); }, GD, 5); if (add) { neon(c, (p) => { p.moveTo(X(v), y); p.lineTo(X(v + add) - 2, y); }, "#FFF3C0", 7.4, { bloom: 1.6 }); glow(c, X(v + add), y, 48, "#FFFFFF", 1); glow(c, X(v + add / 2), y, 66, GD, 0.9, 0.5); }
}
/* ── the simpler gate, for Joe's A / B: a slim neon post, a glowing cap, and one mark standing in the gap ── */
let SLIM = false;
const POST = 5;
/** The one mark: an arrow up (rising), down (falling) or flat (level). */
function sign(c, x, y, dir, col, { s = 1, a = 1, core = "#FFFFFF" } = {}) {
  c.save(); c.translate(x, y); c.rotate((-dir * Math.PI) / 2); c.scale(s, s); glow(c, 0, 0, 40, col, 0.5 * a);
  neon(c, (k) => { k.moveTo(-17, 0); k.lineTo(15, 0); k.moveTo(3, -13); k.lineTo(16, 0); k.lineTo(3, 13); }, col, 5, { a, core, bloom: 0.45 }); c.restore();
}
function slimPost(c, H, x, y, up, col, { hot = 0 } = {}) {
  const far = up ? -6 : H + 6, L = (w, q, a0, a1) => { const g = c.createLinearGradient(0, y, 0, far); g.addColorStop(0, css(q, a0)); g.addColorStop(0.45, css(q, lerp(a0, a1, 0.7))); g.addColorStop(1, css(q, a1)); c.fillStyle = g; c.fillRect(x - w, Math.min(y, far), w * 2, Math.abs(far - y)); };
  c.save(); c.globalCompositeOperation = "lighter"; for (const [w, a] of [[17, 0.05], [12, 0.09], [8, 0.16]]) L(w, w > 10 ? col : hot ? GD : col, a * (1 + hot), a * (hot ? 1.2 : 0.5)); c.restore();
  L(POST, mix(col, "#0A0626", 0.35), 1, hot ? 0.95 : 0.8); L(POST - 1.4, hot ? "#FFD84A" : col, 1, hot ? 0.95 : 0.6); L(1.5, "#FFFFFF", 1, hot ? 0.9 : 0.4);
  const s = up ? -1 : 1, Y = up ? y - 9 : y; glow(c, x, y - s * 3, 46, hot ? GD : col, 0.85 + 0.15 * hot, 0.55); glow(c, x, y - s * 2, 20, "#FFFFFF", 0.35 + 0.5 * hot, 0.5);
  const g = c.createLinearGradient(0, Y, 0, Y + 9); g.addColorStop(0, "#FFFBD8"); g.addColorStop(0.4, "#FFD24A"); g.addColorStop(1, "#C87A12"); c.fillStyle = g; c.beginPath(); c.roundRect(x - 13, Y, 26, 9, 3.4); c.fill(); c.fillStyle = "rgba(255,255,255,.95)"; c.fillRect(x - 10, up ? Y + 7 : Y + 0.8, 20, 1.3);
}
function slimGate(c, H, x, top, bot, dir, col) { slimPost(c, H, x, top, 1, col); slimPost(c, H, x, bot, 0, col); sign(c, x, (top + bot) / 2, dir, col, { s: 1.12 }); }
/** Flown the right way: the mark turns gold as the ship leaves it, and the light runs down the post to the boost line. */
function slimFlared(c, W, H, x, top, bot, dir, col) { glow(c, x, (top + bot) / 2, 170, col, 0.42); slimPost(c, H, x, top, 1, col, { hot: 1 }); slimPost(c, H, x, bot, 0, col, { hot: 1 }); glow(c, x, lerp(top, bot, 0.79), 44, GD, 0.9); sign(c, x, lerp(top, bot, 0.79), dir, GD, { s: 1.1 }); }
export const scenes = {
  start: R1.start,
  mid(c, W, H) {
    const s = H / 792, G = [[W * 0.29, 0.4 * H, 1, MG], [W * 0.6, 0.26 * H, 0, CY], [W * 0.905, 0.47 * H, -1, OR]], gap = 150 * s; space(c, W, H);
    const [x, top] = G[0]; (SLIM ? slimFlared : flared)(c, W, H, x, top, top + gap, 1, MG); for (const [a, b, d, col] of G.slice(1)) (SLIM ? slimGate : gate)(c, H, a, b, b + gap, d, col, 1.08);
    const y = top + gap * 0.42; shock(c, x, top + gap / 2, gap * 0.66, GD, 3, 0.9); ship(c, x + 12, y, { tilt: -0.2, shields: 2, up: 0.55 });
    race(c, W, 0.46); boostLine(c, W, H, 0.5, 0.2, x); bloom(c, 9, 0.46);
  },
  win1: R1.win1, win2: R1.win2, win3: R1.win3, loss1: R1.loss1, loss2: R1.loss2, loss3: R1.loss3,
  /** The very same moment, with the simpler gate. */
  "mid-slim-gate"(c, W, H) { SLIM = true; try { scenes.mid(c, W, H); } finally { SLIM = false; } },
  /** The very same moment, flown in today's live ship. */
  "mid-live-ship"(c, W, H) { LIVE = true; try { scenes.mid(c, W, H); } finally { LIVE = false; } },
};
