/** Mockup page only: the scene player and the small drawing kit the idea scenes share. */
export type C = CanvasRenderingContext2D;
export interface Env {
  /** Seconds into the scene. */
  t: number;
  /** The game's own canvas, in the units its renderer draws in. */
  g: C;
  size: { width: number; height: number };
  /** A copy of the live state to set the pieces out on. */
  s: any;
  /** Draws the game's own picture of a state (the copy by default). */
  base: (state?: any) => void;
  /** A clear layer over the whole 390 x 844 screen, in screen px. */
  o: C;
  /** The same layer in the game canvas's units. */
  w: C;
  /** Memory for the scene (a sim stepped once per frame, say). */
  mem: any;
  /** The game canvas's box on the screen. */
  box: { x: number; y: number; w: number; h: number };
}
export interface Idea {
  /** Seconds of the real run to play before the scene starts. */
  from: number;
  secs: number;
  /** The strip's frames, in scene seconds. */
  at: number[];
  draw: (e: Env) => void;
  /** Drive the game's own state each frame instead of a frozen copy. */
  live?: boolean;
  /** The strip needs the half second before each frame drawn too (trails the game remembers). */
  walk?: boolean;
  threeD?: boolean;
  msLeft?: number;
  /** The header's live score at this moment. */
  score?: (t: number) => number;
}
export type Scene = Record<string, Idea>;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const outCubic = (k: number) => 1 - (1 - k) ** 3;
export const inQuad = (k: number) => k * k;
export const outBack = (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
export const pulse = (t: number, hz = 1) => 0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2);
export const rnd = (n: number) => { let x = Math.imul((n | 0) + 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
export type P = readonly [number, number];
/** A point a share `k` of the way along a polyline, and its heading. */
export function along(pts: readonly P[], k: number): { x: number; y: number; a: number } {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  let d = clamp(k) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]! || i === lens.length - 1) { const a = pts[i]!, b = pts[i + 1]!, u = lens[i] ? clamp(d / lens[i]!) : 0; return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
    d -= lens[i]!;
  }
  return { x: pts[0]![0], y: pts[0]![1], a: 0 };
}
/** A smooth curve through the points, as a polyline. */
export function curve(pts: readonly P[], n = 16, closed = false): P[] {
  const out: P[] = [];
  const m = pts.length, get = (i: number) => (closed ? pts[(i + m) % m]! : pts[clamp(i, 0, m - 1)]!);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let j = 0; j < n; j++) { const u = j / n, u2 = u * u, u3 = u2 * u; const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  }
  out.push(closed ? out[0]! : pts[m - 1]!);
  return out;
}
export const within = (c: C, f: () => void) => { c.save(); f(); c.restore(); };
export function path(c: C, pts: readonly P[], close = false) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); }
export function line(c: C, pts: readonly P[], colour: string, width: number, o: { glow?: number; a?: number; dash?: number[]; off?: number; cap?: CanvasLineCap } = {}) {
  within(c, () => { c.globalAlpha *= o.a ?? 1; c.lineCap = o.cap ?? "round"; c.lineJoin = "round"; c.lineWidth = width; c.strokeStyle = colour; if (o.dash) { c.setLineDash(o.dash); c.lineDashOffset = o.off ?? 0; } if (o.glow) { c.shadowColor = colour; c.shadowBlur = o.glow * blurK(c); } path(c, pts); c.stroke(); });
}
/** Shadows ignore the transform, so blur is given in the canvas's own units. */
export const blurK = (c: C) => { const m = c.getTransform(); return Math.hypot(m.a, m.b); };
export function disc(c: C, x: number, y: number, r: number, colour: string | CanvasGradient, o: { glow?: number; a?: number; ring?: string; w?: number } = {}) {
  within(c, () => { c.globalAlpha *= o.a ?? 1; c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, 7); if (o.glow) { c.shadowColor = o.ring ?? (colour as string); c.shadowBlur = o.glow * blurK(c); } if (o.ring) { c.strokeStyle = o.ring; c.lineWidth = o.w ?? 2; c.stroke(); } else { c.fillStyle = colour; c.fill(); } });
}
/** Soft light, added to what is under it. */
export function light(c: C, x: number, y: number, r: number, rgb: string, a = 0.6) {
  within(c, () => { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.35, `rgba(${rgb},${a * 0.38})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); });
}
/** A burst of sparks thrown `age` seconds ago. */
export function sparks(c: C, x: number, y: number, age: number, o: { n?: number; colours?: string[]; speed?: number; life?: number; size?: number; dir?: number; spread?: number; seed?: number; g?: number; square?: boolean } = {}) {
  const life = o.life ?? 0.7;
  if (age < 0 || age > life) return;
  const n = o.n ?? 18, cs = o.colours ?? ["#FFF3C4", "#FFCF68", "#FF8A3D"];
  within(c, () => { for (let i = 0; i < n; i++) { const a = (o.dir ?? 0) + (rnd(i * 7 + (o.seed ?? 1)) - 0.5) * (o.spread ?? Math.PI * 2), v = (o.speed ?? 160) * (0.35 + 0.65 * rnd(i * 13 + 5 + (o.seed ?? 1))), k = age / life, d = v * age * (1 - 0.35 * k); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 0.5 * (o.g ?? 90) * age * age; const r = (o.size ?? 3) * (1 - k) * (0.5 + rnd(i + 3)); c.globalAlpha = 1 - k * k; c.fillStyle = cs[i % cs.length]!; if (o.square) c.fillRect(px - r, py - r, r * 2, r * 2); else { c.beginPath(); c.arc(px, py, Math.max(0.1, r), 0, 7); c.fill(); } } });
}
export function ring(c: C, x: number, y: number, age: number, o: { r?: number; life?: number; colour?: string; w?: number } = {}) {
  const life = o.life ?? 0.5; if (age < 0 || age > life) return; const k = age / life;
  disc(c, x, y, (o.r ?? 60) * outCubic(k), "#000", { ring: o.colour ?? "#FFE7A3", w: (o.w ?? 5) * (1 - k), a: 1 - k, glow: 6 });
}
export function text(c: C, s: string, x: number, y: number, px: number, colour = "#fff", o: { weight?: number; align?: CanvasTextAlign; shadow?: string; a?: number; font?: string } = {}) {
  within(c, () => { c.globalAlpha *= o.a ?? 1; c.font = `${o.weight ?? 800} ${px}px ${o.font ?? "Archivo, system-ui"}`; c.textAlign = o.align ?? "center"; c.textBaseline = "middle"; if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = 4 * blurK(c); } c.fillStyle = colour; c.fillText(s, x, y); });
}
/** The player's thumb, for the picture only (never part of the game's screen). */
export function thumb(c: C, x: number, y: number, down = 1, o: { trail?: readonly P[]; a?: number } = {}) {
  within(c, () => {
    c.globalAlpha *= o.a ?? 1;
    if (o.trail && o.trail.length > 1) { const n = o.trail.length; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(o.trail[i - 1]![0], o.trail[i - 1]![1]); c.lineTo(o.trail[i]![0], o.trail[i]![1]); c.strokeStyle = `rgba(255,255,255,${0.42 * (i / n)})`; c.lineWidth = 5 + 11 * (i / n); c.lineCap = "round"; c.stroke(); } }
    const r = 23 - 3 * down;
    c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.lineWidth = 6; c.strokeStyle = "rgba(6,12,24,0.42)"; c.stroke();
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = `rgba(255,255,255,${0.16 + 0.26 * down})`; c.fill(); c.lineWidth = 2.5; c.strokeStyle = `rgba(255,255,255,${0.55 + 0.4 * down})`; c.stroke();
    if (down > 0.5) { c.beginPath(); c.arc(x, y, r + 7, 0, 7); c.lineWidth = 1.5; c.strokeStyle = "rgba(255,255,255,0.4)"; c.stroke(); }
  });
}
export const rrect = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/** Pieces keyed by name moving between laid-out positions. A key lists only what changes. */
export interface Spot { x: number; y: number; w?: number; h?: number; turn?: number; down?: number; glow?: number; mint?: number; dim?: number; lift?: number; z?: number; a?: number; shade?: number }
export interface Key { t: number; ms?: number; gap?: number; arc?: number; to: Record<string, Partial<Spot>> }
export function pieces(keys: readonly Key[], t: number, w0 = 0, h0 = 0): { id: string; s: Required<Spot> }[] {
  const now = new Map<string, any>();
  for (const key of keys) {
    let i = 0;
    for (const [id, to] of Object.entries(key.to)) {
      const from = now.get(id) ?? { x: to.x ?? 0, y: to.y ?? 0, w: w0, h: h0, turn: 0, down: 0, glow: 0, mint: 0, dim: 0, lift: 0, z: 0, a: 1, shade: 0, ...to };
      const start = key.t + i++ * (key.gap ?? 0), k = smooth(seg(t, start, start + (key.ms ?? 420) / 1000));
      if (t < key.t && now.has(id)) continue;
      const next = { ...from };
      if (k > 0 || !now.has(id)) for (const f of Object.keys(to)) next[f] = f === "z" ? (k > 0.02 ? (to as any).z : from.z) : lerp(from[f], (to as any)[f], now.has(id) ? k : 1);
      if (k > 0 && k < 1 && now.has(id) && (to.x !== undefined || to.y !== undefined)) { next.lift = Math.max(next.lift, Math.sin(Math.PI * k)); next.y -= (key.arc ?? 0) * Math.sin(Math.PI * k); next.z += 100; }
      if (now.has(id) || t >= key.t || key === keys[0]) now.set(id, next);
    }
  }
  return [...now].map(([id, s]) => ({ id, s })).sort((a, b) => a.s.z - b.s.z);
}

// ------------------------------------------------------------------------------------------------ the player
const W = window as any;
let over: HTMLCanvasElement | null = null;
const frozen = new Map<string, any>();
const mem = new Map<string, any>();
function clone(v: any, seen = new Map()): any {
  if (typeof v !== "object" || v === null) return v;
  if (seen.has(v)) return seen.get(v);
  if (ArrayBuffer.isView(v)) return (v as any).slice ? (v as any).slice() : v;
  if (v instanceof Map) { const m = new Map(); seen.set(v, m); v.forEach((x, k) => m.set(k, clone(x, seen))); return m; }
  if (v instanceof Set) return new Set(v);
  const out: any = Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v));
  seen.set(v, out);
  for (const k of Object.keys(v)) out[k] = clone(v[k], seen);
  return out;
}
W.__runScene = (draw: (s: any) => void, ctx: C, state: any, size: { width: number; height: number }) => {
  const id: string = W.__idea, idea: Idea = W.__scene[id];
  if (!frozen.has(id)) frozen.set(id, clone(state));
  if (!mem.has(id)) mem.set(id, {});
  const dpr = devicePixelRatio;
  if (!over) { over = document.createElement("canvas"); over.id = "mech-over"; over.width = innerWidth * dpr; over.height = innerHeight * dpr; over.style.cssText = `position:fixed;inset:0;width:${innerWidth}px;height:${innerHeight}px;z-index:2147483647;pointer-events:none`; document.body.appendChild(over); }
  const o = over.getContext("2d")!;
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, over.width, over.height); o.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = ctx.canvas.getBoundingClientRect(), m = ctx.getTransform(), kx = (b.width / ctx.canvas.width) * dpr, ky = (b.height / ctx.canvas.height) * dpr;
  const s = idea.live ? clone(state) : clone(frozen.get(id));
  // One context, two spaces: `w` is `o` with the game canvas's units set for each call.
  const world = new Proxy(o as any, {
    get(target, key) { const v = target[key]; if (typeof v !== "function") return v; return (...a: any[]) => v.apply(target, a); },
    set(target, key, v) { target[key] = v; return true; },
  }) as C;
  const toWorld = () => o.setTransform(m.a * kx, 0, 0, m.d * ky, b.left * dpr + m.e * kx, b.top * dpr + m.f * ky);
  const e: any = { t: W.__t ?? 0, g: ctx, size, s, base: (st?: any) => draw(st ?? s), o, mem: mem.get(id), box: { x: b.left, y: b.top, w: b.width, h: b.height } };
  Object.defineProperty(e, "w", { get() { toWorld(); return world; } });
  Object.defineProperty(e, "o", { get() { o.setTransform(dpr, 0, 0, dpr, 0, 0); return o; } });
  if (idea.score) { W.__score = idea.score(e.t).toLocaleString("en-GB"); const el = document.querySelector(".game-frame-score-value"); const put = () => { if (el && el.textContent !== W.__score) el.textContent = W.__score; }; put(); if (el && !W.__scoreEye) (W.__scoreEye = new MutationObserver(put)).observe(el, { childList: true, characterData: true, subtree: true }); }
  try { idea.draw(e); } catch (err) { console.log("[mech] " + String((err as any)?.stack ?? err).slice(0, 280)); }
  // Nothing of the game is ever drawn over the header.
  o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, innerWidth, b.top);
};

/** An explosion `age` seconds old: flash, fire, smoke and grit. */
export function boom(c: C, x: number, y: number, age: number, r = 46, seed = 1) {
  if (age < 0 || age > 1.3) return;
  const k = clamp(age / 1.3), f = clamp(age / 0.35);
  within(c, () => {
    for (let i = 0; i < 9; i++) { const a = rnd(i + seed) * 6.28, d = r * (0.25 + 0.55 * rnd(i * 3 + seed)) * outCubic(f); disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d - 22 * k * k, r * (0.3 + 0.35 * f) * (0.7 + 0.5 * rnd(i * 5 + seed)), "#3A342C", { a: 0.5 * (1 - k) * f }); }
    if (f < 1) { for (let i = 0; i < 8; i++) { const a = rnd(i * 9 + seed) * 6.28, d = r * 0.6 * rnd(i * 4 + seed) * outCubic(f); disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.42 - 0.2 * f) * (0.7 + 0.6 * rnd(i + 2)), i % 3 ? "#FF9A2E" : "#FFE27A", { a: 0.95 * (1 - f * f) }); } light(c, x, y, r * 2.2, "255,190,90", 0.95 * (1 - f)); disc(c, x, y, r * 0.5 * (1 - f), "#FFF9E0"); }
    ring(c, x, y, age, { r: r * 1.5, life: 0.4, colour: "#FFE9B0", w: 4 });
    sparks(c, x, y, age, { n: 26, speed: r * 5, life: 0.8, size: 3.2, seed, g: 160 });
  });
}
/** A jagged bolt between two points, new every few hundredths. */
export function bolt(c: C, a: P, b: P, t: number, o: { colour?: string; core?: string; w?: number; amp?: number; n?: number; a?: number; seed?: number } = {}) {
  const n = o.n ?? 12, f = Math.floor(t * 24) * 31 + (o.seed ?? 0), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, amp = o.amp ?? 9;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, j = i && i < n ? (rnd(f + i * 7) - 0.5) * 2 * amp : 0; return [a[0] + dx * u + nx * j, a[1] + dy * u + ny * j] as P; });
  line(c, pts, o.colour ?? "#46E6FF", (o.w ?? 3) * 2.4, { glow: 12, a: 0.55 * (o.a ?? 1) });
  line(c, pts, o.core ?? "#F4FEFF", o.w ?? 3, { a: o.a ?? 1 });
}
/** Lifts a round piece of the game's own picture on to the clear layer, over what the scene drew there. */
export function lift(e: Env, x: number, y: number, r: number) {
  const g = e.w, k = e.g.canvas.width / e.box.w * (e.box.w / e.size.width), c = e.g.canvas;
  within(g, () => { g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(c, (x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k, x - r, y - r, 2 * r, 2 * r); });
}
/** A rounded box, filled and outlined. */
export function block(c: C, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient | null, stroke?: string | null, sw = 1.5) { within(c, () => { rrect(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw; c.stroke(); } }); }
