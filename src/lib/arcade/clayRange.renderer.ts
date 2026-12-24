/**
 * Pull!'s signed range (clayRev 14, December 2026; display only): the painted range, the clays and the gull lit alike, the
 * marks at the sky's edges that say which side the next clays come from, and the two finishes. Older rounds keep
 * clayShootArt.renderer.ts. No sim reads any of it.
 *
 * A clay is drawn as wide as the circle the sim tests a tap against (CLAY_CONFIG's hit radii), and the gull inside its own
 * hit ellipse plus 2 px, so what is seen is what is hit.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { reducedMotion } from "./art.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import {
  clayGameFor, clayGravity, clayNextGroup, clayView, clayWorldH, CLAY_BIRD_FLYING, CLAY_BIRD_RX, CLAY_BIRD_STARTLED, CLAY_BIRD_STARTLED_TICKS,
  CLAY_CONFIG, CLAY_FLYING, CLAY_HIT, CLAY_KIND_GOLD, CLAY_W, type ClayState,
} from "./clayShoot";
import { claySpec } from "./clayShoot.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";

/** The painted range, 390 x 792 of play area (docs/build-dec-2026/assets-needed/speed-a.md: painted art replaces it). */
export const RANGE_URL = "/pull/range-placeholder.webp?v=4bee62b63c";

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly [number, number, number];
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

let range: HTMLImageElement | null = null;
const waiting = new Set<() => void>();
/** Calls back once the range has loaded; returns the way to stop waiting. */
export function onRangeLoad(run: () => void): () => void {
  if (rangeImage()) run();
  else waiting.add(run);
  return () => void waiting.delete(run);
}
/** The range once it has loaded; null before, and where there is no DOM image (a check). */
export function rangeImage(): HTMLImageElement | null {
  if (typeof Image === "undefined" || typeof document === "undefined") return null;
  if (!range) {
    range = new Image();
    range.decoding = "async";
    range.onload = () => { for (const run of [...waiting]) run(); };
    range.src = RANGE_URL;
  }
  return range.complete && range.naturalWidth > 0 ? range : null;
}

/** The sky and the grass alone, until the painting has loaded. */
function paintPlainRange(c: Ctx, w: number, h: number): void {
  const sky = c.createLinearGradient(0, 0, 0, h * 0.61);
  for (const [at, colour] of [[0, "#005ab2"], [0.35, "#508bcb"], [0.62, "#a0b4ce"], [0.8, "#bdbfc1"], [1, "#e4c4b0"]] as const) sky.addColorStop(at, colour);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h * 0.61);
  const grass = c.createLinearGradient(0, h * 0.6, 0, h);
  for (const [at, colour] of [[0, "#92b660"], [0.35, "#83a75f"], [0.56, "#6f934d"], [0.7, "#5e8242"], [0.83, "#4a6c34"], [1, "#37572e"]] as const) grass.addColorStop(at, colour);
  c.fillStyle = grass;
  c.fillRect(0, h * 0.603, w, h * 0.4);
}

/** The widest the painting is stretched, its width over its height; a wider screen runs the range on to both sides. */
const RANGE_WIDEST = 0.72;
const RANGE_SHAPE = 390 / 792;

/** The range over a play area of any shape: the painting itself on a phone, with more sky, trees and grass beside it on a desk. */
export function paintRangeAcross(c: Ctx, w: number, h: number): void {
  const art = rangeImage();
  if (!art) return paintPlainRange(c, w, h);
  if (w / h <= RANGE_WIDEST) return void c.drawImage(art, 0, 0, w, h);
  const iw = art.naturalWidth, ih = art.naturalHeight, aw = h * RANGE_SHAPE, left = (w - aw) / 2, k = aw / 390;
  paintPlainRange(c, w, h);
  // The mowing runs on to the sides from the same point on the horizon.
  c.save();
  c.beginPath();
  c.rect(0, h * 0.605, w, h * 0.395);
  c.clip();
  c.fillStyle = "rgba(255, 232, 190, 0.18)";
  for (let i = -24; i <= 24; i += 2) {
    const x = (at: number, y: number) => w / 2 + at * 0.767 * (y - 445) * k;
    c.beginPath();
    c.moveTo(x(i, 478), h * (478 / 792));
    c.lineTo(x(i + 1, 478), h * (478 / 792));
    c.lineTo(x(i + 1, 792), h);
    c.lineTo(x(i, 792), h);
    c.closePath();
    c.fill();
  }
  c.restore();
  const slice = (sx: number, sw: number, sy: number, sh: number, x: number, flip: boolean) => {
    const dw = sw * aw + 1;
    c.save();
    c.translate(flip ? x + dw : x, 0);
    c.scale(flip ? -1 : 1, 1);
    c.drawImage(art, sx * iw, sy * ih, sw * iw, sh * ih, 0, sy * h, dw, sh * h);
    c.restore();
  };
  for (const side of [-1, 1]) {
    // The sky mirrored out, then the trees between the two traps, over and over.
    for (let i = 0, x = side < 0 ? left - aw : left + aw; side < 0 ? x > -aw : x < w; i++, x += side * aw) slice(0, 1, 0, 0.482, x, i % 2 === 0);
    const from = 136 / 390, wide = 128 / 390, step = wide * aw, tuck = 0.045 * aw;
    for (let i = 0, x = side < 0 ? left - step + tuck : left + aw - tuck; side < 0 ? x > -step : x < w; i++, x += side * step) slice(from, wide, 0.482, 0.126, x, i % 2 === 0);
  }
  // The painting's grass melts into the grass beside it, and its trees into the trees.
  const middle = document.createElement("canvas");
  middle.width = iw;
  middle.height = ih;
  const m = middle.getContext("2d");
  if (!m) return void c.drawImage(art, left, 0, aw, h);
  m.drawImage(art, 0, 0);
  m.globalCompositeOperation = "destination-out";
  for (const [from, to] of [[0, 0.16], [1, 0.84]] as const) {
    const fade = m.createLinearGradient(from * iw, 0, to * iw, 0);
    fade.addColorStop(0, "#000");
    fade.addColorStop(1, "transparent");
    m.fillStyle = fade;
    // The mirrored sky already meets it, and the traps stand whole: only the grass below them fades.
    m.fillRect(from ? to * iw : 0, ih * 0.668, 0.16 * iw, ih);
    const edge = m.createLinearGradient(from * iw, 0, (from ? 0.955 : 0.026) * iw, 0);
    edge.addColorStop(0, "#000");
    edge.addColorStop(1, "transparent");
    m.fillStyle = edge;
    m.fillRect(from ? 0.955 * iw : 0, ih * 0.482, 0.045 * iw, ih * 0.186);
  }
  c.drawImage(middle, left, 0, aw, h);
}

/** Behind the arena, from under the header to the screen's foot and out to its sides. */
export function rangeArenaScene(ctx: Ctx, view: ArenaSceneView): void {
  const top = Math.min(0, view.boxTop ?? 0);
  ctx.save();
  ctx.translate(view.left, top);
  paintRangeAcross(ctx, view.right - view.left, view.bottom - top);
  ctx.restore();
}

/* ---------------- the clay ---------------- */

interface ClayInk { under: string; edge: string; deep: string; body: string; lit: string; line: string; shine: string }
const ORANGE: ClayInk = { under: "#4e1508", edge: "#c73505", deep: "#e84600", body: "#ff6404", lit: "#ff9a2c", line: "#ffc256", shine: "#ffe68a" };
const GOLD: ClayInk = { under: "#5a3a04", edge: "#c98a08", deep: "#eab01a", body: "#ffd032", lit: "#ffeb8c", line: "#fff6c8", shine: "#ffffff" };

/** One clay, 100 units wide on the origin: its dark underside, the rim, two steps and the dome, each edged in light. */
function paintClay(c: Ctx, ink: ClayInk): void {
  const disc = (x: number, y: number, rx: number, ry: number) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
  };
  c.fillStyle = ink.under;
  disc(1, 5.5, 48.6, 24.4);
  c.fill();
  for (const [x, y, rx, ry] of [[0, 0, 49.4, 25], [-1.4, -2.2, 42, 20.2], [-2.6, -4.2, 35.4, 16.4], [-4, -6, 28.4, 12.8]] as const) {
    const g = c.createLinearGradient(x - rx * 0.6, y - ry, x + rx * 0.62, y + ry);
    g.addColorStop(0, ink.lit);
    g.addColorStop(0.34, ink.body);
    g.addColorStop(0.74, ink.deep);
    g.addColorStop(1, ink.edge);
    c.fillStyle = g;
    disc(x, y, rx, ry);
    c.fill();
    c.strokeStyle = ink.line;
    c.lineWidth = rx > 45 ? 0.7 : 1.25;
    c.stroke();
    if (rx < 45) {
      c.strokeStyle = ink.edge;
      c.globalAlpha = 0.5;
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(x + 0.6, y + 1.6, rx + 0.6, ry + 0.4, 0, -0.1, Math.PI * 0.8);
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  const dome = c.createRadialGradient(-12, -10, 1, -8, -7, 24);
  dome.addColorStop(0, ink.shine);
  dome.addColorStop(0.35, ink.lit);
  dome.addColorStop(1, "rgba(255, 140, 20, 0)");
  c.save();
  disc(-4, -6, 28, 12.4);
  c.clip();
  c.fillStyle = dome;
  c.fillRect(-34, -20, 60, 28);
  c.restore();
  c.strokeStyle = ink.shine;
  c.lineWidth = 1.9;
  c.beginPath();
  c.ellipse(0, 0, 48.6, 24.2, 0, Math.PI * 1.06, Math.PI * 1.48);
  c.stroke();
}

/** The last clay of a run on the range, world px: where it broke, or (none broke last) null. */
export function lastClayAt(state: ClayState): { x: number; y: number } | null {
  let last = -1;
  for (let i = 0; i < state.status.length; i++) if (state.status[i] === CLAY_HIT && (last < 0 || state.doneTick[i]! >= state.doneTick[last]!)) last = i;
  return last < 0 ? null : { x: state.x[last]! / 256, y: state.y[last]! / 256 };
}

const sprites = new Map<string, HTMLCanvasElement>();
/** The clay painted once per size, 108 x 64 units round the origin (54, 28); null where there is no canvas. */
function claySprite(gold: boolean, px: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = Math.max(0.5, Math.ceil((px / 100) * 4) / 4), key = `${gold ? "g" : "o"}${k}`;
  let made = sprites.get(key);
  if (!made) {
    made = document.createElement("canvas");
    made.width = Math.ceil(108 * k);
    made.height = Math.ceil(64 * k);
    const c = made.getContext("2d");
    if (!c) return null;
    c.scale(k, k);
    c.translate(54, 28);
    paintClay(c, gold ? GOLD : ORANGE);
    sprites.set(key, made);
  }
  return made;
}

/** A clay `width` wide on (x, y), tipped by `turn`. `px` is device pixels per unit. */
function clayAt(c: Ctx, x: number, y: number, width: number, turn: number, gold: boolean, px: number): void {
  const k = width / 100, sprite = claySprite(gold, width * px);
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(k, k);
  if (sprite) c.drawImage(sprite, -54, -28, 108, 64);
  else paintClay(c, gold ? GOLD : ORANGE);
  c.restore();
}

/** A quarter of a clay turned nearly face on, about its own middle: 0 back left, 1 back right, 2 front left, 3 front right. */
function shard(c: Ctx, quarter: number, width: number, gold: boolean): void {
  const sx = quarter % 2 ? 1 : -1, sy = quarter > 1 ? 1 : -1, k = width / 100;
  c.save();
  c.scale(k * 0.86, k * 1.86);
  c.translate(sx * -22, sy * -12);
  // The break runs in to a notch, so the piece ends in two points.
  const edge = () => {
    c.moveTo(sx * 1, sy * 27);
    c.lineTo(sx * -5, sy * 7);
    c.lineTo(sx * 10, sy * 7.5);
    c.lineTo(sx * 12, sy * -3);
    c.lineTo(sx * 50, sy * 3);
  };
  c.save();
  c.beginPath();
  edge();
  c.lineTo(sx * 60, sy * 36);
  c.lineTo(sx * 1, sy * 40);
  c.closePath();
  c.clip();
  paintClay(c, gold ? GOLD : ORANGE);
  c.restore();
  c.beginPath();
  edge();
  c.strokeStyle = gold ? GOLD.under : "#6b1d08";
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.stroke();
  c.restore();
}

/* ---------------- the gull ---------------- */

/** The gull facing right, 90 x 46 units on the origin; `flap` 1 wings up, -1 down. */
function paintGull(c: Ctx, flap: number): void {
  const lift = flap > 0 ? flap : flap * 0.7;
  c.lineJoin = "round";
  c.lineWidth = 1;
  c.strokeStyle = "rgba(60,74,100,0.75)";
  const wing = (rootX: number, rootY: number, tipX: number, tipY: number, wide: number, near: boolean) => {
    const g = c.createLinearGradient(rootX, rootY, tipX, tipY);
    g.addColorStop(0, near ? "#ffffff" : "#aebbd0");
    g.addColorStop(0.5, near ? "#dfe7f2" : "#8494b0");
    g.addColorStop(0.72, near ? "#8f9db6" : "#66768f");
    g.addColorStop(1, near ? "#1f2a3d" : "#4a586f");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(rootX + wide * 0.5, rootY);
    c.quadraticCurveTo(mix(rootX, tipX, 0.34) + wide * 0.34, mix(rootY, tipY, 0.72), tipX, tipY);
    // The trailing edge steps back in feathers.
    for (let i = 1; i <= 4; i++) {
      const t = i / 5.4;
      c.lineTo(mix(tipX, rootX - wide * 0.5, t) + (near ? 1.5 : 0.8), mix(tipY, rootY, t) + (near ? 5.4 : 3) * (lift >= 0 ? 1 : -1));
      c.lineTo(mix(tipX, rootX - wide * 0.5, t) + 2.4, mix(tipY, rootY, t) + (near ? 2.2 : 1.2) * (lift >= 0 ? 1 : -1));
    }
    c.lineTo(rootX - wide * 0.5, rootY + 2);
    c.closePath();
    c.fill();
    c.stroke();
  };
  wing(8, 6, 21, 8 - 27 * lift, 13, false);
  c.fillStyle = "#e6edf6";
  c.beginPath();
  c.moveTo(-27, 11);
  c.lineTo(-43.5, 5.5);
  c.lineTo(-38, 11.8);
  c.lineTo(-43, 17.5);
  c.lineTo(-25, 15.5);
  c.closePath();
  c.fill();
  c.stroke();
  const body = c.createLinearGradient(0, 2, 0, 23);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.5, "#eef3f9");
  body.addColorStop(1, "#8fa0bc");
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-31, 11);
  c.bezierCurveTo(-16, 7, 0, 5, 15, 6);
  c.bezierCurveTo(18, 0.5, 25, -0.5, 30, 2.5);
  c.bezierCurveTo(35, 6, 34, 13, 28, 15);
  c.bezierCurveTo(19, 21, 5, 23.5, -8, 21.5);
  c.bezierCurveTo(-18, 19.5, -25, 15.5, -31, 11);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#f59a1b";
  c.beginPath();
  c.moveTo(32.6, 5.4);
  c.quadraticCurveTo(40, 6.2, 44.6, 9.8);
  c.quadraticCurveTo(38, 11.6, 32.4, 11);
  c.closePath();
  c.fill();
  c.fillStyle = "#16202f";
  c.beginPath();
  c.arc(27.4, 6, 1.9, 0, TAU);
  c.fill();
  wing(-5, 13, -36, 13 - 35 * lift, 19, true);
}

function gulls(c: Ctx, state: ClayState, still: boolean, ahead: number): void {
  const birds = state.birds;
  if (!birds || !state.birdX || !state.birdY || !state.birdStatus || !state.birdDoneTick) return;
  for (let i = 0; i < birds.launch.length; i++) {
    const status = state.birdStatus[i];
    if (status !== CLAY_BIRD_FLYING && status !== CLAY_BIRD_STARTLED) continue;
    const lead = status === CLAY_BIRD_FLYING ? ahead : 0, startled = status === CLAY_BIRD_STARTLED ? state.tick - state.birdDoneTick[i]! : -1;
    const period = startled >= 0 ? 9 : 34;
    c.save();
    c.translate((state.birdX[i]! + birds.vx[i]! * lead) / 256, (state.birdY[i]! + birds.vy[i]! * lead) / 256);
    if (startled >= 0 && !still) for (let n = 0; n < 6; n++) {
      // Loose feathers drift out and down.
      const a = (n * Math.PI) / 3 + 0.4, d = 8 + startled * 0.8;
      c.globalAlpha = Math.max(0, 1 - startled / CLAY_BIRD_STARTLED_TICKS);
      c.fillStyle = "#f4f7fb";
      c.beginPath();
      c.ellipse(Math.cos(a) * d, Math.sin(a) * d + startled * 0.35, 3, 1.2, a + startled * 0.15, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    const k = ((CLAY_BIRD_RX + 2) * 2) / 90;
    c.scale(birds.side[i] === 1 ? -k : k, k);
    paintGull(c, still ? 1 : 0.35 + 0.65 * Math.cos((((state.tick + i * 7) % period) / period) * TAU));
    c.restore();
  }
}

/* ---------------- the marks and the clays ---------------- */

function mark(c: Ctx, dir: 1 | -1, px: number): void {
  c.scale(dir, 1);
  clayAt(c, 0, 0, 30, 0.68, false, px);
  c.strokeStyle = "#ffffff";
  c.lineWidth = 2.8;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(3.4, -13.6);
  c.lineTo(14, -15);
  c.lineTo(15.4, -6);
  c.stroke();
}

/** The next launch at the edges it comes from: a small clay and the way it flies, never its path or its time. */
function nextMarks(c: Ctx, state: ClayState, y: number, px: number): void {
  const next = clayNextGroup(state);
  if (!next) return;
  const stacked = [0, 0];
  for (const side of next.sides) {
    const dir = side === 0 ? 1 : -1, at = y - 34 * stacked[side === 0 ? 0 : 1]!++;
    c.save();
    c.translate(dir > 0 ? 20.5 : CLAY_W - 20.5, at);
    mark(c, dir, px);
    c.restore();
  }
}

/** One launch mark on its own small canvas (the live stage hangs them at the edges of the screen): 46 x 46 units. */
export function drawNextMark(c: Ctx, dir: 1 | -1, px: number): void {
  c.clearRect(0, 0, 46, 46);
  c.save();
  c.translate(dir > 0 ? 21 : 25, 27);
  mark(c, dir, px);
  c.restore();
}

const SHARD_TICKS = 26;
/** A clay breaking: its four quarters fly on with it, in a puff of its own dust. */
function shatter(c: Ctx, state: ClayState, i: number, age: number, still: boolean, width: number, turn: number): void {
  const x = state.x[i]! / 256, y = state.y[i]! / 256, gold = state.schedule.kind[i] === CLAY_KIND_GOLD, drift = (state.schedule.vx[i]! / 256) * 0.3, t = still ? Math.min(age, 4) : age;
  const puff = clamp(1 - age / 16);
  if (puff > 0) {
    c.globalAlpha = 0.42 * puff;
    c.fillStyle = gold ? "#ffe79a" : "#ffb27a";
    c.beginPath();
    c.arc(x + drift * t, y, 7 + t * 1.5, 0, TAU);
    c.fill();
  }
  if (age < 6) {
    c.globalAlpha = 0.85 * (1 - age / 6);
    c.strokeStyle = "#fff6dc";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 10 + t * 3.4, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1 - Math.pow(age / SHARD_TICKS, 2);
  for (let q = 0; q < 4; q++) {
    const sx = q % 2 ? 1 : -1, sy = q > 1 ? 1 : -1;
    c.save();
    c.translate(x + drift * t + sx * t * 1.5, y + sy * t * (sy < 0 ? 1.35 : 0.8) + 0.05 * t * t);
    c.rotate(turn + sx * t * 0.075 * (q > 1 ? -1 : 1));
    shard(c, q, width * (1 - 0.25 * (age / SHARD_TICKS)), gold);
    c.restore();
  }
  c.globalAlpha = 1;
}

/** A shot that hit nothing: a little smoke where it went. */
function smoke(c: Ctx, state: ClayState, age: number, still: boolean): void {
  const x = state.shotX / 256, y = state.shotY / 256, f = 1 - age / 14, t = still ? 2 : age;
  for (const [dx, dy, r, a] of [[0, 0, 5, 0.42], [-4, -3, 4, 0.36], [4, -2, 3.4, 0.32]] as const) {
    c.globalAlpha = a * f;
    c.fillStyle = "#f4f4f2";
    c.beginPath();
    c.arc(x + dx * (1 + t * 0.09), y + dy * (1 + t * 0.12), r + t * 0.65, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
}

export interface RangeView {
  /** The range stands behind the canvas and the marks beside it (the live stage): draw only the clays and the gulls. */
  bare?: boolean;
}

function drawRange(ctx: Ctx, state: ClayState, size: CanvasSize, view: RangeView): void {
  const worldH = clayWorldH(state), { scaleX, scaleY } = clayView(size, worldH), still = reducedMotion(), tick = state.tick;
  const tr = typeof ctx.getTransform === "function" ? ctx.getTransform() : null, px = (tr ? Math.hypot(tr.a, tr.b) || 1 : 1) * scaleX;
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  if (!view.bare) {
    paintRangeAcross(ctx, size.width, size.height);
  }
  ctx.scale(scaleX, scaleY);
  const over = clayGameFor(state.rev).isOver(state), ahead = over ? 0 : 1;
  if (!over && !view.bare) nextMarks(ctx, state, worldH * 0.494, px);
  gulls(ctx, state, still, ahead);
  // A clay is drawn where the next tick will judge a tap made now, and leans the way it flies.
  const lean = (i: number, vy: number) => {
    const vx = state.schedule.vx[i]!, dir = vx < 0 ? -1 : 1;
    return dir * Math.min(0.42, Math.max(-0.42, Math.atan2(vy, Math.abs(vx)) * 0.62)) + (still ? 0 : Math.sin((tick + i * 11) * 0.21) * 0.04);
  };
  for (let i = 0; i < state.status.length; i++) {
    const gold = state.schedule.kind[i] === CLAY_KIND_GOLD, width = 2 * (gold ? CLAY_CONFIG.goldHitRadius : CLAY_CONFIG.orangeHitRadius);
    if (state.status[i] === CLAY_FLYING) {
      const vy = state.vy[i]! + clayGravity(state) * ahead;
      clayAt(ctx, (state.x[i]! + state.schedule.vx[i]! * ahead) / 256, (state.y[i]! + vy * ahead) / 256, width, lean(i, vy), gold, px);
    } else if (state.status[i] === CLAY_HIT) {
      const age = tick - state.doneTick[i]!;
      if (age >= 0 && age < SHARD_TICKS && !over) shatter(ctx, state, i, age, still, width, lean(i, state.vy[i]!));
    }
  }
  const shotAge = tick - state.shotTick;
  if (shotAge >= 0 && shotAge < 14 && state.shotHit === 0 && !over) smoke(ctx, state, shotAge, still);
  ctx.restore();
}

/** The range through the shared arcade layer (a clay away or a gull startled gets its faint edge pulse). */
export function drawClayRange(ctx: Ctx, state: ClayState, size: CanvasSize, view: RangeView = {}): void {
  arcadeFx(ctx, claySpec(clayWorldH(state)), state, () => drawRange(ctx, state, size, view), size);
}

/** The intro's still: a slice of the range, a clay just hit, one more to hit, the gull and a launch mark. */
export function drawPullStill(c: Ctx, w: number, h: number, ratio: number): void {
  const k = w / 390, art = rangeImage();
  c.clearRect(0, 0, w, h);
  c.save();
  c.scale(k, k);
  c.translate(0, h / k - 540);
  if (art) c.drawImage(art, 0, 0, 390, 792);
  else paintPlainRange(c, 390, 792);
  const px = k * ratio;
  clayAt(c, 252, 268, 84, -0.32, false, px);
  for (let q = 0; q < 4; q++) {
    const sx = q % 2 ? 1 : -1, sy = q > 1 ? 1 : -1;
    c.save();
    c.translate(112 + sx * 27, 312 + sy * 24);
    c.rotate(0.3 + sx * 0.4 * (q > 1 ? -1 : 1));
    shard(c, q, 84, false);
    c.restore();
  }
  c.save();
  c.translate(325, 352);
  paintGull(c, 0.95);
  c.restore();
  c.translate(22, 396);
  mark(c, 1, px);
  c.restore();
}

/* ---------------- the finishes ---------------- */

/** The evening each finish lays over the range: how far down (px of 792), its colour and how much of it. */
type Grade = readonly (readonly [number, Rgb, number])[];
const GOLDEN: Grade = [
  [0, [92, 47, 126], 0.61], [72, [117, 64, 118], 0.58], [120, [147, 86, 108], 0.6], [168, [200, 117, 91], 0.6], [216, [215, 155, 120], 0.6], [264, [242, 184, 121], 0.6], [312, [250, 190, 118], 0.6],
  [360, [247, 169, 86], 0.6], [408, [247, 165, 81], 0.56], [456, [234, 148, 74], 0.51], [504, [214, 129, 64], 0.5], [552, [205, 96, 42], 0.4], [600, [188, 78, 33], 0.38], [696, [139, 68, 35], 0.46], [744, [109, 62, 40], 0.56], [792, [100, 50, 30], 0.5],
];
const DUSK: Grade = [
  [0, [28, 25, 56], 0.89], [72, [53, 39, 62], 0.84], [120, [76, 55, 73], 0.83], [168, [99, 73, 89], 0.83], [216, [122, 94, 105], 0.85], [264, [156, 98, 92], 0.7], [312, [190, 116, 98], 0.68], [360, [212, 122, 88], 0.62],
  [408, [222, 136, 96], 0.62], [456, [196, 134, 92], 0.68], [504, [172, 122, 88], 0.66], [552, [153, 88, 72], 0.56], [600, [128, 54, 61], 0.47], [648, [100, 45, 59], 0.5], [696, [68, 43, 59], 0.63], [744, [35, 32, 54], 0.76], [792, [15, 21, 51], 0.8],
];
function lay(c: Ctx, grade: Grade, w: number, h: number, on: number): void {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [y, [r, gr, b], a] of grade) g.addColorStop(y / 792, `rgba(${r}, ${gr}, ${b}, ${a * on})`);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0.004) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(0.45, `rgba(${rgb}, ${a * 0.46})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function rays(c: Ctx, x: number, y: number, r: number, count: number, half: number, turn: number, rgb: string, a: number): void {
  if (a <= 0.004) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(0.4, `rgba(${rgb}, ${a * 0.72})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g;
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const at = turn + (i / count) * TAU;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(at - half) * r, y + Math.sin(at - half) * r);
    c.lineTo(x + Math.cos(at + half) * r, y + Math.sin(at + half) * r);
    c.closePath();
  }
  c.fill();
}

/** Each quarter's way out from the break: past the peak's place to where it settles (px of 390 x 792), and its turn there. */
const WAYS = [
  { mid: [-52, -44], end: [-104, -36], turn: 0.5 },
  { mid: [40, -64], end: [89, -68], turn: -0.12 },
  { mid: [-47, 48], end: [-64, 171], turn: -0.2 },
  { mid: [45, 52], end: [118, 140], turn: 0.16 },
] as const;

/**
 * A finish over the ended stage, in its CSS px: `p` 0 to 1. `from` is where the last clay was (null: over the range), and
 * the canvas lies over the range, the gun and the shells.
 */
export function drawClayEnd(c: Ctx, w: number, h: number, outcome: RoundOutcome, p: number, from: { x: number; y: number } | null, px: number): void {
  const vw = w / h > RANGE_WIDEST ? h * RANGE_SHAPE : w, side = (w - vw) / 2, sx = vw / 390, sy = h / 792, s = Math.min(sx, sy), X = (x: number) => side + x * sx, Y = (y: number) => y * sy;
  if (outcome.result === "win") {
    lay(c, GOLDEN, w, h, ramp(p, 0.06, 0.36));
    const up = ramp(p, 0.1, 0.34), peak = ramp(p, 0.1, 0.26) * (1 - ramp(p, 0.46, 0.66)), sun = { x: X(195), y: Y(303) };
    glow(c, sun.x, sun.y, 250 * s, "255, 238, 158", 0.62 * up + 0.3 * peak);
    rays(c, sun.x, sun.y, 330 * s, 20, 0.05, p * 0.35, "74, 58, 130", 0.24 * peak);
    rays(c, sun.x, sun.y, mix(120, 285, up) * s, 20, 0.078, p * 0.35 + 0.05, "255, 244, 176", 0.44 * up * (1 - 0.35 * peak));
    c.fillStyle = `rgba(255, 251, 216, ${up})`;
    c.beginPath();
    c.arc(sun.x, sun.y, 30 * s * mix(0.3, 1, up), 0, TAU);
    c.fill();
    const at = { x: X(195), y: Y(217) }, start = from ?? { x: X(-40), y: Y(330) };
    if (p < 0.1) {
      const t = p / 0.1;
      clayAt(c, mix(start.x, at.x, t), mix(start.y, at.y, t), mix(65, 104, t) * s, 0.2, false, px);
      return;
    }
    const t = 1 - Math.pow(1 - clamp((p - 0.1) / 0.66), 2.1), bang = clamp((p - 0.1) / 0.46);
    if (bang < 1) {
      glow(c, at.x, at.y, 86 * s, "255, 196, 66", 0.85 * (1 - bang));
      const r = (24 + 60 * (1 - Math.pow(1 - bang, 2.4))) * s;
      for (const [k, wide, a] of [[1, 2.6, 0.95], [1.14, 1, 0.5], [1.34, 0.9, 0.38]] as const) {
        c.strokeStyle = `rgba(255, 248, 222, ${a * (1 - bang * bang)})`;
        c.lineWidth = wide * s;
        c.beginPath();
        c.arc(at.x, at.y, r * k, 0, TAU);
        c.stroke();
      }
      c.fillStyle = `rgba(255, 253, 240, ${0.8 * (1 - bang)})`;
      c.beginPath();
      c.ellipse(at.x, at.y, 74 * s * (1 - 0.3 * bang), 2.6 * s, 0, 0, TAU);
      c.fill();
    }
    WAYS.forEach(({ mid, end, turn }, q) => {
      const on = 2 * t * (1 - t), off = t * t, cx = 2 * mid[0] - end[0] / 2, cy = 2 * mid[1] - end[1] / 2;
      c.save();
      c.translate(at.x + (on * cx + off * end[0]) * sx, at.y + (on * cy + off * end[1]) * sy);
      c.rotate(0.2 + (turn - 0.2) * t);
      shard(c, q, 104 * s, false);
      c.restore();
    });
    return;
  }
  const lit = ramp(p, 0.16, 0.3) * (p < 0.3 && p > 0.2 ? 0.7 + 0.3 * Math.cos(p * 190) : 1);
  lay(c, DUSK, w, h, ramp(p, 0, 0.3));
  glow(c, X(195), Y(330), 190 * s, "247, 150, 108", 0.6 * ramp(p, 0.04, 0.34));
  // The two traps light up, and their lamps fall down the range.
  for (const [x, half, left, right] of [[61, 25, -56, 150], [316, 25, 224, 446]] as const) {
    const y = Y(466), beam = c.createLinearGradient(0, y, 0, h);
    beam.addColorStop(0, `rgba(255, 222, 112, ${0.56 * lit})`);
    beam.addColorStop(0.4, `rgba(250, 206, 104, ${0.27 * lit})`);
    beam.addColorStop(1, "rgba(240, 200, 110, 0)");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(X(x - 7), y);
    c.lineTo(X(x + 7), y);
    c.lineTo(X(right), h);
    c.lineTo(X(left), h);
    c.closePath();
    c.fill();
    glow(c, X(x), y - 2 * sy, 54 * s, "255, 206, 92", 0.62 * lit);
    c.fillStyle = `rgba(255, 238, 158, ${lit})`;
    c.fillRect(X(x - half), y - 4 * sy, half * 2 * sx, 8 * sy);
  }
  const t = clamp(p / 0.86), f = 1 - Math.pow(1 - t, 1.7), start = from ?? { x: X(195), y: Y(157) }, cx = 2 * X(243) - (start.x + X(331)) / 2, cy = 2 * Y(262) - (start.y + Y(336)) / 2;
  const x = (1 - f) * (1 - f) * start.x + 2 * f * (1 - f) * cx + f * f * X(331), y = (1 - f) * (1 - f) * start.y + 2 * f * (1 - f) * cy + f * f * Y(336);
  clayAt(c, x, y, mix(from ? 65 : 104, 76, f) * s, mix(0.22, 0.72, f), false, px);
}
