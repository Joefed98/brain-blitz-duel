/** The picture: the game's own look (src/lib/arcade/swallow.renderer.ts, the signed fire sky, worlds and hole), with what this version adds: wells, a trail, the route home. */
import { additive, clamp, clamp01, dash, easeIn, easeInOut, easeOut, glow, hash, lerp, linear, radial, rgba, rrect, span, TAU, type Ctx, type Rgb } from "@/lib/arcade/joulzArt.renderer";
import { edgeFlush, hudShade, neonRing, spaceLabel, sparks } from "@/lib/arcade/spaceArt.renderer";
import { MOTIF_PARTS } from "@/design/game-motifs/motifs.data";
import { CLOCK, EDGE, H, RIM, RINGS, START_R, SUN, SUN_R, W, wellOf, zoomOf } from "./play";
import type { Snap } from "./record";
export { clamp, clamp01, dash, easeInOut, easeOut, glow, lerp, rgba, rrect, span, spaceLabel, sparks, neonRing, TAU, additive, linear };
export type { Ctx, Rgb };
export const HEAD = 52, FULL_H = HEAD + H;
export interface Rec { name: string; snaps: Snap[]; ev: { t: number; k: string; x: number; y: number; r: number; id: number; v: number }[]; [k: string]: unknown }
export const art: Record<string, HTMLImageElement> = {};
export async function loadArt() { const names = ["sky", "sun", "corona", "disc", "rim", ...[1, 2, 3].flatMap((k) => [0, 1, 2, 3].map((i) => `world${k}-${i}`)), ...[0, 1, 2].map((i) => `world4-${i}`)]; await Promise.all(names.map(async (n) => { const i = new Image(); i.src = `/art/${n}.png`; await i.decode(); art[n] = i; })); }
const TILT = -0.32, FLAT = 0.34, GOLD: Rgb = [255, 201, 74], EMBER: Rgb = [255, 138, 42], HOT: Rgb = [255, 72, 48], SHADE: Rgb = [16, 4, 2], STREAM: Rgb[] = [[255, 226, 170], [255, 238, 214], [150, 240, 220], [255, 214, 150], [255, 122, 76], [255, 208, 96]];

/* ---- the camera ---- */
export interface Cam { x: number; y: number; z: number }
/** "ahead": one smooth camera that looks where you are going and leans towards what you are swinging round. "steps": it rests on the world you are at, lets you
 * run across the screen, then swings to the next; it pulls back in steps as you outgrow things. */
export function cameras(rec: Rec, how: "ahead" | "steps"): Cam[] {
  const out: Cam[] = []; let x = rec.snaps[0]![1], y = rec.snaps[0]![2], vx = 0, vy = 0, z = zoomOf(rec.snaps[0]![5]), ox = 0, oy = 0, ovx = 0, ovy = 0, step = rec.snaps[0]![5] * 1.12, hold = -1, calm = 0;
  let zt = zoomOf(step), zv = 0; if (how === "steps") z = zt; void vx; void vy;
  rec.snaps.forEach((s, i) => {
    const [, hx, hy, hvx, hvy, r] = s, bodies = s[15]; let near: { x: number; y: number; r: number; g: number } | null = null, held = false;
    for (let q = 0; q < bodies.length; q += 9) { const br = bodies[q + 5]!; if (br <= r || bodies[q + 6]) continue; const g = (Math.hypot(bodies[q + 3]! - hx, bodies[q + 4]! - hy) - br - r) * z; if (bodies[q] === hold && g < 200) held = true; if (!near || g < near.g) near = { x: bodies[q + 3]!, y: bodies[q + 4]!, r: br, g }; }
    if (how === "ahead") {
      const sp = Math.hypot(hvx, hvy) * z || 1, lead = Math.min(1, sp / 420); // where you are headed
      let tx = (hvx * z / sp) * lead * 92, ty = (hvy * z / sp) * lead * 190; const w = near ? 0.75 * clamp01((150 - near.g) / 110) : 0; // and the world you are held by
      if (near) { const dx = (near.x - hx) * z, dy = (near.y - hy) * z, l = Math.hypot(dx, dy), m = Math.min(1, 150 / l); tx = lerp(tx, dx * m, w); ty = lerp(ty, dy * m, w); }
      tx = clamp(tx, -112, 112); ty = clamp(ty, -225, 195);
      const k = 9, dt = 1 / 60; ovx += ((tx - ox) * k - ovx * 2 * Math.sqrt(k)) * dt; ovy += ((ty - oy) * k - ovy * 2 * Math.sqrt(k)) * dt; ox += ovx * dt; oy += ovy * dt;
      const back = 1 - 0.13 * clamp01((sp - 300) / 300), goal = zoomOf(r) * back; z += (goal - z) * 0.03; x = hx + ox / z; y = hy + oy / z;
    } else {
      if (r > step * 1.32) { step = r * 1.18; zt = zoomOf(step); } if (r < step * 0.62) { step = r * 1.1; zt = zoomOf(step); }
      { const k = 14, dt = 1 / 60; zv += ((Math.log(zt) - Math.log(z)) * k - zv * 2 * Math.sqrt(k)) * dt; z *= Math.exp(zv * dt); }
      if (!held) hold = -1; let tx: number, ty: number; const sp = Math.hypot(hvx, hvy) * z || 1;
      if (near && near.g < 165) { tx = near.x + (hx - near.x) * 0.12; ty = near.y + (hy - near.y) * 0.12; calm = Math.min(1, calm + 0.05); } else { calm = Math.max(0, calm - 0.05); tx = hx + ((hvx * z / sp) * 105) / z; ty = hy + ((hvy * z / sp) * 230) / z; }
      const k = 13, dt = 1 / 60; vx += ((tx - x) * k - (vx - hvx * (1 - calm) * 0.9) * 2 * Math.sqrt(k)) * dt; vy += ((ty - y) * k - (vy - hvy * (1 - calm) * 0.9) * 2 * Math.sqrt(k)) * dt; x += vx * dt; y += vy * dt;
      const mx = (W / 2 - 34 - r * z * 0.8) / z, my = (H / 2 - 92 - r * z * 0.6) / z; x = clamp(x, hx - mx, hx + mx); y = clamp(y, hy - my, hy + my);
    }
    out.push({ x, y, z }); void i;
  });
  return out;
}

/* ---- the sky ---- */
function sky(c: Ctx, cam: Cam, vx: number, vy: number, w: number, h: number) {
  const img = art.sky!, sx = clamp(-(1700 - w) / 2 - cam.x * 0.2, w - 1700, 0), sy = clamp(-(2100 - h) / 2 - cam.y * 0.2, h - 2100, 0); c.drawImage(img, sx, sy);
  // Cold and dark out at the edge, ablaze by the sun.
  const d = Math.hypot(cam.x, cam.y), far = clamp01((d - 500) / 2300); c.fillStyle = `rgba(16,4,10,${(0.08 + 0.36 * far).toFixed(3)})`; c.fillRect(0, 0, w, h);
  const X = w / 2 - cam.x * cam.z, Y = h / 2 - cam.y * cam.z, dx = X - w / 2, dy = Y - h / 2, l = Math.hypot(dx, dy), reach = Math.hypot(w, h) * 0.56, k = l > reach ? reach / l : 1, lit = 1 - far * 0.72;
  additive(c, true); glow(c, w / 2 + dx * k, h / 2 + dy * k, h * 0.9, [255, 106, 26], 0.46 * lit); glow(c, w / 2 + dx * k, h / 2 + dy * k, h * 0.46, [255, 176, 108], 0.36 * lit);
  // Dust in three depths. The nearest lies in the world itself, so it is what shows you how fast you are going.
  for (const [p, n, size, a] of [[0.35, 16, 0.9, 0.5], [0.65, 11, 1.15, 0.6], [1, 11, 1.5, 0.8]] as const) {
    const lg = Math.log2(1 / cam.z), L = Math.floor(lg), f = lg - L; for (const [lev, al] of [[L, 1 - f], [L + 1, f]] as const) {
      if (al < 0.03) continue; const cell = 150 * 2 ** lev, cz = cam.z, ox = cam.x * p, oy = cam.y * p, x0 = Math.floor((ox - w / 2 / cz) / cell), x1 = Math.floor((ox + w / 2 / cz) / cell), y0 = Math.floor((oy - h / 2 / cz) / cell), y1 = Math.floor((oy + h / 2 / cz) / cell);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) for (let i = 0; i < Math.ceil(n / 5); i++) { const h0 = hash(gx * 73 + i * 7 + lev * 1009, gy * 131 + i), px = ((gx + h0) * cell - ox) * cz + w / 2, py = ((gy + hash(gy * 57 + i, gx * 91 + lev * 13)) * cell - oy) * cz + h / 2, b = hash(gx * 11 + i, gy * 17 + lev); c.strokeStyle = `rgba(255,${200 + Math.round(b * 40)},${130 + Math.round(b * 70)},${(a * al * (0.25 + 0.75 * b * b)).toFixed(3)})`; c.lineWidth = size * (0.7 + b * 0.7); c.lineCap = "round"; const m = 0.013 * p; c.beginPath(); c.moveTo(px, py); c.lineTo(px + vx * cz * m + 0.01, py + vy * cz * m + 0.7); c.stroke(); }
    }
  }
  additive(c, false);
}

/* ---- worlds ---- */
export function world(c: Ctx, k: number, hue: number, x: number, y: number, r: number, light: number, stretch = 0, to = 0, t = 0) {
  if (k === SUN) { additive(c, true); glow(c, x, y, r * 4.4, EMBER, 0.36); c.save(); c.translate(x, y); c.rotate(t * 0.05); c.drawImage(art.corona!, -r * 3, -r * 3, r * 6, r * 6); c.restore(); additive(c, false); }
  else glow(c, x, y, r * 1.5 + 5, SHADE, 0.75);
  c.save(); c.translate(x, y); if (stretch > 0) { c.rotate(to); c.scale(1 + stretch * 0.7, 1 - stretch * 0.42); c.rotate(-to); }
  const img = k === SUN ? art.sun! : art[`world${k}-${hue % (k === 4 ? 3 : 4)}`]!, d = r * (k === SUN ? 1.02 : 1.04); c.rotate(k === SUN ? t * 0.06 : light); c.drawImage(img, -d, -d, d * 2, d * 2); c.restore();
}
function disc(c: Ctx, x: number, y: number, r: number, spin: number, near: boolean, a: number) { const d = r * 3.35; c.save(); c.translate(x, y); c.rotate(TILT); c.beginPath(); c.rect(-d, near ? 0 : -d, d * 2, d); c.clip(); c.scale(1, FLAT); c.globalAlpha *= a; additive(c, true); c.rotate(spin); c.drawImage(art.disc!, -d, -d, d * 2, d * 2); c.restore(); }
export function hole(c: Ctx, x: number, y: number, r: number, spin: number, heat = 0, a = 1) {
  if (r <= 0.2) return; const was = c.globalAlpha; c.globalAlpha = was * a; glow(c, x, y, r * 5.2, SHADE, 0.8); additive(c, true); glow(c, x, y, r * (6.4 + heat * 2), EMBER, 0.2 + heat * 0.25); additive(c, false);
  disc(c, x, y, r, spin, false, 0.8); c.fillStyle = "#000"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); additive(c, true); c.save(); c.translate(x, y); c.rotate(TILT); c.drawImage(art.rim!, -r * 3, -r * 3, r * 6, r * 6); c.restore(); additive(c, false); disc(c, x, y, r, spin, true, 0.85); c.globalAlpha = was;
}
/** A world's pull, drawn: rings that slide in towards it, out to where it stops. A world you can eat has none, so no rings means food. */
function well(c: Ctx, x: number, y: number, r: number, t: number, a: number) {
  const out = wellOf(r); for (let i = 0; i < 4; i++) { const k = ((i / 4 + 1 - ((t * 0.34) % 1)) % 1), at = r + 3 + out * k ** 1.25; c.strokeStyle = `rgba(255,214,150,${(a * 0.5 * (1 - k) ** 1.1 * Math.min(1, k * 6 + 0.15)).toFixed(3)})`; c.lineWidth = 1.1 + 1.4 * (1 - k); c.beginPath(); c.arc(x, y, at, 0, TAU); c.stroke(); }
}
function rim(c: Ctx, x: number, y: number, r: number, used: number, a: number) {
  const wide = clamp(r * 0.07, 2, 5), at = r - wide / 2, part = TAU / RIM, gap = Math.min(0.05, 1.2 / r); c.lineCap = "butt";
  for (const fresh of [false, true]) { c.beginPath(); let any = false; for (let i = 0; i < RIM; i++) { if ((((used >> i) & 1) === 0) !== fresh) continue; const f = i * part + gap; c.moveTo(x + Math.cos(f) * at, y + Math.sin(f) * at); c.arc(x, y, at, f, (i + 1) * part - gap); any = true; } if (!any) continue; c.strokeStyle = fresh ? `rgba(255,232,150,${(0.95 * a).toFixed(2)})` : `rgba(28,8,4,${(0.86 * a).toFixed(2)})`; c.lineWidth = wide; c.stroke(); }
}
/** Matter streaming off: more strands, and brighter, the closer you fly. */
function stream(c: Ctx, x: number, y: number, r: number, hx: number, hy: number, hr: number, rgb: Rgb, t: number, close: number) {
  const n = Math.round(4 + 14 * close), wide = clamp(hr / 14, 0.6, 1.9) * (0.5 + close * 0.9), to = Math.atan2(hy - y, hx - x), a = 0.25 + 1.3 * close; c.lineCap = "round";
  for (let q = 0; q < n; q++) { const side = n > 1 ? (q / (n - 1)) * 2 - 1 : 0, x0 = x + Math.cos(to + side * 0.7) * r * 0.95, y0 = y + Math.sin(to + side * 0.7) * r * 0.95, turn = 1.7 + hash(q, 3) * 0.7, a0 = Math.atan2(y0 - hy, x0 - hx), d0 = Math.hypot(x0 - hx, y0 - hy); c.beginPath();
    for (let i = 0; i <= 14; i++) { const p = i / 14, d = lerp(d0, hr * 1.2, p ** 0.8), at = a0 + turn * p * p, px = hx + Math.cos(at) * d, py = hy + Math.sin(at) * d * lerp(1, 0.72, p); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    const beat = 0.75 + 0.25 * Math.sin(t * 13 + q * 1.9); c.strokeStyle = rgba(rgb, 0.3 * a * beat); c.lineWidth = 3.8 * wide; c.stroke(); c.strokeStyle = `rgba(255,246,226,${Math.min(1, 0.36 * a * beat).toFixed(3)})`; c.lineWidth = 1.2 * wide; c.stroke(); }
}

/** One ribbon, never overlapping itself, so it has no seams: wide and white at your back when you are fast, a thread when you are not. */
function trail(c: Ctx, rec: Rec, i: number, X: (v: number) => number, Y: (v: number) => number, R: number, z: number, sp: number) {
  const n = 48, fast = clamp01((sp - 250) / 330), p: [number, number][] = []; for (let j = 0; j <= n && i - j >= 0; j++) { const a = at(rec, i - j); if (a[6] > 0) break; const q: [number, number] = [X(a[1]), Y(a[2])], l = p.at(-1); if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) > 40) break; p.push(q); }
  if (p.length < 4) return; const side = (j: number, s: number): [number, number] => { const a = p[Math.max(0, j - 1)]!, b = p[Math.min(p.length - 1, j + 1)]!, l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, w = R * lerp(0.42, 0.86, fast) * (1 - j / n) ** 0.8 * s; return [p[j]![0] - ((a[1] - b[1]) / l) * w, p[j]![1] + ((a[0] - b[0]) / l) * w]; };
  additive(c, true); for (const [s, al] of [[1, 0.2], [0.78, 0.2], [0.55, 0.26], [0.3, 0.4]] as const) for (let j = 0; j < p.length - 1; j++) { const k = 1 - j / n, A = side(j, s), B = side(j, -s), C = side(j + 1, -s), D = side(j + 1, s); c.fillStyle = `rgba(255,${Math.round(lerp(130, 232, fast * k))},${Math.round(lerp(50, 180, fast * k))},${(al * k ** 1.5 * lerp(0.35, 1, fast)).toFixed(3)})`; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(D[0], D[1]); c.fill(); } additive(c, false); void z;
}

/** A rock you can carry: a gold edge, on dark, so it is never lost against your own light. */
function rock(c: Ctx, k: number, hue: number, x: number, y: number, r: number, light: number, t: number) { const R = Math.max(r, 7); glow(c, x, y, R * 2.4, [16, 4, 2], 0.95); world(c, k, hue, x, y, R, light); c.strokeStyle = "#FFE08A"; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, R + 2.4, 0, TAU); c.stroke(); additive(c, true); neonRing(c, x, y, R + 4.5 + Math.sin(t * 7) * 1.2, 1, GOLD, 0.6); additive(c, false); }

/* ---- one frame of play ---- */
export interface Opts { rec: Rec; cams: Cam[]; i: number; caption?: { text: string; a: number; sub?: string }; title?: string; ghost?: Rec; stickAt?: [number, number]; noHud?: boolean; noMap?: boolean; clock?: number; end?: number; score?: number }
const at = (rec: Rec, i: number) => rec.snaps[clamp(Math.round(i), 0, rec.snaps.length - 1)]!;
export const progress = (r: number) => clamp01(Math.log(Math.max(START_R, r) / START_R) / Math.log(SUN_R / START_R));
export const points = (r: number) => Math.min(149, Math.round(150 * progress(r)));

export function play(c: Ctx, o: Opts) {
  const { rec, i } = o, s = at(rec, i), cam = o.cams[clamp(Math.round(i), 0, o.cams.length - 1)]!, w = W, h = H, t = s[0], [, hx, hy, vx, vy, r, held, safe, ax, ay] = s, z = cam.z;
  const X = (x: number) => w / 2 + (x - cam.x) * z, Y = (y: number) => h / 2 + (y - cam.y) * z, R = r * z, cx = X(hx), cy = Y(hy), end = o.end ?? 0;
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = "#12040A"; c.fillRect(0, 0, w, h);
  const c0 = o.cams[Math.max(0, Math.round(i) - 2)]!, cvx = (cam.x - c0.x) * 30, cvy = (cam.y - c0.y) * 30; sky(c, cam, cvx, cvy, w, h);
  const evs = rec.ev, last = (k: string, within: number) => { for (let q = evs.length - 1; q >= 0; q--) { const e = evs[q]!; if (e.k === k && t >= e.t - 0.001 && t - e.t < within) return e; } return null; };
  const out = end > 0 ? easeInOut(span(end, 0.05, 0.45)) : 0; if (out) { c.fillStyle = `rgba(18,4,2,${(0.72 * out).toFixed(3)})`; c.fillRect(0, 0, w, h); }
  const fall = last("fall", 0.35), hit = last("hit", 0.3), shake = fall ? 9 * (1 - (t - fall.t) / 0.35) : hit ? 7 * (1 - (t - hit.t) / 0.3) : 0; c.save(); if (shake) c.translate((hash(Math.round(i), 1) - 0.5) * shake * 2, (hash(Math.round(i), 2) - 0.5) * shake * 2);
  // The orbits: thin lines that stand still in space, so you can see yourself cross them.
  c.lineWidth = 1.2; for (const g of RINGS) { c.strokeStyle = "rgba(255,206,140,0.17)"; c.beginPath(); c.arc(X(0), Y(0), g.a * z, 0, TAU); c.stroke(); }
  dash(c, [3, 9]); c.strokeStyle = "rgba(255,236,190,0.5)"; c.lineWidth = 1.4; c.beginPath(); c.arc(X(0), Y(0), (EDGE + 60) * z, 0, TAU); c.stroke(); dash(c, []);
  const B: { id: number; k: number; hue: number; x: number; y: number; r: number; wx: number; wy: number; wr: number; st: number; shot: number; rim: number }[] = [], q = s[15]; for (let j = 0; j < q.length; j += 9) { const b = { id: q[j]!, k: q[j + 1]!, hue: q[j + 2]!, wx: q[j + 3]!, wy: q[j + 4]!, wr: q[j + 5]!, x: X(q[j + 3]!), y: Y(q[j + 4]!), r: q[j + 5]! * z, st: q[j + 6]!, shot: q[j + 7]!, rim: q[j + 8]! }; if (b.x < -b.r * 4 - 60 || b.y < -b.r * 4 - 60 || b.x > w + b.r * 4 + 60 || b.y > h + b.r * 4 + 60) continue; B.push(b); }
  B.sort((a, b) => b.r - a.r);
  // Your trail: longer and whiter the faster you go.
  if (!end) trail(c, rec, i, X, Y, R, z, Math.hypot(vx, vy) * z);
  for (const b of B) if (!end && !b.st && b.wr > r && !b.shot) well(c, b.x, b.y, b.r, t, 0.85 * clamp01(1.5 - (Math.hypot(b.x - cx, b.y - cy) - b.r) / 420));
  const fall0 = last("fall", 1.6), swallowedBy = held > 0 ? s[14] : -1;
  for (const b of B) {
    let { x, y, r: br } = b; const to = Math.atan2(cy - y, cx - x), gap = Math.hypot(x - cx, y - cy) - br - R;
    if (end > 0 && b.k !== SUN) { const pull = easeIn(span(end, 0.05 + hash(b.id, 1) * 0.1, 0.55 + hash(b.id, 2) * 0.3)); if (pull > 0.99) continue; const d = Math.hypot(x - cx, y - cy) * (1 - pull), a = to + Math.PI + pull * 2.2; x = cx + Math.cos(a) * d; y = cy + Math.sin(a) * d; br *= 1 - pull * 0.8; }
    if (b.shot && b.st === 0 && b.wr < r) { additive(c, true); glow(c, x, y, br * 2.6 + 8, GOLD, 0.55 + 0.2 * Math.sin(t * 6)); additive(c, false); }
    if (b.st === 4) { additive(c, true); for (let j = 1; j < 11; j++) { const e = at(rec, i - j)[15]; let k = -1; for (let m = 0; m < e.length; m += 9) if (e[m] === b.id) k = m; if (k < 0) break; glow(c, X(e[k + 3]!), Y(e[k + 4]!), br * (2.4 - j * 0.15), GOLD, 0.6 * (1 - j / 11)); } additive(c, false); }
    if (b.shot && b.wr < r && !end) { if (b.st !== 3) rock(c, b.k, b.hue, x, y, br, Math.atan2(Y(0) - y, X(0) - x), t); }
    else world(c, b.k, b.hue, x, y, br, Math.atan2(Y(0) - y, X(0) - x), b.st === 1 ? clamp01(1 - gap / Math.max(8, br)) : 0, to, t);
    if (b.k !== SUN || b.wr > r) { if (!end && b.wr > r && !b.shot && !b.st) { const near = 1 - clamp01((gap - 62) / 60); if (near > 0.02) rim(c, x, y, br, b.rim, near); } }
    if (b.id === swallowedBy) { const k = 1 - clamp01(held / 0.5); c.fillStyle = `rgba(0,0,0,${(0.5 * (1 - k)).toFixed(2)})`; c.beginPath(); c.arc(x, y, br, 0, TAU); c.fill(); for (let j = 0; j < 3; j++) neonRing(c, x, y, br * (0.25 + 0.8 * ((j / 3 + 1 - ((t * 1.5) % 1)) % 1)), 2, HOT, 0.6); }
  }
  if (s[11] >= 0 && !end && held <= 0) { const b = B.find((e) => e.id === s[11]); if (b) { additive(c, true); stream(c, b.x, b.y, b.r, cx, cy, R, STREAM[b.k]!, t, s[12]); const a = Math.atan2(cy - b.y, cx - b.x); glow(c, b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, 10 + R * (0.6 + s[12]), STREAM[b.k]!, 0.2 + 0.75 * s[12]); additive(c, false); } }
  if (o.ghost) { const g = at(o.ghost, i), gx = X(g[1]), gy = Y(g[2]); c.save(); c.globalAlpha = 0.62; for (let j = 30; j > 0; j--) { const a = at(o.ghost, i - j); c.fillStyle = `rgba(206,222,255,${(0.35 * (1 - j / 30)).toFixed(3)})`; c.beginPath(); c.arc(X(a[1]), Y(a[2]), R * 0.5 * (1 - j / 34), 0, TAU); c.fill(); } c.fillStyle = "rgba(12,16,34,0.9)"; c.strokeStyle = "#CFE0FF"; c.lineWidth = 2.5; c.beginPath(); c.arc(gx, gy, g[5] * z, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  if (end > 0) { const e = evs.find((q) => q.k === "sun"), k = span(end, 0, 0.17); if (e && k < 1) { const x = lerp(X(e.x), cx, easeIn(k)), y = lerp(Y(e.y), cy, easeIn(k)); world(c, SUN, 0, x, y, e.r * z * (1 - 0.85 * k), 0, k * 1.3, Math.atan2(cy - y, cx - x), t); } }
  if (end > 0) win(c, cx, cy, lerp(R, 84, easeInOut(span(end, 0, 0.42))), end, t);
  else if (held <= 0) hole(c, cx, cy, R, t * (0.9 + s[13] * 1.2), s[13], safe > 0 && s[14] >= 0 && Math.floor(safe * 12) % 2 ? 0.5 : 1);
  // Swallowed: you are pulled out thin, round and down, a last ember going out in the dark of it.
  if (held > 0 && !end && fall0) { const b = B.find((e) => e.id === s[14]), k = clamp01((t - fall0.t) / 0.42); if (b) { const a = Math.atan2(Y(fall0.y) - b.y, X(fall0.x) - b.x) + easeIn(k) * 3.4, d = b.r * lerp(1, 0.08, easeInOut(k)), px = b.x + Math.cos(a) * d, py = b.y + Math.sin(a) * d; additive(c, true); for (let j = 0; j < 16; j++) { const q = Math.max(0, k - j * 0.03), aa = a - (easeIn(k) - easeIn(q)) * 3.4, dd = b.r * lerp(1, 0.08, easeInOut(q)); glow(c, b.x + Math.cos(aa) * dd, b.y + Math.sin(aa) * dd, R * (1.1 - j * 0.05), EMBER, 0.3 * (1 - j / 16)); } additive(c, false); hole(c, px, py, Math.max(5, R * lerp(0.85, 0.16, easeInOut(k))), t * 4, 1, 1 - 0.35 * k); } }
  // Rocks carried: the ring they ride, and the line this one would leave on.
  const carriedRocks = B.filter((b) => b.st === 3); if (carriedRocks.length && !end) { const d = Math.hypot(carriedRocks[0]!.x - cx, carriedRocks[0]!.y - cy); dash(c, [2, 7]); c.strokeStyle = "rgba(255,226,150,0.6)"; c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, d, 0, TAU); c.stroke(); dash(c, []); for (const b of carriedRocks) { const p = at(rec, i - 3)[15]; let k = -1; for (let m = 0; m < p.length; m += 9) if (p[m] === b.id) k = m; if (k >= 0) { const a1 = Math.atan2(b.wy - hy, b.wx - hx), s3 = at(rec, i - 3), a0 = Math.atan2(p[k + 4]! - s3[2], p[k + 3]! - s3[1]); let da = a1 - a0; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; c.strokeStyle = "rgba(255,240,190,0.95)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.arc(cx, cy, d, a1, a1 - Math.sign(da) * 0.9, da > 0); c.stroke(); } rock(c, b.k, b.hue, b.x, b.y, b.r, 0, t); } }
  // What just happened
  if (!end) for (const e of evs) { const age = t - e.t; if (age < 0 || age > 1.1) continue; const x = X(e.x), y = Y(e.y);
    if (e.k === "eat" && age < 0.42) { additive(c, true); neonRing(c, cx, cy, R * (1.05 + easeOut(age / 0.42) * clamp(e.r / r, 0.35, 1) * 1.1), 1 + 1.6 * clamp(e.r / r, 0, 1), GOLD, 0.75 * (1 - age / 0.42)); additive(c, false); }
    if (e.k === "hit" && age < 0.9) { additive(c, true); const g = e.r * z; glow(c, x, y, g * 3.6, [255, 236, 190], 1 - clamp01(age / 0.4)); neonRing(c, x, y, g * (0.6 + easeOut(age / 0.7) * 2.2), 4, GOLD, 1 - clamp01(age / 0.7)); neonRing(c, x, y, g * (0.4 + easeOut(age / 0.9) * 1.5), 2.4, HOT, 1 - clamp01(age / 0.9)); sparks(c, x, y, 44, g * 3.4, (age + 0.03) / 0.93, 7, ["#FFF6DA", "#FFD27A", "#FF8A3A"], 2.4); additive(c, false); }
    if (e.k === "catch" && age < 0.5) { additive(c, true); neonRing(c, cx, cy, (R + 34) * (1.25 - 0.25 * easeOut(age / 0.5)), 2.4, GOLD, 1 - age / 0.5); additive(c, false); }
    if (e.k === "out" && age < 0.5) { additive(c, true); glow(c, x, y, 120, HOT, 0.8 * (1 - age / 0.5)); sparks(c, x, y, 26, 130, (age + 0.02) / 0.52, 5, ["#FFD27A", "#FF8A3A", "#FFFFFF"], 1.8); additive(c, false); } }
  c.restore();
  const f2 = last("fall", 1.3); if (f2 && !end) { const a = t - f2.t; edgeFlush(c, w, h, HOT, 0.85 * (1 - a / 1.3)); if (held > 0) { c.fillStyle = "rgba(6,0,2,0.28)"; c.fillRect(0, 0, w, h); } }
  if (!o.noHud) hud(c, s, B.length ? X(0) : 0, Y(0), B, z, cx, cy, end, carriedRocks.length, o.noMap ? null : rec, i);
  if (o.caption && o.caption.a > 0.01) caption(c, o.caption.text, o.caption.a, o.caption.sub);
  if (o.stickAt && !end) thumb(c, o.stickAt[0], o.stickAt[1], ax, ay, rec, i);
  c.restore();
}
export function caption(c: Ctx, text: string, a: number, sub?: string, y = 116) { spaceLabel(c, text, W / 2, y, 21, "#FFF3D2", a); if (sub) spaceLabel(c, sub, W / 2, y + 26, 15, "#FFD79A", a); }
/** The thumb: a stick that is wherever it went down, 36 px to full lean; past that the middle comes along, so it never runs off the screen. */
export function thumb(c: Ctx, x: number, y: number, ax: number, ay: number, rec: Rec, i: number) {
  const m = Math.hypot(ax, ay), on = m > 0.06; c.save(); c.strokeStyle = `rgba(255,240,210,${on ? 0.5 : 0.22})`; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 38, 0, TAU); c.stroke(); c.fillStyle = on ? "rgba(255,246,228,0.4)" : "rgba(255,246,228,0.1)"; c.strokeStyle = on ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)"; c.lineWidth = 2.2; c.beginPath(); c.arc(x + ax * 36, y + ay * 36, 19, 0, TAU); c.fill(); c.stroke();
  const t = at(rec, i)[0], e = rec.ev.filter((q) => q.k === "throw" && t >= q.t - 0.06 && t - q.t < 0.5).at(-1); if (e) { const k = clamp01((t - e.t + 0.06) / 0.5), tx = W - 82, ty = y - 40; c.globalAlpha = 1 - k; c.fillStyle = "rgba(255,246,228,0.55)"; c.beginPath(); c.arc(tx, ty, 21, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.beginPath(); c.arc(tx, ty, 21 + easeOut(k) * 34, 0, TAU); c.stroke(); } c.restore();
}
function win(c: Ctx, x: number, y: number, r: number, end: number, t: number) {
  additive(c, true); const flash = 1 - clamp01(end / 0.16); if (flash > 0) glow(c, x, y, 620 * (0.5 + end * 3), [255, 236, 190], flash);
  for (let i = 0; i < 30; i++) { const a0 = (i / 30) * TAU, k = span(end, hash(i, 5) * 0.2, 0.55 + hash(i, 6) * 0.3); if (k <= 0 || k >= 1) continue; c.beginPath(); for (let p = 0; p <= 12; p++) { const kk = clamp01(k + p * 0.012), d = lerp(330, r, easeIn(kk) * 0.4 + kk * 0.6), a = a0 + kk * 4.4; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.86; if (p) c.lineTo(px, py); else c.moveTo(px, py); } c.strokeStyle = `rgba(255,${190 + (i % 3) * 20},110,${(0.5 * Math.sin(k * Math.PI)).toFixed(3)})`; c.lineWidth = 2.4; c.stroke(); }
  additive(c, false);
  const jet = easeOut(span(end, 0.38, 0.6)); if (jet > 0) { additive(c, true); for (const d of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(TILT + (d < 0 ? 0 : Math.PI)); const len = 330 * jet; c.fillStyle = linear(c, 0, -r, 0, -r - len, [[0, "rgba(255,236,190,0.9)"], [0.4, "rgba(255,160,60,0.5)"], [1, "rgba(255,90,30,0)"]]); c.beginPath(); c.moveTo(-9, -r * 0.7); c.quadraticCurveTo(-4, -r - len * 0.5, -26, -r - len); c.lineTo(26, -r - len); c.quadraticCurveTo(4, -r - len * 0.5, 9, -r * 0.7); c.fill(); c.restore(); } additive(c, false); }
  hole(c, x, y, r, t * 2.4 + end * 5, 1);
}
/* ---- the counters: how near you are to the sun's size, the way to the sun, where you are in the system ---- */
function hud(c: Ctx, s: Snap, sx: number, sy: number, B: { k: number; r: number }[], z: number, cx: number, cy: number, end: number, carried: number, rec: Rec | null, i: number) {
  hudShade(c, W); const p = end ? 1 : progress(s[5]), x0 = 16, x1 = 232, y = 24; c.lineCap = "round"; c.strokeStyle = "rgba(255,226,180,0.24)"; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  const x = lerp(x0, x1, p); c.strokeStyle = "#FFC94A"; c.beginPath(); c.moveTo(x0, y); c.lineTo(x, y); c.stroke(); additive(c, true); glow(c, x1 + 15, y, 24, EMBER, 0.7); additive(c, false); c.drawImage(art.sun!, x1 + 4, y - 11, 22, 22); c.fillStyle = "#000"; c.strokeStyle = "#FFE3A0"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6.5, 0, TAU); c.fill(); c.stroke();
  for (let k = 0; k < carried; k++) { additive(c, true); glow(c, x0 + 8 + k * 20, y + 24, 14, GOLD, 0.7); additive(c, false); c.drawImage(art["world1-3"]!, x0 + k * 20, y + 16, 16, 16); }
  if (rec) { const mx = W - 42, my = 44, R = 30, k = R / (EDGE + 60); c.fillStyle = "rgba(14,4,6,0.62)"; c.beginPath(); c.arc(mx, my, R + 4, 0, TAU); c.fill(); for (const g of RINGS) { c.strokeStyle = "rgba(255,206,140,0.22)"; c.lineWidth = 0.8; c.beginPath(); c.arc(mx, my, g.a * k, 0, TAU); c.stroke(); } c.strokeStyle = "rgba(255,230,170,0.85)"; c.lineWidth = 1.5; c.beginPath(); for (let j = 0; j <= i; j += 12) { const q = at(rec, j); if (j) c.lineTo(mx + q[1] * k, my + q[2] * k); else c.moveTo(mx + q[1] * k, my + q[2] * k); } c.stroke(); additive(c, true); glow(c, mx, my, 10, EMBER, 0.9); additive(c, false); c.fillStyle = "#FFC24A"; c.beginPath(); c.arc(mx, my, 3.4, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(mx + s[1] * k, my + s[2] * k, 2.8, 0, TAU); c.fill(); }
  const sun = SUN_R * z; void B; if (!end && (sx < -sun || sy < -sun || sx > W + sun || sy > H + sun)) { const a = Math.atan2(sy - H / 2, sx - W / 2), reach = Math.min((W / 2 - 20) / Math.max(0.001, Math.abs(Math.cos(a))), (H / 2 - 96) / Math.max(0.001, Math.abs(Math.sin(a)))), x2 = W / 2 + Math.cos(a) * reach, y2 = H / 2 + Math.sin(a) * reach; additive(c, true); glow(c, x2, y2, 26, EMBER, 0.6); additive(c, false); c.drawImage(art.sun!, x2 - 8, y2 - 8, 16, 16); c.save(); c.translate(x2, y2); c.rotate(a); c.fillStyle = "#FFE3A0"; c.beginPath(); c.moveTo(17, 0); c.lineTo(10, -5); c.lineTo(10, 5); c.fill(); c.restore(); } void cx; void cy;
}
/** The app's live header (Hybrid A): the timer ring round the game's motif, the name, the score. Under ten seconds the motif gives way to red digits. */
export function header(c: Ctx, left: number, score: number, name = "Swallow the Sun", total = CLOCK, colour = "#E2C07A") {
  const f = clamp01(left / total), last = left <= 10, col = last ? "#E5484D" : f > 0.75 ? "#2FBF71" : f > 0.5 ? "#8BD86A" : f > 0.25 ? "#F2D04B" : "#F28C38"; c.fillStyle = "#06080F"; c.fillRect(0, 0, W, HEAD); const x = 31, y = 26;
  c.lineWidth = 3.4; c.strokeStyle = "#1E2640"; c.beginPath(); c.arc(x, y, 20.5, 0, TAU); c.stroke(); c.lineCap = "round"; c.strokeStyle = col; c.beginPath(); c.arc(x, y, 20.5, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke();
  if (last) { c.fillStyle = "#E5484D"; c.font = "900 22px Archivo"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(Math.ceil(left)), x, y + 1); }
  else { c.save(); c.translate(x - 14, y - 14); c.scale(28 / 24, 28 / 24); for (const [d, main] of MOTIF_PARTS.swallow as unknown as [string, boolean][]) { c.fillStyle = main ? "#22E4FF" : "#A9C2E8"; c.fill(new Path2D(d), "evenodd"); } c.restore(); }
  c.fillStyle = "#EEF2FF"; c.font = "800 20px Archivo"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(name, 65, y + 1); c.fillStyle = colour; c.font = "800 24px ArchivoWide"; c.textAlign = "right"; c.fillText(String(score), 334, y + 1); c.strokeStyle = "#1E2640"; c.lineWidth = 1; c.beginPath(); c.moveTo(345, 12); c.lineTo(345, 40); c.stroke(); c.fillStyle = "#B5C6DD"; for (const d of [-6, 0, 6]) { c.beginPath(); c.arc(367, y + d, 1.9, 0, TAU); c.fill(); }
}
void radial;
