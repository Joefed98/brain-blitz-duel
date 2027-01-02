/**
 * Tenfall's look from tenRev 9 (the signed December 2026 pictures; display only): four planks down to the foot of the
 * screen, raised cream and blue tiles, the next three tiles ghosted in the lanes they will fall in, the pressed tile in gold with
 * its landing above it, and the round's finish. Earlier revisions keep tenDrop.renderer.ts's own boards.
 *
 * Everything is drawn from the sim's state and nothing is written to it. A tile's drawn shape stays within 2 px of its
 * collision rectangle (tdTileBox), whatever the phone's shape.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { reducedMotion } from "./art.renderer";
import { rngBelow, type CanvasSize } from "./engine";
import {
  tdApply,
  tdIncoming,
  tdKind,
  tdLabel,
  tdTargetsOf,
  TD_COL_W,
  TD_CONFIG,
  TD_DIGIT,
  TD_MINUS,
  TD_PREVIEW_TILES,
  type TenDropState,
} from "./tenDrop";

const FONT = "'Archivo', system-ui, sans-serif";
const INK = "#101c35";

/** The planks (scripts/looks-art/tendrop-planks.py), or null until they have loaded. */
const PLANKS_URL = "/speed-art/tenfall-planks.webp?v=b211ba3ff3";
let planksImage: HTMLImageElement | null = null;
export function tdPlanks(): HTMLImageElement | null {
  if (typeof Image === "undefined" || typeof document === "undefined") return null;
  if (!planksImage) {
    planksImage = new Image();
    planksImage.decoding = "async";
    planksImage.src = PLANKS_URL;
  }
  return planksImage.complete && planksImage.naturalWidth > 0 ? planksImage : null;
}

/** What the live stage adds to a frame; a reveal or a replay gives none of it. */
export interface TdLookView {
  /** The strip over the board's top edge, and the wood below its foot (CSS px): the picture runs under the one and into the other. */
  top?: number;
  foot?: number;
  /** The pressed tile's id. */
  held?: number | null;
  /** The round's finish, 0 to 1. */
  finish?: { win: boolean; progress: number } | null;
}

/** What `drawTenDrop` remembers between frames, as this look uses it. */
export interface TdLookMemo {
  ghosts: readonly { x: number; y: number; tile?: number; label: string; at: number; ms: number; grow: boolean }[];
  rings: readonly { x: number; y: number; at: number; colour: string }[];
}

type LaneMap = { sx: number; tileH: number; y: (worldY: number) => number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const span = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The board's shape, 0 (the picture at 375 × 667) to 1 (390 × 844, and anything taller). */
function tallness(width: number, boardH: number): number {
  return clamp01((boardH / width - 558 / 375) / (719 / 390 - 558 / 375));
}

/** A tile's drawn box over its collision rectangle (both centred alike), never more than 2 px past it on any side. */
export function tdTileBox(simW: number, simH: number, width: number, tall: number): { w: number; h: number; ledge: number; r: number } {
  const w = Math.min(simW + 4, width * lerp(76 / 375, 86 / 390, tall));
  const h = Math.min(simH + 4, w * 0.87);
  return { w, h, ledge: h * 0.068, r: w * 0.128 };
}

/** The tile's words: a plus on an addition, so every tile says what it does. */
export function tdSignedLabel(tile: number): string {
  return tdKind(tile) === TD_DIGIT ? `+${tdLabel(tile)}` : tdLabel(tile);
}

/** The lanes the next tiles fall in, first the next one: the sim's own draws, run ahead on a copy (one draw a tile). */
export function tdIncomingCols(s: Pick<TenDropState, "rng" | "recentCols">, count = TD_PREVIEW_TILES): number[] {
  let rng = s.rng;
  let recent = [...s.recentCols];
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const free: number[] = [];
    for (let col = 0; col < TD_CONFIG.cols; col++) if (!recent.includes(col)) free.push(col);
    const pick = rngBelow(rng, free.length);
    rng = pick.state;
    const col = free[pick.value]!;
    out.push(col);
    recent = [...recent, col].slice(-TD_CONFIG.avoidRecentCols);
  }
  return out;
}

/** The total a pressed tile would leave: 0 past the target, null for one that won't go (tdLanding's words, in a figure). */
export function tdLandsOn(tile: number, total: number, target: number): number | null {
  const result = tdApply(tile, total);
  return result !== null && result > target ? 0 : result;
}

/* ------------------------------- Tiles ------------------------------- */

type Face = "cream" | "blue" | "gold" | "red";
const FACES: Record<Face, { face: [string, string, string]; rim: [string, string]; ledge: [string, string, string]; ink: string }> = {
  cream: { face: ["#fffefa", "#fff3df", "#f7d9a6"], rim: ["#fde0b0", "#ffeccb"], ledge: ["#a87338", "#dfae70", "#8f5c2a"], ink: INK },
  blue: { face: ["#6fb4ff", "#3b7bf0", "#1c44bb"], rim: ["#a5ceff", "#6d9cf2"], ledge: ["#173a9c", "#2a56c4", "#12307f"], ink: "#ffffff" },
  gold: { face: ["#ffee88", "#ffcd30", "#ffa10d"], rim: ["#fff0b4", "#fff0c0"], ledge: ["#b86d06", "#e59312", "#a55f04"], ink: INK },
  red: { face: ["#ffa394", "#e4574a", "#b32a24"], rim: ["#ffd0c6", "#f39184"], ledge: ["#7c1a17", "#a92c26", "#6d1412"], ink: "#ffffff" },
};
const PAD = 10;
const sprites = new Map<string, ArtCanvas>();
let spriteKey = "";

function faceOf(tile: number, held: boolean, refused: boolean): Face {
  if (refused) return "red";
  if (held) return "gold";
  const k = tdKind(tile);
  return k === TD_DIGIT || k === TD_MINUS ? "cream" : "blue";
}

/** One raised tile: the lit face, its rim, the ledge under it and a soft shadow on the wood. `w` × `h` is the whole tile. */
function tile(label: string, face: Face, w: number, h: number, ledge: number, r: number, tall: number, ratio: number, ready: boolean): ArtCanvas | null {
  const size = `${w.toFixed(1)}x${h.toFixed(1)}@${ratio}${ready ? "f" : ""}`;
  if (size !== spriteKey) {
    sprites.clear();
    spriteKey = size;
  }
  const key = `${face}|${label}`;
  const hit = sprites.get(key);
  if (hit) return hit;
  const canvas = artCanvas(Math.ceil((w + PAD * 2) * ratio), Math.ceil((h + PAD * 2) * ratio));
  const c = canvas && artContext(canvas);
  if (!canvas || !c) return null;
  c.scale(ratio, ratio);
  c.translate(PAD, PAD);
  const look = FACES[face];
  const fh = h - ledge;
  c.save();
  c.shadowColor = "rgba(44,10,2,0.9)";
  c.shadowBlur = 7 * ratio;
  c.shadowOffsetY = 5 * ratio;
  const side = c.createLinearGradient(0, 0, w, 0);
  side.addColorStop(0, look.ledge[0]);
  side.addColorStop(0.23, look.ledge[1]);
  side.addColorStop(1, look.ledge[2]);
  c.fillStyle = side;
  c.beginPath();
  c.roundRect(0.7, ledge, w - 1.4, fh, r);
  c.fill();
  c.restore();
  // The rim, then the face set into it, lit from the top left.
  const rim = c.createLinearGradient(0, 0, 0, fh);
  rim.addColorStop(0, look.rim[0]);
  rim.addColorStop(1, look.rim[1]);
  c.fillStyle = rim;
  c.beginPath();
  c.roundRect(0, 0, w, fh, r);
  c.fill();
  const lit = c.createLinearGradient(w * 0.12, 0, w * 0.88, fh);
  lit.addColorStop(0, look.face[0]);
  lit.addColorStop(0.38, look.face[1]);
  lit.addColorStop(1, look.face[2]);
  c.fillStyle = lit;
  c.beginPath();
  c.roundRect(2, 2, w - 4, fh - 4.4, r - 1.6);
  c.fill();
  // A fine shade inside the lower right corner and a glint along the upper left one.
  c.lineWidth = 0.8;
  c.strokeStyle = face === "blue" ? "rgba(10,28,96,0.45)" : "rgba(120,72,20,0.4)";
  c.beginPath();
  c.moveTo(r * 0.62, fh - 3.6);
  c.quadraticCurveTo(r * 0.8, fh - 2.9, r * 1.1, fh - 2.9);
  c.arcTo(w - 2.5, fh - 2.9, w - 2.5, fh * 0.72, Math.max(0, r - 2));
  c.lineTo(w - 2.5, fh * 0.8);
  c.stroke();
  c.lineWidth = 1.2;
  c.strokeStyle = "rgba(255,255,255,0.55)";
  c.beginPath();
  c.moveTo(3.2, fh * 0.3);
  c.arcTo(3.2, 3, w * 0.66, 3, Math.max(0, r - 3));
  c.lineTo(w * 0.66, 3);
  c.stroke();
  write(c, label, w / 2, fh / 2, lerp(26.5, 32.5, tall) * (w / lerp(76, 86, tall)), lerp(1.17, 1.01, tall), w * 0.86, look.ink);
  sprites.set(key, canvas);
  return canvas;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** One line of figures, centred on a point, `wide` as the picture draws them, and never past `max` px. */
function write(c: Ctx, text: string, x: number, y: number, px: number, wide: number, max: number, ink: string): void {
  c.save();
  c.font = `900 ${px.toFixed(2)}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const w = c.measureText(text).width * wide;
  const k = Math.min(1, max / Math.max(1, w));
  c.translate(x, y + px * 0.343 * k);
  c.scale(wide * k, k);
  c.fillStyle = ink;
  c.fillText(text, 0, 0);
  c.restore();
}

function blit(ctx: CanvasRenderingContext2D, sprite: ArtCanvas, cx: number, cy: number, w: number, h: number, k = 1, turn = 0): void {
  const dw = w + PAD * 2;
  const dh = h + PAD * 2;
  if (!turn && k === 1) {
    ctx.drawImage(sprite as CanvasImageSource, cx - dw / 2, cy - dh / 2, dw, dh);
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.scale(k, k);
  ctx.drawImage(sprite as CanvasImageSource, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

/* ------------------------------- The board ------------------------------- */

/** The planks over a box, from under the strip to the foot of the screen. Until the image loads, plain lit planks. */
function wood(ctx: CanvasRenderingContext2D, width: number, top: number, bottom: number): void {
  const art = tdPlanks();
  const h = bottom - top;
  if (art) {
    ctx.drawImage(art, 0, top, width, h);
    return;
  }
  const cw = width / 4;
  for (let col = 0; col < 4; col++) {
    const g = ctx.createLinearGradient(col * cw, 0, (col + 1) * cw, 0);
    g.addColorStop(0, "#8f3f18");
    g.addColorStop(0.45, "#c56f38");
    g.addColorStop(1, "#97451c");
    ctx.fillStyle = g;
    ctx.fillRect(col * cw, top, cw, h);
    ctx.fillStyle = "#4a1508";
    ctx.fillRect((col + 1) * cw - 1.5, top, 1.5, h);
  }
}

/** The next three tiles, ghosted at the top of the lanes they will fall in; the nearest one is the clearest. */
function incoming(ctx: CanvasRenderingContext2D, s: TenDropState, width: number, top: number, tall: number): void {
  const cw = width / TD_CONFIG.cols;
  const k = width / lerp(375, 390, tall);
  const w = lerp(62.5, 65, tall) * k;
  const h = lerp(35.5, 47, tall) * k;
  const y = top + lerp(5.6, 7.3, tall);
  const cols = tdIncomingCols(s);
  tdIncoming(s).forEach((code, i) => {
    const x = (cols[i]! + 0.5) * cw - w / 2;
    const op = tdKind(code) !== TD_DIGIT && tdKind(code) !== TD_MINUS;
    ctx.save();
    ctx.globalAlpha = [1, 0.92, 0.84][i] ?? 0.84;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fillStyle = op ? "rgba(112,108,176,0.62)" : "rgba(255,240,222,0.27)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255,236,214,0.5)";
    ctx.stroke();
    write(ctx, tdSignedLabel(code), x + w / 2, y + h / 2, lerp(19.5, 24, tall) * k, lerp(1.16, 0.98, tall), w * 0.88, "rgba(250,232,212,0.88)");
    ctx.restore();
  });
}

/** The pressed tile's landing: a dark plate over the tile, pointing at it. */
function landing(ctx: CanvasRenderingContext2D, number: number | null, cx: number, tileTop: number, width: number, top: number, tall: number): void {
  const k = width / lerp(375, 390, tall);
  const w = lerp(79, 83, tall) * k;
  const h = lerp(37, 48, tall) * k;
  const tip = lerp(10, 13, tall) * k;
  const x = Math.min(width - w - 2, Math.max(2, cx - w / 2));
  const y = Math.max(top + 3, tileTop - lerp(6, 13, tall) - tip - h);
  ctx.save();
  ctx.fillStyle = "#ffc93f";
  ctx.beginPath();
  ctx.moveTo(cx - tip * 0.85, y + h - 1);
  ctx.lineTo(cx + tip * 0.85, y + h - 1);
  ctx.lineTo(cx, y + h + tip);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = "#17131f";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffc93f";
  ctx.stroke();
  // Two figures or fewer are set larger.
  const px = lerp(16.5, 20.5, tall) * k * (number !== null && number < 100 ? 1.15 : 1);
  if (number === null) write(ctx, "won’t go", x + w / 2, y + h / 2, px * 0.8, 1, w * 0.86, "#ffd451");
  else {
    // A fine arrow, then the total the tile leaves.
    const figures = String(number);
    const wide = lerp(1.16, 0.99, tall);
    ctx.font = `900 ${px}px ${FONT}`;
    const shaft = 14 * k;
    const gap = 9.5 * k;
    const words = Math.min(w - shaft - gap - 12 * k, ctx.measureText(figures).width * wide);
    const x0 = x + (w - shaft - gap - words) / 2 + 1.5 * k;
    const ay = y + h / 2 + lerp(2, 3.2, tall) * k;
    ctx.lineWidth = 1.15 * k;
    ctx.strokeStyle = "#ffd451";
    ctx.beginPath();
    ctx.moveTo(x0, ay);
    ctx.lineTo(x0 + shaft, ay);
    ctx.moveTo(x0 + shaft - 3.6 * k, ay - 2.7 * k);
    ctx.lineTo(x0 + shaft, ay);
    ctx.lineTo(x0 + shaft - 3.6 * k, ay + 2.7 * k);
    ctx.stroke();
    write(ctx, figures, x0 + shaft + gap + words / 2, y + h / 2, px, wide, words, "#ffd451");
  }
  ctx.restore();
}

/**
 * One frame of tenRev 9's board (the caller has set the canvas to CSS px and cleared it). `size` is the board's own box:
 * the wood runs from `view.top` (the strip's foot) past the box to the foot of the screen (`drawTenDropFoot`).
 */
export function drawTenDropLook(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, ratio: number, now: number, map: LaneMap, memo: TdLookMemo, ready: boolean, view: TdLookView): void {
  const top = view.top ?? 0;
  const foot = view.foot ?? 0;
  const reduced = reducedMotion();
  const tall = tallness(size.width, size.height - top + foot);
  const finish = view.finish ?? null;
  const p = finish?.progress ?? 0;
  wood(ctx, size.width, top, size.height + foot);
  const simW = TD_CONFIG.tileW * map.sx;
  const box = tdTileBox(simW, map.tileH, size.width, tall);
  const { w, h } = box;
  const draw = (label: string, face: Face, cx: number, cy: number, k = 1, turn = 0) => {
    const sprite = tile(label, face, w, h, box.ledge, box.r, tall, ratio, ready);
    if (sprite) blit(ctx, sprite, cx, cy, w, h, k, turn);
  };
  const over = s.cleared >= tdTargetsOf(s);

  if (!finish && !over) incoming(ctx, s, size.width, top, tall);
  if (finish?.win) {
    drawWin(ctx, s, size, foot, tall, p, box, draw, () => liveTiles(1 - span(p, 0, 0.1)));
    return;
  }

  // An overshoot takes the total back to 0: the board's edge flashes red for the sim's 24-tick reset window.
  const sinceReset = s.tick - s.resetTick;
  if (s.resets > 0 && sinceReset >= 0 && sinceReset < 24) {
    ctx.strokeStyle = `rgba(236,64,52,${0.85 * (1 - sinceReset / 24)})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, top + 3, size.width - 6, size.height + foot - top - 6);
  }
  liveTiles(1);
  if (finish) {
    drawLoss(ctx, s, size, top, foot, tall, p);
    // The tile held as the clock ran out keeps a little of its gold in the dark, its figure fading into it.
    const last = s.tiles.find((t) => t.id === view.held);
    if (last) {
      const deep = span(p, 0.5, 0.78);
      const w0 = w - 3.4;
      const h0 = h - box.ledge - 3.8;
      ctx.fillStyle = `rgba(${lerp(200, 134, deep)},${lerp(165, 112, deep)},${lerp(94, 62, deep)},${0.24 * easeOut(span(p, 0.1, 0.42))})`;
      ctx.beginPath();
      ctx.roundRect(((last.col + 0.5) * TD_COL_W) * map.sx - w0 / 2, map.y(last.y / 256) + map.tileH / 2 - h / 2 + 1.7, w0, h0, box.r - 1.5);
      ctx.fill();
    }
    return;
  }

  // The tapped tile swells and goes; a target made rings gold from it, an overshoot red.
  for (const g of memo.ghosts) {
    const f = clamp01((now - g.at) / g.ms);
    ctx.globalAlpha = 1 - f;
    draw(/^\d/.test(g.label) ? `+${g.label}` : g.label, "gold", (g.x + TD_CONFIG.tileW / 2) * map.sx, map.y(g.y) + map.tileH / 2, reduced || !g.grow ? 1 : 1 + 0.12 * f);
  }
  ctx.globalAlpha = 1;
  if (reduced) return;
  for (const r of memo.rings) {
    const f = clamp01((now - r.at) / 360);
    ctx.globalAlpha = 1 - f;
    ctx.strokeStyle = r.colour;
    ctx.lineWidth = 4 * (1 - f) + 1;
    ctx.beginPath();
    ctx.arc(r.x * map.sx, map.y(r.y - TD_CONFIG.tileH / 2) + map.tileH / 2, (24 + 70 * f) * map.sx, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  function liveTiles(alpha: number): void {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    let held: { cx: number; cy: number; tile: number } | null = null;
    for (const t of s.tiles) {
      const refused = s.tick < t.shakeUntil;
      const dx = refused && !finish && !reduced ? (s.tick % 4 < 2 ? -2 : 2) : 0;
      const cx = ((t.col + 0.5) * TD_COL_W + dx) * map.sx;
      const cy = map.y(t.y / 256) + map.tileH / 2;
      const isHeld = t.id === view.held;
      if (isHeld) held = { cx, cy, tile: t.tile };
      draw(tdSignedLabel(t.tile), faceOf(t.tile, isHeld, refused), cx, cy);
    }
    if (held) landing(ctx, tdLandsOn(held.tile, s.total, s.plan.targets[s.stage]!), held.cx, held.cy - h / 2, size.width, top, tall);
    ctx.globalAlpha = 1;
  }
}

/** The strip of wood under the board's box, to the foot of the screen (its own small canvas): the same picture, carried on. */
export function drawTenDropFoot(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, ratio: number, map: LaneMap, ready: boolean, view: TdLookView): void {
  const foot = view.foot ?? 0;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size.width, foot);
  ctx.translate(0, -size.height);
  drawTenDropLook(ctx, s, size, ratio, 0, map, { ghosts: [], rings: [] }, ready, view);
}

/* ------------------------------- The finish ------------------------------- */

type Box = ReturnType<typeof tdTileBox>;
type DrawTile = (label: string, face: Face, cx: number, cy: number, k?: number, turn?: number) => void;

/** How the made targets stack: rows from the bottom, four wide, and the last one alone on top. */
export function tdStackRows(count: number): number[] {
  const rows: number[] = [];
  let left = count - 1;
  for (let wide = 4; left > 0; wide = Math.max(1, wide - 1)) {
    const n = Math.min(wide, left);
    rows.push(n);
    left -= n;
  }
  return [...rows, 1];
}

const bandHeight = (tall: number, size: CanvasSize) => lerp(73, 93, tall) * (size.width / lerp(375, 390, tall));

/** The dark foot with a coin for each target: bronze as its target is made, hollow for one missed. */
function coins(ctx: CanvasRenderingContext2D, size: CanvasSize, foot: number, tall: number, shown: number, count: number, lit: (i: number) => number, warm: number, flare = 0): void {
  if (shown <= 0) return;
  const bh = bandHeight(tall, size);
  const bottom = size.height + foot;
  const y = bottom - bh;
  const k = size.width / lerp(375, 390, tall);
  ctx.save();
  ctx.globalAlpha = shown;
  const g = ctx.createLinearGradient(0, y, 0, bottom);
  g.addColorStop(0, "#272233");
  g.addColorStop(0.45, "#17141f");
  g.addColorStop(1, "#110f18");
  ctx.fillStyle = g;
  ctx.fillRect(0, y, size.width, bh);
  const pitch = (size.width * 37 * 9) / 390 / (count - 1);
  const x0 = (size.width - pitch * (count - 1)) / 2;
  const cy = y + bh * 0.485;
  const r = lerp(13, 14.6, tall) * k;
  if (warm > 0) {
    const gold = ctx.createLinearGradient(0, y, 0, y + bh * 0.95);
    gold.addColorStop(0, `rgba(236,194,96,${0.38 * warm})`);
    gold.addColorStop(0.55, `rgba(236,194,96,${0.09 * warm})`);
    gold.addColorStop(0.8, "rgba(236,194,96,0)");
    ctx.fillStyle = gold;
    ctx.fillRect(0, y, size.width, bh);
    // A pool of it under each lane.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, size.width, bh);
    ctx.clip();
    for (let col = 0; col < 4; col++) {
      const px = ((col + 0.5) * size.width) / 4;
      const pool = ctx.createRadialGradient(px, y + bh * 0.3, 0, px, y + bh * 0.3, bh * 0.66);
      pool.addColorStop(0, `rgba(236,194,96,${0.2 * warm})`);
      pool.addColorStop(0.55, `rgba(236,194,96,${0.12 * warm})`);
      pool.addColorStop(1, "rgba(236,194,96,0)");
      ctx.fillStyle = pool;
      ctx.fillRect(px - bh, y, bh * 2, bh);
    }
    ctx.restore();
  }
  const line = ctx.createLinearGradient(0, 0, size.width, 0);
  line.addColorStop(0, "#a36a2c");
  line.addColorStop(0.35, "#ffdf95");
  line.addColorStop(1, "#8c5222");
  ctx.fillStyle = line;
  ctx.fillRect(0, y - 0.5, size.width, 1.5);
  // The banked coins' light pools behind them as they come on.
  if (flare > 0)
    for (let i = 0; i < count; i++) {
      const cx = x0 + i * pitch;
      const pool = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 3.3);
      pool.addColorStop(0, `rgba(240,190,80,${0.36 * flare * lit(i)})`);
      pool.addColorStop(1, "rgba(240,190,80,0)");
      ctx.fillStyle = pool;
      ctx.fillRect(cx - r * 3.3, cy - r * 3.3, r * 6.6, r * 6.6);
    }
  for (let i = 0; i < count; i++) {
    const cx = x0 + i * pitch;
    const on = lit(i);
    if (on < 1) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#6c6078";
      ctx.fillStyle = "#14111b";
      ctx.beginPath();
      ctx.arc(cx, cy, r - 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (on <= 0) continue;
    ctx.globalAlpha = shown * on;
    if (!warm) {
      const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.75);
      halo.addColorStop(0, "rgba(255,206,92,0.4)");
      halo.addColorStop(1, "rgba(255,206,92,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    }
    const deep = warm > 0;
    const disc = ctx.createLinearGradient(cx - r * 0.45, cy - r * 0.8, cx + r * 0.5, cy + r * 0.85);
    disc.addColorStop(0, deep ? "#e9ab46" : "#f6c862");
    disc.addColorStop(0.45, deep ? "#cf8f39" : "#e2a848");
    disc.addColorStop(0.74, deep ? "#a8672b" : "#d0923b");
    disc.addColorStop(0.77, deep ? "#94521f" : "#c78734");
    disc.addColorStop(0.86, deep ? "#b9792f" : "#dca045");
    disc.addColorStop(1, deep ? "#dc9c40" : "#edb650");
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = "#ffe7a6";
    ctx.stroke();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "rgba(128,74,20,0.42)";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = shown;
  }
  ctx.restore();
}

/** Every target made: they stack in gold from the foot up, the last one drops onto the stack and the four lanes light from below. */
function drawWin(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, foot: number, tall: number, p: number, box: Box, draw: DrawTile, before: () => void): void {
  const count = tdTargetsOf(s);
  const bottom = size.height + foot - bandHeight(tall, size);
  const unit = box.w / 86;
  const light = easeOut(span(p, 0.26, 0.5));
  before();
  // The lanes' light: a wide warm wash at the foot and one beam a lane, both rising from the foot. The boards between keep their own colour.
  if (light > 0) {
    const calm = span(p, 0.56, 0.8);
    ctx.fillStyle = `rgba(92,26,4,${0.13 * light})`;
    ctx.fillRect(0, 0, size.width, bottom);
    const wash = ctx.createLinearGradient(0, bottom, 0, bottom - bottom * 0.235);
    wash.addColorStop(0, `rgba(218,170,78,${0.84 * light})`);
    wash.addColorStop(0.4, `rgba(214,166,76,${0.6 * light})`);
    wash.addColorStop(1, "rgba(214,166,76,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, bottom - bottom * 0.235, size.width, bottom * 0.235);
    const reach = (bottom - beamTop(bottom, tall)) * light;
    const cw = size.width / 4;
    for (let col = 0; col < 4; col++) {
      const x = (col + 0.5) * cw;
      const beam = ctx.createLinearGradient(0, bottom, 0, bottom - reach);
      const dim = 1 - 0.3 * calm;
      beam.addColorStop(0, `rgba(255,210,96,${0.9 * dim})`);
      beam.addColorStop(0.16, `rgba(255,205,96,${0.78 * dim})`);
      beam.addColorStop(0.3, `rgba(236,184,88,${0.62 * (1 - 0.4 * calm)})`);
      beam.addColorStop(0.58, `rgba(226,176,84,${0.45 * (1 - 0.45 * calm)})`);
      beam.addColorStop(0.82, `rgba(226,176,84,${0.17 * (1 - 0.45 * calm)})`);
      beam.addColorStop(1, "rgba(226,176,84,0)");
      ctx.fillStyle = beam;
      ctx.globalAlpha = light;
      ctx.beginPath();
      ctx.moveTo(x - 2.5, bottom);
      ctx.lineTo(x + 2.5, bottom);
      ctx.lineTo(x + cw * 0.5, bottom - reach);
      ctx.lineTo(x - cw * 0.5, bottom - reach);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  const rows = tdStackRows(count);
  const pitchX = 93 * unit;
  const pitchY = 99 * unit;
  const y0 = bottom - 108 * unit;
  const landAt = 0.53;
  // The last target lands on the stack at `landAt`: the others rock on their edges and settle.
  const rock = p >= landAt ? Math.exp(-(p - landAt) * 26) * Math.cos((p - landAt) * 70) : span(p, 0.4, landAt) * 0.9;
  let n = 0;
  rows.forEach((wide, row) => {
    for (let i = 0; i < wide; i++, n++) {
      const x = size.width / 2 + (i - (wide - 1) / 2) * pitchX;
      const last = n === count - 1;
      const y = last ? y0 - (row - 1) * pitchY - 118 * unit : y0 - row * pitchY;
      if (last) {
        const f = span(p, 0.3, landAt);
        if (f <= 0) continue;
        const cy = lerp(-box.h, y, f * f) - 0.09 * box.h * Math.sin(Math.PI * span(p, landAt, landAt + 0.09));
        const calm = span(p, landAt, 0.8);
        const turn = lerp(0.095, 0.06, span(p, 0.48, 0.66));
        halo(ctx, x, cy, lerp(150, 132, calm) * unit, lerp(0.5, 0.42, calm) * f);
        glow(ctx, x, cy - box.h * 0.48, lerp(84, 44, calm) * unit, lerp(1, 0.85, calm));
        // The board it rode down on: a dark edge that shows round the tilted tile.
        ctx.save();
        ctx.translate(x, cy - box.ledge * 0.4);
        ctx.rotate(turn * 0.25);
        ctx.fillStyle = "#8c4a22";
        ctx.beginPath();
        ctx.roundRect(-box.w * 0.538, -box.h * 0.5, box.w * 1.076, box.h * 1.02, box.r);
        ctx.fill();
        ctx.restore();
        draw(String(s.plan.targets[n]!), "gold", x, cy, 1.06, turn);
        glint(ctx, x, cy - box.h * 0.46, lerp(88, 40, calm) * unit, lerp(1, 0.5, calm));
        continue;
      }
      const f = easeOut(span(p, 0.06 + n * 0.028, 0.2 + n * 0.028));
      if (f <= 0) continue;
      ctx.globalAlpha = clamp01(f * 2);
      draw(String(s.plan.targets[n]!), "gold", x, y + (1 - f) * 90 * unit, 1.03, rock * 0.048 * (n % 2 ? 1 : -1));
      ctx.globalAlpha = 1;
    }
  });
  coins(ctx, size, foot, tall, span(p, 0.02, 0.14), count, (i) => (i === count - 1 ? span(p, landAt - 0.09, landAt - 0.04) : span(p, 0.1 + i * 0.03, 0.16 + i * 0.03)), light);
}
/** Where the beams fade out: just under the board's top edge. */
function beamTop(bottom: number, tall: number): number {
  return bottom * 0.02 + lerp(20, 30, tall);
}

/** The warm light the last tile carries onto the boards round it. */
function halo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(236,186,84,${a})`);
  g.addColorStop(0.45, `rgba(232,180,84,${a * 0.8})`);
  g.addColorStop(1, "rgba(232,180,84,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The warm light behind the last tile. */
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  ctx.save();
  ctx.globalAlpha *= a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(255,226,120,0.95)");
  g.addColorStop(0.37, "rgba(255,210,108,0.52)");
  g.addColorStop(1, "rgba(255,200,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** The flare's thin line, which crosses in front of the tile. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.scale(1, 0.05);
  const line = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9);
  line.addColorStop(0, "rgba(255,255,255,0.98)");
  line.addColorStop(0.4, "rgba(255,246,214,0.75)");
  line.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = line;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Time ran out: the lanes darken from the top down and only the banked targets stay lit. */
function drawLoss(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, top: number, foot: number, tall: number, p: number): void {
  const count = tdTargetsOf(s);
  const bottom = size.height + foot;
  // Deepest and bluest under the strip, lighter and warmer towards the foot, as the pictures have it; the dark's soft edge travels down.
  const soft = 180;
  const edge = lerp(top - soft, bottom + soft, easeOut(span(p, 0.03, 0.42)));
  const deep = span(p, 0.5, 0.78);
  const h = bottom - top;
  const dark = ctx.createLinearGradient(0, top, 0, bottom);
  for (let i = 0; i <= 8; i++) {
    const y = top + (h * i) / 8;
    dark.addColorStop(i / 8, `rgba(${lerp(15, 9, i / 8)},${lerp(16, 6, i / 8)},${lerp(37, 24, i / 8)},${lerp(lerp(0.86, 0.905, deep), lerp(0.27, 0.475, deep), i / 8) * clamp01((edge - y) / soft)})`);
  }
  ctx.fillStyle = dark;
  ctx.fillRect(0, top, size.width, h);
  coins(ctx, size, foot, tall, span(p, 0.12, 0.3), count, (i) => (i < s.cleared ? span(p, 0.2 + (i * 0.22) / count, 0.27 + (i * 0.22) / count) : 0), 0, 1 - span(p, s.cleared === count - 1 ? 0.73 : 0.58, 0.8));
}
