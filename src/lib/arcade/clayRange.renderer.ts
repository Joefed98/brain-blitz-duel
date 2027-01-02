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

/** The painted range (Codex, 24 Dec 2026), 390 x 792 of play area at double size; the traps' windows are centred at (61, 466) and (316, 466). */
export const RANGE_URL = "/pull/range.webp?v=0873177195";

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

/** The painting is brighter than the signed range: this soft wash, px of 792 down, brings its sky and lawn to the picture's colours. Keep the trees and trap houses clear of the haze. */
const RANGE_WASH: Grade = [
  [0, [16, 86, 153], 0.32], [60, [45, 94, 147], 0.32], [130, [84, 111, 140], 0.32], [200, [120, 130, 152], 0.32], [270, [171, 162, 152], 0.32], [330, [165, 158, 145], 0.32], [390, [156, 156, 143], 0.12], [440, [110, 93, 106], 0.035],
  [478, [147, 92, 104], 0.035], [500, [92, 124, 133], 0.16], [560, [138, 156, 152], 0.32], [620, [133, 144, 146], 0.32], [680, [120, 129, 129], 0.32], [740, [78, 85, 96], 0.32], [792, [61, 65, 88], 0.32],
];

/** The widest the painting is stretched, its width over its height; a wider screen runs the range on to both sides. */
const RANGE_WIDEST = 0.72;
const RANGE_SHAPE = 390 / 792;

let washed: { of: HTMLImageElement; canvas: HTMLCanvasElement } | null = null;
/** The painting with its wash laid on, for a wide screen, where the grass beside it is already in the picture's colours. */
function washedRange(painting: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
  if (washed?.of === painting) return washed.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = painting.naturalWidth;
  canvas.height = painting.naturalHeight;
  const c = canvas.getContext("2d");
  if (!c) return painting;
  c.drawImage(painting, 0, 0);
  lay(c, RANGE_WASH, canvas.width, canvas.height, 1);
  washed = { of: painting, canvas };
  return canvas;
}

/** The range over a play area of any shape: the painting itself on a phone, with more sky, trees and grass beside it on a desk. */
export function paintRangeAcross(c: Ctx, w: number, h: number): void {
  const painting = rangeImage();
  if (!painting) return paintPlainRange(c, w, h);
  if (w / h <= RANGE_WIDEST) {
    c.drawImage(painting, 0, 0, w, h);
    return lay(c, RANGE_WASH, w, h, 1);
  }
  const art = washedRange(painting), iw = painting.naturalWidth, ih = painting.naturalHeight, aw = h * RANGE_SHAPE, left = (w - aw) / 2, k = aw / 390;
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
    for (let i = 0, x = side < 0 ? left - aw : left + aw; side < 0 ? x > -aw : x < w; i++, x += side * aw) slice(0, 1, 0, 0.468, x, i % 2 === 0);
    const from = 136 / 390, wide = 121 / 390, step = wide * aw, tuck = 0.045 * aw;
    for (let i = 0, x = side < 0 ? left - step + tuck : left + aw - tuck; side < 0 ? x > -step : x < w; i++, x += side * step) slice(from, wide, 0.468, 0.14, x, i % 2 === 0);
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
    m.fillRect(from ? 0.955 * iw : 0, ih * 0.468, 0.045 * iw, ih * 0.2);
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
const ORANGE: ClayInk = { under: "#4e1508", edge: "#a62c08", deep: "#e03600", body: "#ff5900", lit: "#ff9220", line: "#ffd06a", shine: "#ffe68a" };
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
    c.lineWidth = rx > 45 ? 0.85 : 1.55;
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
  dome.addColorStop(0, ink.lit);
  dome.addColorStop(0.35, ink.body);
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

/** The gull facing right, 90 x 44 units on the origin; `flap` 1 wings up (the signed pose), -1 down. */
function paintGull(c: Ctx, flap: number): void {
  // A beat turns each wing about its root: its height closes and opens again below, its outline stays the picture's.
  const lift = Math.abs(flap) < 0.16 ? (flap < 0 ? -0.16 : 0.16) : flap;
  c.lineJoin = "round";
  c.lineWidth = 0.7;
  c.strokeStyle = "rgba(70,86,114,0.5)";
  const wing = (root: number, fill: CanvasGradient, path: () => void, inside?: () => void) => {
    c.save();
    c.translate(0, root);
    c.scale(1, lift);
    c.translate(0, -root);
    c.fillStyle = fill;
    c.beginPath();
    path();
    c.closePath();
    c.restore();
    c.save();
    c.fillStyle = fill;
    c.fill();
    c.stroke();
    if (inside) {
      c.clip();
      c.translate(0, root);
      c.scale(1, lift);
      c.translate(0, -root);
      inside();
    }
    c.restore();
  };
  const tone = (x: number, y: number, tx: number, ty: number, stops: readonly (readonly [number, string])[]) => {
    const g = c.createLinearGradient(x, y, tx, ty);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    return g;
  };
  // The far wing.
  wing(8, tone(6, 8, 6, 8 - 25 * lift, [[0, "#a3b1c8"], [0.5, "#74859f"], [1, "#56657e"]]), () => {
    c.moveTo(0, 3);
    c.quadraticCurveTo(4, -7, 13, -12.2);
    c.quadraticCurveTo(18, -15, 23.6, -17);
    c.quadraticCurveTo(21.5, -12, 17.2, -9);
    c.lineTo(18, -7.6);
    c.quadraticCurveTo(13, -5.4, 11.4, -1);
    c.quadraticCurveTo(9.6, 4, 9.2, 9);
  });
  // The tail.
  c.fillStyle = "#e6edf6";
  c.beginPath();
  c.moveTo(-27, 11.6);
  c.lineTo(-43.8, 7.2);
  c.lineTo(-37.8, 13.2);
  c.lineTo(-44.6, 18.8);
  c.lineTo(-26, 17);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = tone(0, 6, 0, 23.5, [[0, "#f4f7fb"], [0.45, "#d5deea"], [1, "#7888a4"]]);
  c.beginPath();
  c.moveTo(-30.5, 14);
  c.bezierCurveTo(-18, 9.4, -4, 8, 15, 8.6);
  c.lineTo(26, 17);
  c.bezierCurveTo(18, 22, 8, 23.6, -3, 23);
  c.bezierCurveTo(-15, 22, -24, 18.6, -30.5, 14);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = tone(0, 0, 0, 19, [[0, "#ffffff"], [0.6, "#fbfaf6"], [1, "#d3dbe7"]]);
  c.beginPath();
  c.ellipse(25.6, 9.2, 9.2, 8.8, 0, -Math.PI * 0.8, Math.PI * 0.42);
  c.lineTo(20.6, 18.6);
  c.lineTo(16.4, 13);
  c.fill();
  c.fillStyle = tone(0, 6, 0, 13, [[0, "#ffb338"], [1, "#d97a12"]]);
  c.beginPath();
  c.moveTo(34, 6.4);
  c.quadraticCurveTo(40, 6.8, 44.8, 9.6);
  c.quadraticCurveTo(44, 11.4, 41.5, 11.6);
  c.lineTo(34, 12.4);
  c.closePath();
  c.fill();
  c.fillStyle = "#1d2634";
  c.beginPath();
  c.arc(29.4, 6.8, 2, 0, TAU);
  c.fill();
  // The near wing: white at the leading edge, grey to the trailing one, its tip dark.
  wing(12, tone(4, 12, -24, 12 - 24 * lift, [[0, "#c3cede"], [0.45, "#e9eff6"], [1, "#f6f8fb"]]), () => {
    c.moveTo(12, 11.6);
    c.quadraticCurveTo(-3, -7, -14.6, -14);
    c.quadraticCurveTo(-24, -19, -39, -20.6);
    c.lineTo(-31.6, -14.4);
    c.lineTo(-26, -9.4);
    c.lineTo(-20.6, -5);
    c.quadraticCurveTo(-18.4, 3, -14.6, 9);
    c.quadraticCurveTo(-12.4, 13.4, -9.6, 15.6);
    c.quadraticCurveTo(3, 16.2, 12, 11.6);
  }, () => {
    c.fillStyle = "#27344a";
    c.beginPath();
    c.moveTo(-42, -23);
    c.lineTo(-23.5, -18.4);
    c.lineTo(-27, -16);
    c.lineTo(-17.4, -11.6);
    c.lineTo(-22.4, -11.2);
    c.lineTo(-15.8, -5.4);
    c.lineTo(-22, -4);
    c.lineTo(-42, -16);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(140,158,188,0.55)";
    c.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-17.5 + i * 2.1, -3 + i * 4);
      c.quadraticCurveTo(-8 + i * 2.2, -1 + i * 4, -1 + i * 3, 4 + i * 2.6);
      c.stroke();
    }
  });
}

/** How wide a clay and a gull are drawn, world px: a clay's own judged circle (clayRev 15: 2 px over it, the most allowed), a gull's judged ellipse and 2 px. */
export function rangeSizes(state: Pick<ClayState, "body">): { clay: number; gold: number; gull: number } {
  const body = state.body;
  return { clay: body ? 2 * (body.r + 2) : 2 * CLAY_CONFIG.orangeHitRadius, gold: 2 * CLAY_CONFIG.goldHitRadius, gull: 2 * ((body?.rx ?? CLAY_BIRD_RX) + 2) };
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
    const k = rangeSizes(state).gull / 90;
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
  const next = clayNextGroup(state), stacked = [0, 0];
  // The signed finishes keep one mark at the left edge.
  for (const side of next?.sides ?? (clayGameFor(state.rev).isOver(state) ? [0] : [])) {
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
    c.arc(x, y, 8 + t * 3.8, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1 - Math.pow(age / SHARD_TICKS, 2);
  const fall = 0.056 * t * t;
  const spread = t * (1.72 - 0.3 * age / SHARD_TICKS);
  for (let q = 0; q < 4; q++) {
    const sx = q % 2 ? 1 : -1, sy = q > 1 ? 1 : -1;
    c.save();
    c.translate(x + drift * t + sx * spread, y + sy * t * (sy < 0 ? 1.58 : 0.7) + fall);
    c.rotate(turn + sx * spread * (q > 1 ? -0.042 : 0.061));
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
  /** The range runs past the sky's sides too (a short phone, a computer). */
  past?: boolean;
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
  if (!view.bare) nextMarks(ctx, state, worldH * 0.494, px);
  gulls(ctx, state, still, ahead);
  // A clay is drawn where the next tick will judge a tap made now, and leans the way it flies.
  const lean = (i: number, vy: number) => {
    const vx = state.schedule.vx[i]!, dir = vx < 0 ? -1 : 1;
    return dir * Math.min(0.42, Math.max(-0.42, Math.atan2(vy, Math.abs(vx)) * 0.62)) + (still ? 0 : Math.sin((tick + i * 11) * 0.21) * 0.04);
  };
  for (let i = 0; i < state.status.length; i++) {
    const gold = state.schedule.kind[i] === CLAY_KIND_GOLD, width = gold ? rangeSizes(state).gold : rangeSizes(state).clay;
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
  const worldH = clayWorldH(state);
  if (!view.bare) return arcadeFx(ctx, claySpec(worldH), state, () => drawRange(ctx, state, size, view), size);
  // The live range runs on below the sky, and past its sides on a short phone or a computer: the miss pulse's lines there
  // would cross the lawn, so the effects' world is that much larger than the sky and they fall outside the canvas.
  const side = view.past ? FX_PAST : 0, kx = size.width / CLAY_W, ky = size.height / worldH;
  ctx.save();
  ctx.translate(-side * kx, 0);
  arcadeFx(ctx, rangeSpec(worldH, side), state, () => {
    ctx.save();
    ctx.translate(side * kx, 0);
    drawRange(ctx, state, size, view);
    ctx.restore();
  }, { width: size.width + 2 * side * kx, height: size.height + FX_PAST * ky });
  ctx.restore();
}

const FX_PAST = 24;
const rangeSpecs = new Map<string, ReturnType<typeof claySpec>>();
function rangeSpec(worldH: number, side: number): ReturnType<typeof claySpec> {
  const key = `${worldH}:${side}`;
  let spec = rangeSpecs.get(key);
  if (!spec) {
    const sky = claySpec(worldH);
    spec = {
      ...sky, width: sky.width + 2 * side, height: worldH + FX_PAST,
      misses: (sky.misses ?? []).map((miss) => ({ ...miss, at: (...now: Parameters<NonNullable<typeof miss.at>>) => {
        const at = miss.at?.(...now);
        return at ? { ...at, x: at.x + side } : null;
      } })),
    };
    rangeSpecs.set(key, spec);
  }
  return spec;
}

/** The intro's still: a slice of the range, a clay just hit, one more to hit, the gull and a launch mark. */
export function drawPullStill(c: Ctx, w: number, h: number, ratio: number): void {
  const k = w / 390, art = rangeImage();
  c.clearRect(0, 0, w, h);
  c.save();
  c.scale(k, k);
  c.translate(0, h / k - 540);
  if (art) {
    c.drawImage(art, 0, 0, 390, 792);
    lay(c, RANGE_WASH, 390, 792, 1);
  } else paintPlainRange(c, 390, 792);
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
  [408, [222, 136, 96], 0.54], [456, [196, 134, 92], 0.51], [504, [172, 118, 90], 0.54], [552, [153, 90, 82], 0.62], [600, [122, 62, 76], 0.56], [648, [92, 50, 70], 0.57], [696, [62, 45, 66], 0.66], [744, [35, 32, 54], 0.76], [792, [15, 21, 51], 0.8],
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

/** Thin shadows from the sun: nothing at its light, strongest at the clouds. */
function shades(c: Ctx, x: number, y: number, r: number, count: number, half: number, turn: number, rgb: string, a: number): void {
  if (a <= 0.004) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, share] of [[0.14, 0], [0.5, 0.6], [0.72, 1], [1, 0]] as const) g.addColorStop(at, `rgba(${rgb}, ${a * share})`);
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

/** Each piece's way out from the break: past the peak's place to where it settles (px of 390 x 792), its turn there and the turn it flew with. */
const WAYS = [
  { mid: [-51, -44], end: [-104, -36], turn: 0, spin: 0.62 },
  { mid: [40, -64], end: [91, -66], turn: -0.338, spin: -0.45 },
  { mid: [-47, 48], end: [-65, 171], turn: 0, spin: 0.6 },
  { mid: [45, 52], end: [119, 145], turn: -0.311, spin: -0.78 },
] as const;

/** One of the broken clay's four pieces on the origin, px of 390 x 792: 0 and 1 are the back's, curled with a deep notch, 2 and 3 the front's strips (1 and 3 mirrored). */
function endShard(c: Ctx, q: number): void {
  if (q % 2) c.scale(-1, 1);
  c.lineCap = "butt";
  c.lineJoin = "round";
  const line = (path: () => void, ink: string, wide: number) => {
    c.beginPath();
    path();
    c.strokeStyle = ink;
    c.lineWidth = wide;
    c.stroke();
  };
  if (q < 2) {
    const shape = () => {
      c.moveTo(-32.4, -22.4);
      c.bezierCurveTo(-22, -31, -7, -27, 4, -21);
      c.bezierCurveTo(16, -14, 25, -5, 32.6, 3.4);
      c.lineTo(11, 12.6);
      c.lineTo(9.6, 28.4);
      c.bezierCurveTo(-2, 17, -13, 9, -17, 0);
      c.closePath();
    };
    const body = c.createRadialGradient(18, 1, 1, 14, 4, 50);
    body.addColorStop(0, "#ffc83e");
    body.addColorStop(0.2, "#ff9612");
    body.addColorStop(0.46, "#ff6a06");
    body.addColorStop(0.74, "#f24a04");
    body.addColorStop(1, "#ff8412");
    c.save();
    c.beginPath();
    shape();
    c.fillStyle = body;
    c.fill();
    c.clip();
    // The rim, the step and the dome's edge, each a dark fold with its light beside it.
    line(() => { c.moveTo(-34, -15); c.bezierCurveTo(-24, -25, -10, -22, 2, -17); c.bezierCurveTo(14, -10, 22, -2, 30, 8); }, "#a62c08", 3.6);
    line(() => { c.moveTo(-33, -11.6); c.bezierCurveTo(-23, -22, -11, -19, 0, -14.6); }, "#ffab42", 1.7);
    line(() => { c.moveTo(-16, 6); c.bezierCurveTo(-23, -10, -15, -19, -3, -14.6); }, "#a62c08", 2.4);
    line(() => { c.moveTo(-14, 6); c.bezierCurveTo(-21, -9, -13, -17.4, -2, -13.4); }, "#ffb84e", 1.3);
    line(() => { c.moveTo(1, 21); c.bezierCurveTo(-9, 6, -9, -11, 1, -11); c.bezierCurveTo(12, -10, 22, -3, 31, 7); }, "#ffc65c", 1.5);
    line(() => { c.moveTo(-6, -27); c.bezierCurveTo(8, -20, 22, -9, 34, 4); }, "#ffe79a", 2.6);
    c.restore();
    line(() => { c.moveTo(32.2, 3.8); c.lineTo(11, 12.6); c.lineTo(9.8, 28); }, "#74260a", 2.4);
    return;
  }
  const strip = () => {
    c.moveTo(-6, -24.4);
    c.lineTo(23, -19);
    c.bezierCurveTo(18, 0, 6, 19, -12, 30.6);
    c.lineTo(-24.4, 29.4);
    c.lineTo(-14, 7);
    c.bezierCurveTo(-9, -3, -9, -14, -6, -24.4);
    c.closePath();
  };
  // The dark underside shows below its outer edge, and a splinter of it above.
  c.fillStyle = "#58180a";
  c.beginPath();
  c.moveTo(10, 14.6);
  c.bezierCurveTo(4, 24, -4, 31, -14, 32);
  c.lineTo(-22, 30.6);
  c.lineTo(4, 14);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-16.8, -27.6);
  c.lineTo(-4.4, -33);
  c.lineTo(-5, -24.4);
  c.closePath();
  c.fill();
  c.save();
  c.beginPath();
  strip();
  const body = c.createLinearGradient(-14, -10, 12, 6);
  body.addColorStop(0, "#ee4a04");
  body.addColorStop(0.5, "#fb5a06");
  body.addColorStop(1, "#ff8a1a");
  c.fillStyle = body;
  c.fill();
  c.clip();
  for (const [at, ink, wide] of [[0, "#ffb24a", 2.2], [2.4, "#a62c08", 3], [10.4, "#ffc256", 2.2], [13.4, "#a62c08", 2.6], [18.6, "#ffab42", 1.6]] as const) line(() => {
    c.moveTo(3.4 + at, -26);
    c.bezierCurveTo(-1 + at * 0.96, -8 + at * 0.1, -9 + at * 0.8, 6 + at * 0.4, -22 + at * 0.42, 21 + at * 0.62);
  }, ink, wide);
  c.restore();
  line(() => { c.moveTo(-6, -24.4); c.lineTo(28, -18.2); }, "#74260a", 1.5);
}

/**
 * A finish over the ended stage, in its CSS px: `p` 0 to 1. `from` is where the last clay was and how wide (null: over the range), and
 * the canvas lies over the range, the gun and the shells.
 */
export function drawClayEnd(c: Ctx, w: number, h: number, outcome: RoundOutcome, p: number, from: { x: number; y: number; w: number } | null, px: number, close = false): void {
  const vw = w / h > RANGE_WIDEST ? h * RANGE_SHAPE : w, side = (w - vw) / 2, sx = vw / 390, sy = h / 792, s = Math.min(sx, sy), X = (x: number) => side + x * sx, Y = (y: number) => y * sy;
  if (outcome.result === "win") {
    lay(c, GOLDEN, w, h, ramp(p, 0.06, 0.36));
    const up = ramp(p, 0.1, 0.34), peak = ramp(p, 0.1, 0.26) * (1 - ramp(p, 0.46, 0.66)), sun = { x: X(195), y: Y(303) };
    glow(c, sun.x, sun.y, 250 * s, "255, 238, 158", 0.62 * up + 0.3 * peak);
    // At the break thin shadows cross the evening from the sun; then the light opens between them.
    shades(c, sun.x, sun.y, 340 * s, 17, 0.02, -Math.PI / 2, "74, 52, 92", 0.36 * peak);
    const open = ramp(p, 0.36, 0.62);
    rays(c, sun.x, sun.y, mix(120, 285, open) * s, 20, 0.078, p * 0.35 + 0.05, "255, 244, 176", 0.44 * open);
    c.fillStyle = `rgba(255, 251, 216, ${up})`;
    c.beginPath();
    c.arc(sun.x, sun.y, 30 * s * mix(0.3, 1, up), 0, TAU);
    c.fill();
    const at = { x: X(195), y: Y(217) }, start = from ?? { x: X(-40), y: Y(330) };
    if (p < 0.1) {
      const t = p / 0.1;
      clayAt(c, mix(start.x, at.x, t), mix(start.y, at.y, t) - 32 * s * Math.sin(Math.PI * t), mix(from?.w ?? 65 * s, 104 * s, t), 0.2, false, px);
      return;
    }
    const t = 1 - Math.pow(1 - clamp((p - 0.1) / 0.66), 2.1), bang = clamp((p - 0.1) / 0.46);
    if (bang < 1) {
      glow(c, at.x, at.y, (65 + 28 * bang) * s, "255, 208, 86", 0.95 * (1 - bang));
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
    WAYS.forEach(({ mid, end, turn, spin }, q) => {
      const on = 2 * t * (1 - t), off = t * t, cx = 2 * mid[0] - end[0] / 2, cy = 2 * mid[1] - end[1] / 2;
      c.save();
      c.translate(at.x + (on * cx + off * end[0]) * sx, at.y + (on * cy + off * end[1]) * sy);
      c.rotate(turn + spin * (1 - t));
      c.scale(s, s);
      endShard(c, q);
      c.restore();
    });
    return;
  }
  const lit = ramp(p, 0.16, 0.3) * (p < 0.3 && p > 0.2 ? 0.7 + 0.3 * Math.cos(p * 190) : 1);
  lay(c, DUSK, w, h, ramp(p, 0, close ? 0.56 : 0.3));
  glow(c, X(195), Y(338), 180 * s, "247, 150, 108", 0.52 * ramp(p, 0.04, 0.34));
  // The two traps light up, and their lamps fall down the range.
  for (const [x, half, left, right] of [[66, 25, -56, 150], [316, 25, 224, 446]] as const) {
    const y = Y(466), beam = c.createLinearGradient(0, y, 0, h);
    beam.addColorStop(0, `rgba(255, 222, 112, ${0.5 * lit})`);
    beam.addColorStop(0.4, `rgba(250, 206, 104, ${0.22 * lit})`);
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
  clayAt(c, x, y, mix(from?.w ?? 104 * s, 76 * s, f), mix(0.22, 0.72, f), false, px);
}
