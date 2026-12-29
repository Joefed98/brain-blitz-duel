/**
 * Iron Wall's signed look (the December 2026 looks build; docs/design/signed-dec-2026/bastion): the muddy front line,
 * the tanks, the gun and the fire, as pictures rendered from the mockup's own models on River Valley's real roads
 * (docs/design/game-art/action/bastion). bastionValley.renderer.ts places them; the finish is bastionFinish.renderer.ts.
 *
 * Display only. A picture is asked for the first time a renderer wants it and drawn once it has arrived; until then, and
 * where there is no `Image` (a check in Bun), the callers paint their own plain art.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";

import { BASTION_BREACH, BASTION_ENDS, BASTION_GUN, BASTION_KIT } from "./bastionField.data";

type Ctx = CanvasRenderingContext2D;
export type FieldSheet = "field" | "wide" | "kit" | "gun" | "breach" | "ends";

const images = new Map<FieldSheet, HTMLImageElement | null>();
let version = 0;
const waiting = new Set<() => void>();
function arrived(): void {
  version++;
  for (const tell of waiting) tell();
}
/** Called as each picture arrives (a picture drawn once draws again with it). Returns its undo. */
export function onFieldArt(tell: () => void): () => void {
  waiting.add(tell);
  return () => waiting.delete(tell);
}

/** A sheet once it has loaded, else null (its load is started). */
export function fieldImage(name: FieldSheet): HTMLImageElement | null {
  const known = images.get(name);
  if (known !== undefined) return known && known.complete && known.naturalWidth > 0 ? known : null;
  if (typeof Image === "undefined") {
    images.set(name, null);
    return null;
  }
  const img = new Image();
  img.decoding = "async";
  img.onload = arrived;
  img.onerror = () => {
    images.set(name, null);
    arrived();
  };
  img.src = `/action/bastion/${name}.webp`;
  images.set(name, img);
  return null;
}
/** Changes as pictures arrive (a cached layer keyed on it repaints once). */
export const fieldArtVersion = (): number => version;
/** Scripts only: hand a sheet in (an @napi-rs/canvas image); null forgets it. The app never calls this. */
export function setFieldArtForShots(name: FieldSheet, img: { width: number; height: number } | null): void {
  if (img) {
    const el = img as unknown as HTMLImageElement;
    if (el.naturalWidth === undefined) Object.defineProperty(el, "naturalWidth", { value: img.width });
    if (el.complete === undefined) Object.defineProperty(el, "complete", { value: true });
    images.set(name, el);
  } else images.set(name, null);
  arrived();
}

/* ------------------------------------------------------------- live models */

/** A tank's part (h hull, t turret, d turret knocked out, w wreck) or a shield, where its picture would have been drawn. */
export interface CastPiece {
  name: string;
  /** Rectangle to world px: a canvas transform on [0 … w] × [0 … h]. */
  m: DOMMatrix;
  w: number;
  h: number;
  /** How far side-on it stands (ValleyRects.side), signed by the way it faces. */
  side: number;
  alpha: number;
  /** Lit by a hit just now, and its running gear burnt from this share of its height down (1: whole). */
  flash: number;
  burnt: number;
}
/** One frame's list for the 3D view (src/lib/three/games/bastionValley3d.ts), back to front. */
export interface FieldCast {
  base: DOMMatrix;
  /** The field's own transform (the frame's shake), once drawn. */
  field: DOMMatrix | null;
  pieces: CastPiece[];
  gun: { x: number; y: number; k: number; off: number; ux: number; uy: number; recoil: number } | null;
  /** The wave its left shield's lamps show, once its shields are drawn. */
  wave: number | null;
  /** The wall blown in: how far the heavy tank is through it. */
  breach: number | null;
}
/** Where the gun stands: its breech dial (world px), and its size against its pictures. */
export interface GunStand {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}
let cast: FieldCast | null = null;
let stand: GunStand | null = null;
let castSide = 0;
/** The way the next tank faces (paintValleyTank and the finish say it before its pieces). */
export const facing = (side: number, dir: number): void => void (castSide = dir < 0 ? -side : side);
export const fieldCast = (): FieldCast | null => cast;
/**
 * Draws a frame with the models left out: each is listed for the 3D canvas underneath, and its place on this canvas is
 * cleared, so smoke behind a tank stays behind it. `at`: where that canvas has room for the gun to stand.
 */
export function castField(ctx: Ctx, draw: () => void, at: GunStand | null = null): FieldCast {
  const list: FieldCast = { base: ctx.getTransform().inverse(), field: null, pieces: [], gun: null, wave: null, breach: null };
  cast = list;
  stand = at;
  try {
    draw();
  } finally {
    cast = null;
    stand = null;
  }
  return list;
}
const MODEL = /^([htdw]\d|left$|right$|shell$)/;
/** Lists a piece; true when nothing more is to be drawn for it. */
function listed(ctx: Ctx, list: FieldCast, name: string, x: number, y: number, w: number, h: number, flip: boolean, sheet: CanvasImageSource | null, from: number): boolean {
  const last = list.pieces[list.pieces.length - 1];
  if (ctx.globalCompositeOperation === "lighter") {
    for (const p of list.pieces.slice(-2)) if (p.name === name) p.flash = ctx.globalAlpha;
    return true;
  }
  if (sheet !== fieldImage("kit")) {
    if (last?.name === name) last.burnt = from;
    return true;
  }
  list.pieces.push({ name, m: list.base.multiply(ctx.getTransform()).translate(x, y), w, h, side: flip ? -Math.abs(castSide) : Math.abs(castSide), alpha: ctx.globalAlpha, flash: 0, burnt: 1 });
  return false;
}

/** One piece of the kit, drawn to a rectangle. False while the sheet is on its way. */
export function kitPiece(ctx: Ctx, name: string, x: number, y: number, w: number, h: number, flip = false, sheet: CanvasImageSource | null = fieldImage("kit"), from = 0): boolean {
  const p = BASTION_KIT[name];
  if (!sheet || !p) return false;
  const top = Math.floor(p[3]! * from);
  if (cast && MODEL.test(name)) {
    if (listed(ctx, cast, name, x, y, w, h, flip, sheet, from)) return true;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    if (flip) ctx.transform(-1, 0, 0, 1, 2 * x + w, 0);
    ctx.drawImage(sheet, p[0]!, p[1]! + top, p[2]!, p[3]! - top, x, y, w, h);
    ctx.restore();
    return true;
  }
  if (!flip) ctx.drawImage(sheet, p[0]!, p[1]! + top, p[2]!, p[3]! - top, x, y, w, h);
  else {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, p[0]!, p[1]! + top, p[2]!, p[3]! - top, 0, 0, w, h);
    ctx.restore();
  }
  return true;
}
/** The same, by its middle, turned. `size` is its longer side. */
export function kitSpin(ctx: Ctx, name: string, x: number, y: number, size: number, turn: number, alpha = 1): void {
  // A few pieces are thrown large when the wall goes: those are the breach sheet's own.
  const own = BASTION_KIT[name];
  const p = own ?? BASTION_BREACH[name];
  if (!p || alpha <= 0 || size <= 0) return;
  const k = size / Math.max(p[2]!, p[3]!);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.translate(x, y);
  ctx.rotate(turn);
  if (own) kitPiece(ctx, name, (-p[2]! * k) / 2, (-p[3]! * k) / 2, p[2]! * k, p[3]! * k);
  else {
    const img = fieldImage("breach");
    if (img) ctx.drawImage(img, p[0]!, p[1]!, p[2]!, p[3]!, (-p[2]! * k) / 2, (-p[3]! * k) / 2, p[2]! * k, p[3]! * k);
  }
  ctx.restore();
}

/** The kit burnt to rust: a cut track. Made once from the sheet. */
let rusted: { from: CanvasImageSource; to: CanvasImageSource } | null = null;
export function rustKit(): CanvasImageSource | null {
  const kit = fieldImage("kit");
  if (!kit) return null;
  if (rusted?.from === kit) return rusted.to;
  const c = typeof document === "undefined" ? null : document.createElement("canvas");
  if (!c) return kit;
  c.width = kit.naturalWidth;
  c.height = kit.naturalHeight;
  const g = c.getContext("2d");
  if (!g) return kit;
  g.drawImage(kit, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(58,30,18,0.72)";
  g.fillRect(0, 0, c.width, c.height);
  rusted = { from: kit, to: c };
  return c;
}

/* ------------------------------------------------------------------ fire */

/** A finish's own piece by its middle, turned; `size` is its longer side. A `low` one may lie past the world's foot, so the
 *  3D canvas (which runs on to the screen's) draws it. */
export function endPiece(ctx: Ctx, name: string, x: number, y: number, size: number, turn: number, flip = false, low = false): void {
  const p = BASTION_ENDS[name], img = fieldImage("ends");
  if (!p || !img || size <= 0) return;
  const k = size / Math.max(p[2], p[3]), w = p[2] * k, h = p[3] * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  if (flip) ctx.scale(-1, 1);
  if (cast && low) {
    cast.pieces.push({ name, m: cast.base.multiply(ctx.getTransform()).translate(-w / 2, -h / 2), w, h, side: 0, alpha: 1, flash: 0, burnt: 1 });
    ctx.globalCompositeOperation = "destination-out";
  }
  ctx.drawImage(img, p[0], p[1], p[2], p[3], -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** Soft light (none on a low-end phone). */
export function glow(ctx: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0 || r <= 0 || arcadeReducedEffects()) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.4, `rgba(${rgb},${a * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
/** A repeatable scatter: 0 … 1 for a place in a list. */
export const scatter = (i: number, k = 0): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Oil smoke's own body behind its curls: near black, a little red from the fire under it. */
function soot(ctx: Ctx, x: number, y: number, r: number, a: number): void {
  if (arcadeReducedEffects()) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, k] of [[0, 1], [0.45, 0.72], [0.75, 0.24], [1, 0]] as const) g.addColorStop(t, `rgba(34,20,22,${a * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Rising smoke from a point: `t` in ticks since it began, `r` a puff's full radius. */
export function smoke(ctx: Ctx, x: number, y: number, t: number, o: { r: number; rise: number; every: number; life: number; alpha: number; dark?: boolean; soot?: number; until?: number; lean?: number }): void {
  const last = Math.floor(Math.min(t, o.until ?? Infinity) / o.every);
  for (let i = Math.max(0, Math.ceil((t - o.life) / o.every)); i <= last; i++) {
    const u = (t - i * o.every) / o.life;
    if (u < 0 || u >= 1) continue;
    const a = o.alpha * Math.min(1, u * 6) * (1 - u) * (1 - u * 0.3);
    if (o.soot) soot(ctx, x + (scatter(i, 1) - 0.5) * o.r * 0.7 + u * o.rise * (o.lean ?? 0.18), y - u * o.rise, o.r * (0.45 + 1.15 * u), a * o.soot);
    const name = o.dark === false ? "steam0" : i % 2 ? "puff0" : "puff1";
    kitSpin(ctx, name, x + (scatter(i, 1) - 0.5) * o.r * 0.7 + u * o.rise * (o.lean ?? 0.18), y - u * o.rise, o.r * 2 * (0.35 + 0.85 * u), scatter(i, 2) * 6 + u, a);
  }
}
/** A flame standing at a point. */
export function flame(ctx: Ctx, x: number, y: number, h: number, t: number, alpha = 1): void {
  glow(ctx, x, y - h * 0.35, h * 1.5, "255,110,30", 0.42 * alpha);
  const p = BASTION_KIT["flame0"]!;
  const w = (h * p[2]!) / p[3]!;
  const f = Math.floor(t / 5);
  const u = (t / 5) % 1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  kitPiece(ctx, `flame${f % 3}`, x - w / 2, y - h * (0.96 + 0.05 * Math.sin(t * 0.3)), w, h, f % 2 === 1);
  ctx.globalAlpha *= u;
  kitPiece(ctx, `flame${(f + 1) % 3}`, x - w / 2, y - h, w, h, f % 2 === 0);
  ctx.restore();
}
/** Sparks thrown from a point: `u` 0 … 1 of their life, `reach` px. */
export function sparks(ctx: Ctx, x: number, y: number, u: number, reach: number, n: number, seed = 0): void {
  if (u <= 0 || u >= 1) return;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = scatter(i, seed) * Math.PI * 2;
    const far = reach * (0.45 + 0.55 * scatter(i, seed + 7));
    const d = far * (1 - (1 - u) * (1 - u));
    const len = far * 0.24 * (1 - u) + 1;
    const fall = 26 * u * u;
    const [cx, cy] = [Math.cos(a), Math.sin(a) * 0.8 - 0.25];
    ctx.strokeStyle = `rgba(255,${i % 3 ? 236 : 150},${i % 3 ? 190 : 60},${1 - u})`;
    ctx.lineWidth = 1.7 - u;
    ctx.beginPath();
    ctx.moveTo(x + cx * d, y + cy * d + fall);
    ctx.lineTo(x + cx * (d + len), y + cy * (d + len) + fall);
    ctx.stroke();
  }
  ctx.restore();
}
/** An explosion on the ground at (x, y), `w` px across at its widest; `u` 0 … 1. */
export function boom(ctx: Ctx, x: number, y: number, w: number, u: number): void {
  if (u < 0 || u >= 1) return;
  const k = w / 150;
  const i = Math.min(7, Math.floor(u * 8));
  const p = BASTION_KIT["boom0"]!;
  glow(ctx, x, y - w * 0.25, Math.min(w * (0.9 + u * 0.4), Math.max(110, 730 - y + w * 0.25)), "255,120,36", 0.75 * (1 - u) * (1 - u));
  if (u < 0.12) glow(ctx, x, y - w * 0.2, w * 0.7, "255,244,214", 1 - u / 0.12);
  ctx.save();
  // A very large blast thins out sooner: its last smoke would hide what it did.
  if (w > 180) ctx.globalAlpha *= Math.min(1, (1 - u) * 2.6);
  kitPiece(ctx, `boom${i}`, x - 100 * k, y - 160 * k, p[2]! * k, p[3]! * k);
  // The next picture comes up through this one, so eight pictures move as one.
  ctx.globalAlpha *= u * 8 - i;
  if (i < 7) kitPiece(ctx, `boom${i + 1}`, x - 100 * k, y - 160 * k, p[2]! * k, p[3]! * k);
  ctx.restore();
}
/** Pieces thrown from a point: `u` 0 … 1, landing where they fall. */
export function debris(ctx: Ctx, x: number, y: number, u: number, o: { names: readonly string[]; n: number; size: number; out: number; up: number; seed?: number; stay?: boolean }): void {
  if (u <= 0 || (u >= 1 && !o.stay)) return;
  for (let i = 0; i < o.n; i++) {
    const s = o.seed ?? 0;
    const side = (scatter(i, s) - 0.5) * 2;
    const up = o.up * (0.5 + 0.5 * scatter(i, s + 3));
    const drop = o.up * (0.5 + 0.6 * scatter(i, s + 5));
    kitSpin(ctx, o.names[i % o.names.length]!, x + side * o.out * u, y - 4 * up * u * (1 - u) + drop * u * u * 0.35, o.size * (0.6 + 0.6 * scatter(i, s + 9)), side * 5 * u + i, o.stay ? 1 : Math.min(1, (1 - u) * 4));
  }
}

/* ------------------------------------------------------------------- gun */

/** The breech dial, and the gun's size against its pictures. */
export const FIELD_GUN = { x: 200, y: 670, k: 0.92 } as const;

const gunStand = (): GunStand => stand ?? FIELD_GUN;
/** Where the muzzle swings to for a point aimed at. */
export function fieldMuzzle(tx: number, ty: number): { x: number; y: number; ux: number; uy: number; off: number } {
  const first = BASTION_GUN[0]!;
  const last = BASTION_GUN[BASTION_GUN.length - 1]!;
  const up = 133;
  const g = gunStand();
  const off = Math.max(first[6]!, Math.min(last[6]!, ((tx - g.x) * up) / Math.max(150, g.y - ty)));
  const len = Math.hypot(off, up);
  return { x: g.x + off * g.k, y: g.y - up * g.k, ux: off / len, uy: -up / len, off };
}
/** The gun, laid on a point: the nearest of its nine pictures leaned the rest of the way, so the muzzle never jumps. */
export function paintFieldGun(ctx: Ctx, tx: number, ty: number, recoil: number): boolean {
  const img = fieldImage("gun");
  if (!img) return false;
  const m = fieldMuzzle(tx, ty);
  if (cast) {
    // The model's own, and its breech's ring with it: only the barrel's place is cleared here.
    cast.gun = { ...gunStand(), off: m.off, ux: m.ux, uy: m.uy, recoil };
  }
  let best = BASTION_GUN[0]!;
  for (const g of BASTION_GUN) if (Math.abs(g[6]! - m.off) < Math.abs(best[6]! - m.off)) best = g;
  ctx.save();
  const at = gunStand();
  ctx.translate(at.x - m.ux * recoil, at.y - m.uy * recoil);
  ctx.scale(at.k * (1 + recoil * 0.002), at.k * (1 + recoil * 0.002));
  if (cast) {
    ctx.globalCompositeOperation = "destination-out";
  }
  ctx.save();
  ctx.transform(1, 0, (m.off - best[6]!) / best[7]!, 1, 0, 0);
  ctx.drawImage(img, best[0]!, best[1]!, best[2]!, best[3]!, best[4]!, best[5]!, best[2]! / 2, best[3]! / 2);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  // The breech's blue ring.
  if (!cast) for (const [w, c] of [[4.6, "#05080C"], [2.6, "#2A333D"], [1.1, "rgba(143,163,180,0.75)"]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, 32.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}
/** The muzzle's flash, along the barrel. */
export function paintFieldFlash(ctx: Ctx, m: { x: number; y: number; ux: number; uy: number }, u: number, k = 1): void {
  if (u < 0 || u >= 1) return;
  const p = BASTION_KIT["flash"]!;
  const s = k * (0.75 + 0.35 * u);
  glow(ctx, m.x, m.y - 8, 90 * k, "255,150,50", 0.8 * (1 - u));
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - u) * 2.4);
  ctx.translate(m.x, m.y);
  ctx.rotate(Math.atan2(m.ux, -m.uy));
  kitPiece(ctx, "flash", (-p[2]! * s) / 2, -p[3]! * s * 0.86, p[2]! * s, p[3]! * s);
  ctx.restore();
}
/** The two shields: what stands still, in the world and in the scenery below it. */
export function paintFieldShields(ctx: Ctx): boolean {
  const kit = fieldImage("kit");
  if (!kit) return false;
  const g = gunStand();
  for (const name of ["left", "right"] as const) {
    const p = BASTION_KIT[name]!;
    kitPiece(ctx, name, g.x + p[4]! * g.k, g.y + p[5]! * g.k, (p[2]! / 2) * g.k, (p[3]! / 2) * g.k);
  }
  return true;
}
/** Shell `i` of the rack, standing in its cup (`lift`: px out of it). */
export function paintFieldShell(ctx: Ctx, i: number, lift = 0): void {
  const p = BASTION_KIT["shell"]!;
  const g = gunStand();
  kitPiece(ctx, "shell", g.x + (p[4]! + i * 16.1) * g.k, g.y + (p[5]! + i * 0.5) * g.k - lift, (p[2]! / 2) * g.k, (p[3]! / 2) * g.k);
}
/** Leaves the left shield's lamps to the 3D view (they stand past this canvas's foot there). True when it did. */
export function castLamps(wave: number): boolean {
  if (cast) cast.wave = wave;
  return cast !== null;
}
/** The gun's bed at its foot: it runs on into the scenery, so the swinging gun never meets a seam. */
export function paintFieldTread(ctx: Ctx, bottom: number): void {
  if (cast) return; // the model runs on past the world's foot
  const [x0, x1, y] = [153, 247, 712];
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, "#23281D");
  g.addColorStop(0.18, "#3B4231");
  g.addColorStop(0.7, "#2F3527");
  g.addColorStop(1, "#1A1E15");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x0, y, x1 - x0, Math.max(10, bottom - y + 8), 5);
  ctx.fill();
  ctx.fillStyle = "#525A44";
  ctx.fillRect(x0 + 4, y, x1 - x0 - 8, 1.6);
  ctx.fillStyle = "rgba(9,11,7,0.5)";
  ctx.fillRect(x0 + 14, y + 12, x1 - x0 - 28, Math.max(0, bottom - y));
  for (let ry = y + 9; ry < bottom; ry += 17)
    for (const rx of [x0 + 7, x1 - 7]) {
      ctx.fillStyle = "#171B13";
      ctx.beginPath();
      ctx.arc(rx, ry + 0.7, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4C543F";
      ctx.beginPath();
      ctx.arc(rx - 0.4, ry, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
}
/** The wall blown in: the heavy tank behind it (`push` 0 … 1 of its way through) and the heap with the gun on it. */
export function paintFieldBreach(ctx: Ctx, push: number): boolean {
  const img = fieldImage("breach");
  if (!img) return false;
  const [hx, hy, hw, hh, tx, ty] = BASTION_BREACH["heavy"] as [number, number, number, number, number, number];
  const s = 0.74 + 0.26 * push;
  const w = (hw / 1.5) * s;
  const h = (hh / 1.5) * s;
  if (cast) {
    cast.breach = push;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
  }
  ctx.drawImage(img, hx, hy, hw, hh, tx + hw / 3 - w / 2, ty + hh / 1.5 - h - (1 - push) * 26, w, h);
  const [bx, by, bw, bh, px, py] = BASTION_BREACH["heap"] as [number, number, number, number, number, number];
  ctx.drawImage(img, bx, by, bw, bh, px, py, bw / 1.5, bh / 1.5);
  if (cast) ctx.restore();
  return true;
}
const SHEETS = ["field", "kit", "gun", "breach", "ends"] as const;
/** Starts every sheet loading, so the first frames have them. */
export function preloadFieldArt(): void {
  for (const s of SHEETS) fieldImage(s);
}
/** Every sheet in, or given up on (the intro demo waits for it, so it never changes its look halfway). */
export function fieldArtReady(): Promise<void> {
  preloadFieldArt();
  const settled = () => SHEETS.every((s) => images.get(s) === null || fieldImage(s) !== null);
  return new Promise((done) => {
    if (settled()) return done();
    const undo = onFieldArt(() => {
      if (!settled()) return;
      undo();
      done();
    });
  });
}
