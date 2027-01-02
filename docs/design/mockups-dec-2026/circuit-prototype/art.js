/**
 * Circuit Duel prototype: the picture. Copied by hand from the signed look (src/lib/arcade/circuit2.renderer.ts and
 * joulzArt.renderer.ts) so nothing here is shared with the app. New here: terminals, dead squares, the split, the loop's
 * wash and the Overdrive rail at the side. It only reads the game's state.
 */
import * as G from "./sim.js";
const { COLS, ROWS, CELLS, N, E, S, W, CROSS, SIDES, DX, DY, OPP, ONE, GOLD, DEAD, at, on } = G;

const TAU = Math.PI * 2;
export const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const CYAN = [24, 214, 240], AMBER = [255, 200, 84], RED = [255, 44, 84];
const STEEL = "#B7C8D3", STEEL_NEW = "#A6CDD8", STEEL_USED = "#75879A";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const c01 = (v) => clamp(v, 0, 1);
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (v) => 1 - (1 - c01(v)) ** 3;
const span = (v, a, b) => c01((v - a) / (b - a));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${c01(a).toFixed(3)})`;
const hash = (a, b) => { let h = (Math.round(a) * 374761393 + Math.round(b) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------ Paint kit ------------------------------ */

const grad = (g, stops) => { for (const [k, col] of stops) g.addColorStop(k, col); return g; };
const linear = (c, x0, y0, x1, y1, stops) => grad(c.createLinearGradient(x0, y0, x1, y1), stops);
const radial = (c, x, y, r0, r1, stops) => grad(c.createRadialGradient(x, y, r0, x, y, r1), stops);
function rrect(c, x, y, w, h, r) { const k = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + k, y); c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k); c.closePath(); }
function cutRect(c, x, y, w, h, k) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w - k, y); c.lineTo(x + w, y + k); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x + k, y + h); c.lineTo(x, y + h - k); c.lineTo(x, y + k); c.closePath(); }
const sprites = new Map();
/** A picture painted once at the screen's own sharpness, then only copied. */
function sprite(c, key, x, y, w, h, paint, a = 1) {
  if (a <= 0.01) return;
  let s = sprites.get(key);
  if (!s) {
    if (sprites.size > 260) sprites.delete(sprites.keys().next().value);
    s = document.createElement("canvas");
    s.width = Math.ceil(w * RATIO); s.height = Math.ceil(h * RATIO);
    const g = s.getContext("2d");
    g.scale(RATIO, RATIO);
    paint(g);
    sprites.set(key, s);
  }
  const was = c.globalAlpha;
  c.globalAlpha = was * c01(a);
  c.drawImage(s, x, y, s.width / RATIO, s.height / RATIO);
  c.globalAlpha = was;
}
export let RATIO = 2;
export function setRatio(r) { if (r !== RATIO) { RATIO = r; sprites.clear(); } }
function glow(c, x, y, r, rgb, a) {
  if (a <= 0.004 || r <= 0) return;
  const key = `glow:${rgb}`;
  sprite(c, key, 0, 0, 64, 64, (g) => { g.fillStyle = radial(g, 32, 32, 0, 32, [[0, rgba(rgb, 1)], [0.25, rgba(rgb, 0.62)], [0.5, rgba(rgb, 0.26)], [0.75, rgba(rgb, 0.07)], [1, rgba(rgb, 0)]]); g.fillRect(0, 0, 64, 64); }, 0.011);
  const was = c.globalAlpha;
  c.globalAlpha = was * c01(a);
  c.drawImage(sprites.get(key), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = was;
}
function strokeLight(c, rgb, core, w, a = 1, reach = 5) {
  c.lineJoin = c.lineCap = "round";
  for (const [k, more] of [[0.13, reach * 2], [0.26, reach], [0.7, reach * 0.35]]) { c.strokeStyle = rgba(rgb, k * a); c.lineWidth = w + more; c.stroke(); }
  const was = c.globalAlpha; c.globalAlpha = was * c01(a); c.strokeStyle = core; c.lineWidth = w; c.stroke(); c.globalAlpha = was;
}
function softLight(c, rgb, core, w, reach, a = 1, steps = 9) {
  c.lineJoin = c.lineCap = "round";
  for (let i = steps; i > 0; i--) { const k = i / steps; c.strokeStyle = rgba(rgb, (a * (1.35 - k)) / steps); c.lineWidth = w + reach * 2 * k * k; c.stroke(); }
  c.strokeStyle = core; c.lineWidth = w; c.stroke();
}
function boltPath(x0, y0, x1, y1, reach, seed, min = 5) {
  const out = [[x0, y0]];
  const split = (ax, ay, bx, by, off, id, d) => {
    const len = Math.hypot(bx - ax, by - ay);
    if (len <= min || d > 8) { out.push([bx, by]); return; }
    const k = 0.5 + (hash(seed, id * 2 + 1) - 0.5) * 0.24, o = (hash(seed, id * 2) * 2 - 1) * off;
    const mx = lerp(ax, bx, k) - ((by - ay) / len) * o, my = lerp(ay, by, k) + ((bx - ax) / len) * o;
    split(ax, ay, mx, my, off * 0.56, id * 2 + 11, d + 1); split(mx, my, bx, by, off * 0.56, id * 2 + 12, d + 1);
  };
  split(x0, y0, x1, y1, reach, 1, 0);
  return out;
}
function trace(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }
function shards(c, x, y, n, reach, k, seed, cols) {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = hash(seed, i * 5) * TAU, r = reach * (0.35 + 0.65 * hash(seed, i * 5 + 1)) * easeOut(k), len = (6 + 18 * hash(seed, i * 5 + 2)) * (1 - k * 0.6);
    c.globalAlpha = was * c01((1 - k) * 1.7); c.strokeStyle = cols[i % cols.length]; c.lineWidth = 0.8 + 1.6 * hash(seed, i * 5 + 6);
    c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + len), y + Math.sin(a) * (r + len)); c.stroke();
  }
  c.globalAlpha = was;
}
function boltMark(c, x, y, s) { const k = s / 20; c.beginPath(); c.moveTo(x + 1.6 * k, y - 10 * k); c.lineTo(x - 6 * k, y + 1.6 * k); c.lineTo(x - 0.8 * k, y + 1.6 * k); c.lineTo(x - 1.8 * k, y + 10 * k); c.lineTo(x + 6 * k, y - 2.2 * k); c.lineTo(x + 0.9 * k, y - 2.2 * k); c.closePath(); }
export function word(c, text, x, y, size, col, a = 1, edge = "rgba(3,5,10,0.92)") {
  const was = c.globalAlpha; c.globalAlpha = was * c01(a);
  c.font = `800 ${size}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.strokeStyle = edge; c.lineWidth = Math.max(4, size * 0.26); c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y);
  c.globalAlpha = was;
}

/* ------------------------------ Layout ------------------------------ */

/** The board fills the space; the Overdrive rail runs the board's full height beside it, on the thumb's side. */
export function layout(w, h, side) {
  const tall = h >= 700, rail = clamp(w * 0.14, 50, 62), gap = 7, pad = 3;
  let cw = (w - rail - gap - pad * 2) / COLS, ch = (h - pad * 2 - 2) / ROWS;
  if (cw > ch * 1.1) cw = ch * 1.1;
  if (ch > cw * 1.56) ch = cw * 1.56;
  const bw = cw * COLS, bh = ch * ROWS, all = bw + gap + rail, x0 = (w - all) / 2, by = Math.max(pad, (h - bh) / 2);
  const L = { W: w, H: h, tall, cw, ch, c: Math.min(cw, ch), bw, bh, by, side };
  L.bx = side === "left" ? x0 + rail + gap : x0;
  L.rail = { x: side === "left" ? x0 : x0 + bw + gap, y: by + 1.5, w: rail, h: bh - 3 };
  return L;
}
export const cellAt = (L, x, y) => { const cx = Math.floor((x - L.bx) / L.cw), cy = Math.floor((y - L.by) / L.ch); return on(cx, cy) ? [cx, cy] : null; };
const mid = (L, i) => { const x = i % COLS, y = (i - x) / COLS; return [L.bx + (x + 0.5) * L.cw, L.by + (y + 0.5) * L.ch]; };

/** A point on a tile's wire: `f` 0 to 1 from the side it comes in by to the side it leaves by (0 for "the middle"). */
function pt(L, q, f) {
  const hx = L.cw / 2, hy = L.ch / 2, cx = L.bx + (q.x + 0.5) * L.cw, cy = L.by + (q.y + 0.5) * L.ch;
  const a = [(DX[q.from] ?? 0) * hx, (DY[q.from] ?? 0) * hy], b = [(DX[q.to] ?? 0) * hx, (DY[q.to] ?? 0) * hy];
  if (!q.from || !q.to) { const k = q.from ? c01(f * 2) : c01(f * 2 - 1); return [cx + lerp(a[0], b[0], k), cy + lerp(a[1], b[1], k)]; }
  if (OPP[q.from] === q.to) return [cx + lerp(a[0], b[0], f), cy + lerp(a[1], b[1], f)];
  const kx = a[0] + b[0], ky = a[1] + b[1], ta = Math.atan2((a[1] - ky) / hy, (a[0] - kx) / hx), tb = Math.atan2((b[1] - ky) / hy, (b[0] - kx) / hx);
  let dt = tb - ta; while (dt > Math.PI) dt -= TAU; while (dt < -Math.PI) dt += TAU;
  const t = ta + dt * f;
  return [cx + kx + Math.cos(t) * hx, cy + ky + Math.sin(t) * hy];
}
function linePts(L, steps, last = 1) {
  const out = [];
  steps.forEach((q, k) => { const end = k === steps.length - 1 ? last : 1, n = q.from && q.to && OPP[q.from] !== q.to ? 12 : 2; for (let i = k ? 1 : 0; i <= n; i++) out.push(pt(L, q, (end * i) / n)); });
  return out;
}

/* ------------------------------ Plates and tracks ------------------------------ */

function plate(c, w0, h0) {
  const w = w0 - 2.6, h = h0 - 2.6, p = 1.3;
  rrect(c, p, p, w, h, 4.5);
  c.fillStyle = linear(c, p, p, p + w * 0.35, p + h, [[0, "#1A2632"], [0.42, "#0E161F"], [0.7, "#0C131B"], [1, "#121D27"]]); c.fill();
  c.strokeStyle = "#24333F"; c.lineWidth = 1; c.stroke();
  for (const [hx, hy, s] of [[p + 7, p + 7, 1], [p + w - 7, p + h - 7, -1]]) {
    c.fillStyle = "#04070B"; c.beginPath(); c.arc(hx, hy, 1.5, 0, TAU); c.fill(); c.strokeStyle = "#2C3D4B"; c.lineWidth = 0.7; c.stroke();
    c.strokeStyle = "rgba(74,98,118,0.42)"; c.beginPath(); c.moveTo(hx + s * 4.5, hy); c.lineTo(hx + s * 8, hy); c.lineTo(hx + s * 11, hy + s * 3); c.moveTo(hx + s * 9, hy); c.lineTo(hx + s * 13, hy); c.lineTo(hx + s * 16, hy + s * 3.4); c.stroke();
  }
}
/** A dead square: the plate is gone. A black well with ribs across it, so it can't be taken for a tile. */
function deadPlate(c, w0, h0) {
  const p = 3, w = w0 - 6, h = h0 - 6;
  cutRect(c, p, p, w, h, 9);
  c.fillStyle = linear(c, 0, p, 0, p + h, [[0, "#010204"], [1, "#07090D"]]); c.fill();
  c.save(); c.clip(); c.strokeStyle = "#1A222B"; c.lineWidth = 3.2;
  for (let d = -h; d < w + h; d += 11) { c.beginPath(); c.moveTo(d, p + h); c.lineTo(d + h, p); c.stroke(); }
  c.restore();
  cutRect(c, p, p, w, h, 9); c.strokeStyle = "#36434F"; c.lineWidth = 1.6; c.stroke();
  cutRect(c, p + 3, p + 3, w - 6, h - 6, 8); c.strokeStyle = "#0A0E13"; c.lineWidth = 1.4; c.stroke();
}
function wirePath(c, m, cw, ch, rot = 0) {
  const L0 = { bx: -cw / 2, by: -ch / 2, cw, ch }, cs = Math.cos(rot), sn = Math.sin(rot);
  const sides = SIDES.filter((d) => m & d);
  const runs = m === CROSS ? [[N, S], [W, E]] : [sides];
  c.beginPath();
  for (const [from, to] of runs) {
    const n = OPP[from] === to ? 1 : 22;
    for (let i = 0; i <= n; i++) {
      let [x, y] = pt(L0, { x: 0, y: 0, from, to }, i / n);
      if (rot) { const u = x / cw, v = y / ch; x = (u * cs - v * sn) * cw; y = (u * sn + v * cs) * ch; }
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
  }
}
function track(c, L, m, col, rot, used) {
  const w = clamp(L.c * 0.056, 2.8, 4.2);
  c.lineCap = "butt"; c.lineJoin = "round";
  wirePath(c, m, L.cw, L.ch, rot);
  c.strokeStyle = "rgba(2,4,8,0.55)"; c.lineWidth = w + 2; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
  if (rot) return;
  c.fillStyle = col;
  for (const d of SIDES) if (m & d) { c.beginPath(); c.ellipse(DX[d] * (L.cw / 2 - 4.6), DY[d] * (L.ch / 2 - 4.6), DX[d] ? 2.9 : w * 0.78, DX[d] ? w * 0.78 : 2.9, 0, 0, TAU); c.fill(); }
  if (used) { const q = { x: 0, y: 0, from: SIDES.find((d) => m & d) }; q.to = m === CROSS ? OPP[q.from] : m & ~q.from; c.fillStyle = "#0A1016"; for (const f of [0.42, 0.5, 0.58]) { const [x, y] = pt({ bx: -L.cw / 2, by: -L.ch / 2, cw: L.cw, ch: L.ch }, q, f); c.beginPath(); c.arc(x, y, 0.95, 0, TAU); c.fill(); } }
}
/** A gold terminal: a round contact set in a crossing. */
function terminal(c, L) {
  const r = L.c * 0.27;
  wirePath(c, CROSS, L.cw, L.ch); c.strokeStyle = "rgba(2,4,8,0.6)"; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#E6C67E"; c.lineWidth = 4; c.stroke();
  glow(c, 0, 0, r * 2.4, AMBER, 0.5);
  c.beginPath(); c.arc(0, 1.6, r, 0, TAU); c.fillStyle = "#6E5426"; c.fill();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = linear(c, -r, -r, r, r, [[0, "#FBEDC4"], [0.34, "#E6C67E"], [0.68, "#D2AC5E"], [1, "#EED79C"]]); c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.7, 0, TAU); c.fillStyle = radial(c, 0, 0, 1, r * 0.7, [[0, "#3A2B10"], [1, "#171007"]]); c.fill();
  c.strokeStyle = "#8A6A2E"; c.lineWidth = 1.2; c.stroke();
  boltMark(c, 0, 0, r * 0.95); c.fillStyle = "#FFE7A4"; c.fill();
}

function drawBoard(c, L, s, live) {
  const { cw, ch } = L, size = `${cw.toFixed(2)}x${ch.toFixed(2)}`;
  c.fillStyle = "#020306"; c.fillRect(L.bx - 3, L.by - 3, L.bw + 6, L.bh + 6);
  for (let i = 0; i < CELLS; i++) {
    const x = i % COLS, y = (i - x) / COLS, px = L.bx + x * cw, py = L.by + y * ch, cx = px + cw / 2, cy = py + ch / 2;
    if (s.kind[i] === DEAD) { sprite(c, `dead:${size}`, px, py, cw, ch, (g) => deadPlate(g, cw, ch)); continue; }
    sprite(c, `plate:${size}`, px, py, cw, ch, (g) => plate(g, cw, ch));
    if (s.laid[i] > s.tick || !s.grid[i] || (s.launch && s.launch.x === x && s.launch.y === y)) continue;
    const age = s.tick - s.laid[i], turned = s.tick - s.turned[i];
    const used = s.spent[i] >= 0 && !live.has(i);
    if (age < 18 && s.tick > 20) glow(c, cx, cy, L.c * 0.7, s.kind[i] === GOLD ? AMBER : CYAN, 0.6 * (1 - age / 18));
    if (s.kind[i] === GOLD) {
      const k = age < 14 && s.tick > 20 ? easeOut(age / 14) : 1;
      if (k < 1) { c.save(); c.translate(cx, cy); c.scale(k, k); terminal(c, L); c.restore(); }
      else sprite(c, `gold:${size}`, px, py, cw, ch, (g) => { g.translate(cw / 2, ch / 2); terminal(g, L); });
      continue;
    }
    const rot = turned >= 0 && turned < 6 && !s.ended ? (-Math.PI / 2) * (1 - turned / 6) ** 2 : 0;
    const fuse = used ? c01((s.tick - s.spent[i]) / s.lv.fade) : 0;
    const dim = fuse > 0.72 && (calm() || Math.floor(s.tick / 6) % 2) ? 0.45 : 1;
    const look = used ? "used" : age < 600 && s.gen[i] ? "new" : "old", m = s.grid[i], col = used ? STEEL_USED : look === "new" ? STEEL_NEW : STEEL;
    if (rot) { c.save(); c.beginPath(); c.rect(px, py, cw, ch); c.clip(); c.translate(cx, cy); track(c, L, m, col, rot, false); c.restore(); }
    else sprite(c, `track:${m}:${look}:${size}`, px, py, cw, ch, (g) => { g.translate(cw / 2, ch / 2); track(g, L, m, col, 0, used); }, dim);
    if (turned >= 0 && turned < 14) glow(c, cx, cy, L.c * 0.5, CYAN, 0.4 * (1 - turned / 14));
  }
}

/* ------------------------------ Light ------------------------------ */

function frameTile(c, L, i, look, a = 1) {
  const m = 14, { cw, ch } = L, x = i % COLS, y = (i - x) / COLS;
  sprite(c, `frame:${look}:${cw.toFixed(2)}x${ch.toFixed(2)}`, L.bx + x * cw - m, L.by + y * ch - m, cw + 2 * m, ch + 2 * m, (g) => {
    g.translate(m, m);
    if (look === "next") {
      rrect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4.5); g.fillStyle = radial(g, cw / 2, ch / 2, 2, ch * 0.62, [[0, "rgba(74,52,20,0.92)"], [0.6, "rgba(40,30,15,0.9)"], [1, "rgba(52,38,16,0.9)"]]); g.fill();
      rrect(g, 3.6, 3.6, cw - 7.2, ch - 7.2, 5); softLight(g, [255, 190, 74], "#FFE7A4", 3, 8.5, 1.55, 12);
    } else if (look === "after") {
      rrect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4.5); g.fillStyle = linear(g, 0, 0, cw * 0.5, ch, [[0, "rgba(12,58,68,0.6)"], [0.5, "rgba(7,34,42,0.55)"], [1, "rgba(6,30,38,0.5)"]]); g.fill();
      rrect(g, 2.2, 2.2, cw - 4.4, ch - 4.4, 4.5); softLight(g, [40, 170, 190], "#2C96A4", 1.5, 2.2, 0.45, 4);
    } else if (look === "mine") {
      cutRect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4); g.fillStyle = radial(g, cw / 2, ch / 2, 2, ch * 0.75, [[0, "#FFF6D8"], [0.35, "#F0CE82"], [1, "#A97F35"]]); g.fill();
      cutRect(g, 2.2, 2.2, cw - 4.4, ch - 4.4, 4); softLight(g, [255, 214, 104], "#FFF5B4", 2.3, 9.5, 1.5, 12);
    } else if (look === "wash") {
      rrect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4.5); g.fillStyle = "rgba(255,206,104,0.17)"; g.fill();
      cutRect(g, 4, 4, cw - 8, ch - 8, 5); g.setLineDash([6, 5]); g.strokeStyle = "rgba(255,226,150,0.85)"; g.lineWidth = 1.5; g.stroke();
    }
  }, a);
}
function litTrack(c, L, q, rgb, core, a = 1) {
  const pts = linePts(L, [q]);
  trace(c, pts); c.lineCap = "butt"; const was = c.globalAlpha; c.globalAlpha = was * a;
  for (const [w, k] of [[9, 0.12], [6, 0.22]]) { c.strokeStyle = rgba(rgb, k); c.lineWidth = w; c.stroke(); }
  c.strokeStyle = core; c.lineWidth = clamp(L.c * 0.056, 3, 4.2); c.stroke(); c.globalAlpha = was;
}
/** The live wire. `heat` 0 is cyan; 1 (Overdrive) is wider and white-hot. */
function liveWire(c, pts, a, heat) {
  if (pts.length < 2 || a <= 0) return;
  const was = c.globalAlpha; c.globalAlpha = was * a;
  trace(c, pts); c.lineCap = "butt"; c.lineJoin = "round";
  const reach = 13 + 8 * heat, n = 10, wide = 1 + 0.32 * heat;
  for (let i = n; i > 0; i--) { const k = i / n; c.strokeStyle = rgba([14, 200, 236], (0.17 + 0.05 * heat) * (11 / n) * (1.25 - k)); c.lineWidth = 10 + 2 * reach * k ** 1.5; c.stroke(); }
  for (const [w, col] of [[10.8, "#10C4EA"], [9, "#35DAF6"], [7.2, "#96F1FF"], [5.6, "#E4FDFF"], [4, "#FFFFFF"]]) { c.strokeStyle = col; c.lineWidth = w * wide; c.stroke(); }
  c.globalAlpha = was;
}
function spark(c, x, y, r, rgb, leg, beat, a = 1) {
  c.globalCompositeOperation = "lighter"; glow(c, x, y, r * 7.4, rgb, 0.7 * a); glow(c, x, y, r * 4.6, rgb, 0.75 * a); c.globalCompositeOperation = "source-over";
  const half = r * 6.4, b = beat % 7;
  sprite(c, `spark:${rgb}:${r.toFixed(1)}:${b}`, x - half, y - half, half * 2, half * 2, (g) => {
    g.translate(half, half); g.lineJoin = g.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const ang = (i / 11) * TAU + hash(b + 3, i) * 0.42, far = r * (2.7 + 1.9 * hash(b + 3, i + 20) ** 1.4);
      trace(g, boltPath(Math.cos(ang) * r * 1.1, Math.sin(ang) * r * 1.1, Math.cos(ang) * far, Math.sin(ang) * far, far * 0.24, b * 31 + i, r * 0.8));
      for (const [col, w] of [[rgba(rgb, 0.5), 0.8], [rgba(rgb, 1), 0.4], [leg, 0.24]]) { g.strokeStyle = col; g.lineWidth = r * w; g.stroke(); }
    }
    g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  }, a);
}
function contact(c, x, y) { for (const [r, col, line] of [[5.4, "#04141A"], [4, "#1FD6EC", 1.8], [1.5, "#D9FBFF"]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (line) { c.strokeStyle = col; c.lineWidth = line; c.stroke(); } else { c.fillStyle = col; c.fill(); } } }
/** The waiting spark: its ring is the countdown; after a loop an arrow shows which way it will go. */
function puck(c, x, y, r, left, dir) {
  c.fillStyle = "rgba(0,0,0,0.55)"; c.beginPath(); c.arc(x, y + 4, r * 1.05, 0, TAU); c.fill();
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#2A3540"], [0.4, "#0F151C"], [1, "#05080C"]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = "#070B11"; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.fill();
  c.strokeStyle = "rgba(24,214,240,0.22)"; c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * c01(1 - left)); strokeLight(c, CYAN, "#4CEBFF", 2.6, 1, 4);
  glow(c, x, y, r * 0.6, CYAN, 0.35);
  if (dir) {
    const a = Math.atan2(DY[dir], DX[dir]);
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(r * 0.55, 0); c.lineTo(-r * 0.05, -r * 0.42); c.lineTo(-r * 0.05, -r * 0.16); c.lineTo(-r * 0.5, -r * 0.16); c.lineTo(-r * 0.5, r * 0.16); c.lineTo(-r * 0.05, r * 0.16); c.lineTo(-r * 0.05, r * 0.42); c.closePath();
    c.fillStyle = "#FFE7A4"; c.fill(); c.restore();
  } else { boltMark(c, x, y, r * 0.76); c.fillStyle = "#EAFBFF"; c.fill(); }
}
function lives(c, L, s) {
  const n = G.SPARKS, h = 15, w = 15 * n + 8, x = L.bx + 5, y = L.by + 1, any = s.sparks > 0;
  if (any) glow(c, x + w / 2, y + h / 2, w * 0.7, AMBER, 0.3);
  rrect(c, x, y, w, h, 7.5); c.fillStyle = any ? "rgba(74,66,46,0.94)" : "rgba(8,12,17,0.92)"; c.fill(); c.strokeStyle = any ? "#B9A77E" : "#46525C"; c.lineWidth = 1.2; c.stroke();
  for (let i = 0; i < n; i++) { const cx = x + 11.5 + i * 15, cy = y + h / 2; c.beginPath(); c.arc(cx, cy, 3.4, 0, TAU); if (i < s.sparks) { glow(c, cx, cy, 8, AMBER, 0.9); c.fillStyle = "#FFF3CF"; c.fill(); } else { c.strokeStyle = "#4B5762"; c.stroke(); } }
}

/* ------------------------------ The rail ------------------------------ */

function rail(c, L, s, ready) {
  const b = L.rail, onNow = s.od === 1, mult = G.holdPay(s.held);
  rrect(c, b.x, b.y, b.w, b.h, 10);
  c.fillStyle = onNow ? linear(c, b.x, 0, b.x + b.w, 0, [[0, "#35D9EE"], [0.3, "#149DB6"], [0.75, "#0B6C84"], [1, "#25B8D0"]]) : linear(c, b.x, 0, b.x + b.w, 0, [[0, "#114A5A"], [0.3, "#0C2A38"], [0.72, "#0A1622"], [1, "#0D2B38"]]);
  c.fill();
  sprite(c, `rail:${onNow}:${b.w.toFixed(1)}x${b.h.toFixed(1)}`, b.x - 10, b.y - 10, b.w + 20, b.h + 20, (g) => { g.translate(10, 10); rrect(g, 1, 1, b.w - 2, b.h - 2, 9.5); if (onNow) softLight(g, CYAN, "#D8FCFF", 2, 9, 1, 10); else softLight(g, CYAN, "#2ACDE4", 1.7, 5, 0.6, 7); });
  const cx = b.x + b.w / 2;
  // Up the middle: chevrons, running while held.
  c.lineCap = "butt"; c.lineJoin = "miter"; c.lineWidth = 3.4;
  const gap = 15, n = 3;
  for (const base of [b.y + b.h * 0.34, b.y + b.h * 0.9]) for (let j = 0; j < n; j++) {
    const run = onNow ? 0.35 + 0.65 * Math.max(0, Math.cos((s.tick / 14 - j / 3) * TAU)) : 1, y = base - j * gap;
    c.strokeStyle = onNow ? `rgba(255,255,255,${run.toFixed(2)})` : "#2FE4F8"; c.beginPath(); c.moveTo(cx - 11, y); c.lineTo(cx, y - 8); c.lineTo(cx + 11, y); c.stroke();
  }
  c.save(); c.translate(cx, b.y + b.h * 0.59); c.rotate(-Math.PI / 2); c.font = `800 ${L.tall ? 21 : 19}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = onNow ? "#021A20" : "#F3FBFF"; c.fillText("Overdrive", 0, 1); c.restore();
  // At the top: what a tile pays now.
  const ty = b.y + 31;
  rrect(c, b.x + 6, b.y + 7, b.w - 12, 48, 7); c.fillStyle = onNow ? "rgba(2,20,26,0.86)" : "rgba(3,8,13,0.7)"; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = onNow ? "#FFE7A4" : "#8FB4C2"; c.font = `800 ${onNow ? 23 : 20}px ${FONT}`; c.fillText(`×${onNow ? mult : 2}`, cx, ty - 6);
  c.font = `700 10.5px ${FONT}`; c.fillStyle = onNow ? "#D8FCFF" : "#8FB4C2"; c.fillText("pay", cx, ty + 12);
  // Down its inner edge: how many tiles are ready ahead.
  const px = L.side === "left" ? b.x + b.w - 6.5 : b.x + 6.5, top = b.y + 70, room = b.h - 84;
  for (let k = 0; k < 8; k++) { const y = top + room * (1 - (k + 0.5) / 8), litNow = k < ready; c.beginPath(); c.arc(px, y, 2.6, 0, TAU); c.fillStyle = litNow ? (ready <= 1 ? "#FF6A84" : onNow ? "#FFFFFF" : "#4CEBFF") : "rgba(2,8,12,0.75)"; c.fill(); }
}

/* ------------------------------ A frame ------------------------------ */

/** What's ahead, worked out once a step and shared by the picture and the rail. */
export function readAhead(s) {
  const heads = s.ended || s.closing ? [] : G.heads(s);
  const ways = heads.map((h) => G.follow(s, h, 14));
  let cross = null, twins = null;
  if (s.split) twins = G.lookTwins(s);
  else if (heads.length) {
    const q = s.pulses[0];
    if (q && s.p < ONE / 2 && q.from && s.grid[at(q.x, q.y)] === CROSS) cross = { i: at(q.x, q.y), x: q.x, y: q.y, from: q.from, k: -1 };
    else { const k = ways[0].cells.findIndex((w) => s.grid[w.i] === CROSS); if (k >= 0 && k < 6) cross = { ...ways[0].cells[k], k }; }
    if (cross) { cross.look = G.lookLoop(s, cross.x, cross.y, cross.from); cross.open = G.splitCells(s).includes(cross.i); }
  }
  const home = !!twins?.loop;
  const ready = home || (s.armed >= 0 && cross?.look.loop) ? 8 : ways.length ? Math.min(...ways.map((w) => w.cells.length + (w.end ? 0 : 8))) : 0;
  return { heads, ways, cross, twins, home, ready };
}

export function draw(c, L, s, view) {
  const { fx, now, ahead } = view, still = calm();
  c.fillStyle = "#03050A"; c.fillRect(0, 0, L.W, L.H);
  c.save();
  if (view.shake > 0 && !still) c.translate(Math.sin(now / 17) * view.shake, Math.cos(now / 13) * view.shake * 0.7);
  const live = new Set();
  const trails = s.pulses.map((q) => q.trail);
  // A lone pulse's old wire goes dull as its tiles near the swap; a loop being made stays alight.
  const shown = trails.map((t) => { let k = t.length - 1; while (k > 0 && (s.spent[t[k - 1].i] >= 0) && !(s.turned[t[k - 1].i] > s.spent[t[k - 1].i])) k--; return t.slice(k); });
  const pre = s.split?.pre ? (() => { const t = s.split.pre; let k = t.length - 1; while (k > 0 && s.spent[t[k - 1].i] >= 0 && t[k - 1].i !== s.split.c) k--; return t.slice(k); })() : [];
  for (const t of [...shown, pre]) for (const q of t) live.add(q.i);
  drawBoard(c, L, s, live);

  // The loop a split would close (or that both halves are now sure of).
  const look = ahead.cross?.look.loop ?? ahead.twins?.loop ?? null;
  if (look && !s.closing) {
    const a = ahead.home ? 0.75 + 0.25 * Math.sin(now / 90) : ahead.cross.open ? 1 : 0.62;
    for (const i of new Set([...look.ring, ...look.inside])) frameTile(c, L, i, "wash", a);
  }
  // The wire that's ready.
  const sure = ahead.home ? new Set(ahead.twins.loop.ring) : null;
  for (const w of ahead.ways) w.cells.forEach((q, k) => {
    if (sure && !sure.has(q.i)) return;
    if (k === 0) { frameTile(c, L, q.i, "next"); if (s.kind[q.i] === GOLD) sprite(c, `gold:${L.cw.toFixed(2)}x${L.ch.toFixed(2)}`, L.bx + q.x * L.cw, L.by + q.y * L.ch, L.cw, L.ch, () => {}); else litTrack(c, L, q, AMBER, "#FFE58F"); }
    else { if (k < 3 && s.kind[q.i] !== GOLD) frameTile(c, L, q.i, "after"); if (s.kind[q.i] !== GOLD) litTrack(c, L, q, CYAN, "#A8EDF7", k < 3 ? 1 : 0.8); }
  });
  for (const [k, w] of ahead.ways.entries()) if (!w.cells.length && w.end && w.end.kind === "dead" && s.kind[at(w.end.x, w.end.y)] !== DEAD && s.laid[at(w.end.x, w.end.y)] <= s.tick) {
    const i = at(w.end.x, w.end.y); frameTile(c, L, i, "next"); const [mx, my] = mid(L, i); c.save(); c.translate(mx, my); track(c, L, s.grid[i], "#FFE58F", 0, false); c.restore(); void k;
  }
  // The two ways a split would send it, when it's close.
  if (ahead.cross && (ahead.cross.open || ahead.cross.k <= 2)) {
    const { a, b, loop } = ahead.cross.look;
    for (const arm of [a, b]) { arm.cells.slice(0, loop ? 20 : 4).forEach((q) => { if (s.kind[q.i] !== GOLD) litTrack(c, L, q, AMBER, "#F0CE82", ahead.cross.open ? 0.9 : 0.5); }); }
  }

  // The live wire, then what it runs into.
  const heat = view.heat, part = s.p / ONE;
  if (pre.length > 1 || (pre.length === 1 && s.split)) liveWire(c, linePts(L, pre, 0.5), 0.75, 0);
  shown.forEach((t, k) => {
    if (!t.length || s.pulses[k]?.stay) { if (t.length) liveWire(c, linePts(L, t, 1), 1, heat); return; }
    const old = s.split ? 0 : t.findIndex((q, j) => j === t.length - 1 || (s.tick - s.spent[q.i]) / s.lv.fade < 0.72);
    if (old > 0) liveWire(c, linePts(L, t.slice(0, old)), still || Math.floor(s.tick / 5) % 2 ? 0.34 : 0.62, 0);
    liveWire(c, linePts(L, t.slice(Math.max(0, old)), part), 1, heat);
  });
  if (s.split) { const [x, y] = mid(L, s.split.c); glow(c, x, y, L.c * 0.7, [255, 255, 255], 0.55); }

  // The crossing's cue: charged when tapped, ringed with its two arrows while it can be.
  if (ahead.cross && !s.split && !s.closing) {
    const { i, from, open } = ahead.cross, [x, y] = mid(L, i), armed = s.armed === i;
    if (open || armed) {
      const r = L.c * (armed ? 0.3 : 0.36 + 0.05 * Math.sin(now / 70));
      if (armed) { glow(c, x, y, L.c * 0.9, [255, 255, 255], 0.75); spark(c, x, y, L.c * 0.07, [255, 236, 190], "#FFFFFF", Math.floor(now / 60)); }
      c.beginPath(); c.arc(x, y, r, 0, TAU); strokeLight(c, armed ? [255, 255, 255] : AMBER, armed ? "#FFFFFF" : "#FFE7A4", 2.4, 1, 5);
      const d = OPP[from];
      for (const to of [d === N ? W : d >> 1, d === W ? N : d << 1]) {
        c.save(); c.translate(x + DX[to] * (r + 7), y + DY[to] * (r + 7)); c.rotate(Math.atan2(DY[to], DX[to]));
        c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, -7); c.lineTo(-3, 7); c.closePath(); c.fillStyle = armed ? "#FFFFFF" : "#FFE7A4"; c.strokeStyle = "#0A0806"; c.lineWidth = 3; c.stroke(); c.fill(); c.restore();
      }
    }
  }
  if (look && !s.closing) {
    const all = [...new Set([...look.ring, ...look.inside])], xs = all.map((i) => mid(L, i)[0]), ys = all.map((i) => mid(L, i)[1]);
    let x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
    word(c, `+${Math.round(look.worth / 100)}`, x, y, L.c * 0.44, "#FFE7A4", ahead.home || ahead.cross?.open ? 1 : 0.8);
  }

  // Where it would break.
  if (!s.closing) for (const [k, w] of ahead.ways.entries()) if (w.end && !(ahead.home) && !(s.armed >= 0 && ahead.cross?.look.loop)) {
    const e = w.end, last = w.cells[w.cells.length - 1] ?? s.pulses[k];
    let x, y;
    if (last && last.to) [x, y] = pt(L, last, 1); else [x, y] = [L.bx + (e.x + 0.5 + DX[e.side] * 0.5) * L.cw, L.by + (e.y + 0.5 + DY[e.side] * 0.5) * L.ch];
    if (w.cells.length < 6) spark(c, clamp(x, 5, L.W - 5), Math.max(5, y), L.c * (w.cells.length < 2 ? 0.095 : 0.07), RED, "#FF9DB0", Math.floor(now / 90) + 3, 0.85 + 0.15 * Math.sin(now / 80));
  }

  s.pulses.forEach((q, k) => {
    const [x, y] = q.stay ? pt(L, q, 1) : pt(L, q, part);
    if (!s.split && q.from) lock(c, L.bx + q.x * L.cw + 10, L.by + q.y * L.ch + (q.x === 0 && q.y === 0 ? 26 : 11));
    spark(c, x, y, L.c * (0.085 + 0.02 * heat), [12, 136, 255], "#9BEBFF", Math.floor(now / (s.od ? 45 : 80)) + k * 3);
  });
  if (!s.pulses.length && !s.ended) {
    if (s.launch) { const [x, y] = mid(L, at(s.launch.x, s.launch.y)); puck(c, x, y, L.c * 0.44, s.wait / s.waitFull, s.launch.dir); }
    else {
      const ex = L.bx + (s.src.x + 0.5 + DX[s.src.side] * 0.5) * L.cw, ey = L.by + (s.src.y + 0.5 + DY[s.src.side] * 0.5) * L.ch, [x, y] = mid(L, at(s.src.x, s.src.y));
      contact(c, ex, ey); puck(c, x + DX[s.src.side] * L.cw * 0.0, y, L.c * 0.36, s.wait / s.waitFull, 0);
    }
  }
  drawFx(c, L, s, fx, now);
  lives(c, L, s);
  c.restore();
  if (view.rush > 0) { const a = view.rush * (0.42 + (still ? 0 : 0.2 * Math.sin(now / 130))); c.fillStyle = linear(c, 0, L.by, 0, L.by + 34, [[0, `rgba(255,59,92,${a.toFixed(3)})`], [1, "rgba(255,59,92,0)"]]); c.fillRect(L.bx, L.by, L.bw, 34); c.fillStyle = linear(c, 0, L.by + L.bh, 0, L.by + L.bh - 34, [[0, `rgba(255,59,92,${a.toFixed(3)})`], [1, "rgba(255,59,92,0)"]]); c.fillRect(L.bx, L.by + L.bh - 34, L.bw, 34); }
  rail(c, L, s, ahead.ready);
}
function lock(c, x, y) { c.strokeStyle = "#D7F2FF"; c.lineWidth = 1.7; c.beginPath(); c.arc(x, y - 1.6, 2.9, Math.PI, 0); c.lineTo(x + 2.9, y + 1.4); c.moveTo(x - 2.9, y - 1.6); c.lineTo(x - 2.9, y + 1.4); c.stroke(); c.fillStyle = "#FFFFFF"; rrect(c, x - 5, y + 0.4, 10, 8.4, 1.8); c.fill(); }

/** The moments: each lasts a set time from when it happened and leaves nothing behind. */
function drawFx(c, L, s, fx, now) {
  for (const f of fx) {
    const age = now - f.at, k = age / f.ms;
    if (k < 0 || k >= 1) continue;
    if (f.t === "loop") {
      // Every tile on it and in it turns gold, out from where the halves met, then flips to new wire.
      for (const { i, d } of f.tiles) {
        const t = age - d * 34, a = Math.min(span(t, 0, 70), 1 - span(t, 430, 590));
        if (a <= 0) continue;
        frameTile(c, L, i, "mine", a);
        const [x, y] = mid(L, i);
        if (s.kind[i] !== DEAD && !f.golds.has(i)) { boltMark(c, x, y, L.c * 0.36); c.fillStyle = `rgba(96,66,20,${(0.75 * a).toFixed(2)})`; c.fill(); }
        if (f.golds.has(i)) sprite(c, `gold:${L.cw.toFixed(2)}x${L.ch.toFixed(2)}`, x - L.cw / 2, y - L.ch / 2, L.cw, L.ch, (g) => { g.translate(L.cw / 2, L.ch / 2); terminal(g, L); }, a);
      }
      shards(c, f.x, f.y, 40, L.c * 4.5, c01(age / 620), f.seed, ["#FFE7A4", "#FFFFFF", "#E6C67E"]);
      const pop = 1 + 0.5 * (1 - easeOut(age / 160));
      word(c, `+${f.pay}`, f.cx, f.cy - 5 - 12 * k, L.c * f.size * pop, "#FFFFFF", 1 - span(k, 0.75, 1), "#4A3510");
      word(c, `${f.n} tiles${f.golds.size ? ` · ${f.golds.size} gold` : ""}${f.live ? ` · ${f.live} live` : ""}`, f.cx, f.cy + L.c * f.size * 0.62 - 12 * k, Math.max(13, L.c * 0.27), "#FFE7A4", 1 - span(k, 0.75, 1), "#2A1D08");
    } else if (f.t === "gold") {
      const [x, y] = mid(L, f.i);
      shards(c, x, y, 20, L.c * 1.7, k * 1.3, f.seed, ["#FFE7A4", "#FFFFFF", "#D2AC5E"]);
      glow(c, x, y, L.c * (0.8 + k), AMBER, 0.8 * (1 - k));
      word(c, `+${f.pay}`, x, y - L.c * (0.3 + 0.55 * easeOut(k)), L.c * 0.42, "#FFE7A4", 1 - span(k, 0.6, 1));
    } else if (f.t === "split") {
      const [x, y] = mid(L, f.i);
      glow(c, x, y, L.c * (1.2 + 1.8 * k), [255, 255, 255], 0.9 * (1 - k)); shards(c, x, y, 26, L.c * 2.2, k, f.seed, ["#FFFFFF", "#96F1FF", "#35DAF6"]);
      c.beginPath(); c.arc(x, y, L.c * (0.3 + 1.6 * easeOut(k)), 0, TAU); strokeLight(c, CYAN, "#FFFFFF", 2, 1 - k, 6);
    } else if (f.t === "burn") {
      const trail = f.trail;
      if (trail.length) { trace(c, linePts(L, trail)); c.lineCap = "butt"; for (const [w, col] of [[14, `rgba(214,24,58,${(0.35 * (1 - k)).toFixed(3)})`], [4.2, `rgba(255,140,160,${(1 - k).toFixed(3)})`]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } }
      glow(c, f.x, f.y, L.ch * 1.4, RED, 1 - k); shards(c, f.x, f.y, 34, L.c * 2.2, k, f.seed, ["#FF4F72", "#FF8FA6", "#FFFFFF"]);
      word(c, f.text, clamp(f.x, L.bx + 70, L.bx + L.bw - 70), clamp(f.y - L.c * 0.7, L.by + 34, L.by + L.bh - 30), L.c * 0.32, "#FF9DB0", 1 - span(k, 0.65, 1));
    } else if (f.t === "tile") {
      const [x, y] = mid(L, f.i); glow(c, x, y, L.c * 0.8, f.m > 1 ? [255, 250, 235] : CYAN, (f.m > 1 ? 0.55 : 0.3) * (1 - k));
    } else if (f.t === "word") word(c, f.text, L.bx + L.bw / 2, L.by + L.bh * 0.3 - 8 * k, L.c * 0.5, f.col, Math.min(span(k, 0, 0.12), 1 - span(k, 0.7, 1)));
    else if (f.t === "say") { const [x, y] = mid(L, f.i); word(c, f.text, clamp(x, L.bx + 46, L.bx + L.bw - 46), clamp(y - L.ch * 0.5 - 8 * k, L.by + 12, L.H), 14, f.col, 1 - span(k, 0.6, 1)); }
    else if (f.t === "win") for (let i = 0; i < CELLS; i++) if (s.kind[i] !== DEAD) { const d = (Math.floor(i / COLS) + (i % COLS)) * 45, t = age - d; frameTile(c, L, i, "mine", 0.55 * Math.min(span(t, 0, 120), 1 - span(t, 200, 520))); }
  }
}
