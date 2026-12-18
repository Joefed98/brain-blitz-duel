/**
 * Shared kit for the signature-mechanics gallery: the phone frame (390 × 844), the sheet (today row over new row),
 * the 8 s clip writer and small drawing helpers. A design tool, never imported by the app.
 */
import "./fonts";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas } from "./today";


export type Ctx = CanvasRenderingContext2D;
export type Canvas = ReturnType<typeof createCanvas>;
/** The design phone (390 × 844): the coordinates every game's overlay is written in. */
export const W = 390;
export const H = 844;
export const TOP = 52;
export const ARENA_H = H - TOP;
/** The phone being drawn now (390 × 844 or 375 × 667): set by setStage, read by phone, sheet and finishArena. */
export let PW = W;
export let PH = H;
export let PA = ARENA_H;
export function setStage(w: number, h: number): void {
  PW = w;
  PH = h;
  PA = h - TOP;
}
/**
 * Runs `fn` in design coordinates for a renderer that fits the world to the stage's width (portrait: scale = w / 390,
 * the world's height is h / scale), as Hover, Breaker and Spacewalk do. `fn` gets the design height.
 */
export function design(ctx: Ctx, w: number, h: number, fn: (ctx: Ctx, dh: number) => void): void {
  const k = w / W;
  ctx.save();
  ctx.scale(k, k);
  fn(ctx, h / k);
  ctx.restore();
}

/** The fixed clock the renderers read (retro-render-lib defines performance as a plain object). */
export function setNow(ms: number): void {
  (globalThis.performance as unknown as { now: () => number }).now = () => ms;
}

export function canvas(w: number, h: number, scale = 2): { c: Canvas; ctx: Ctx } {
  const c = createCanvas(Math.round(w * scale), Math.round(h * scale));
  const ctx = c.getContext("2d") as unknown as Ctx;
  ctx.scale(scale, scale);
  return { c, ctx };
}

/** One phone frame: the round header (game name, clock, timer bar) over the arena the painter draws (390 × 792). */
export function phone(name: string, clock: string, share: number, paint: (ctx: Ctx, w: number, h: number) => void, scale = 2): Canvas {
  const W = PW, H = PH, ARENA_H = PA;
  const { c, ctx } = canvas(W, H, scale);
  ctx.fillStyle = "#07070A";
  ctx.fillRect(0, 0, W, H);
  const arena = canvas(W, ARENA_H, scale);
  arena.ctx.fillStyle = "#07070A";
  arena.ctx.fillRect(0, 0, W, ARENA_H);
  paint(arena.ctx, W, ARENA_H);
  ctx.drawImage(arena.c as never, 0, TOP, W, ARENA_H);
  // The round header: today's dark strip, the name left, the clock right, the timer bar under it.
  ctx.fillStyle = "#0B0E1A";
  ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 15px Archivo";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(name, 14, 22);
  ctx.textAlign = "right";
  ctx.font = "800 15px Archivo";
  ctx.fillText(clock, W - 14, 22);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.fillRect(14, 40, W - 28, 4);
  ctx.fillStyle = "#3DDC97";
  ctx.fillRect(14, 40, (W - 28) * Math.max(0, Math.min(1, share)), 4);
  return c;
}

/** The comparison sheet: a title, then the today row over the new row, four frames each, every frame 390 × 844. */
export interface ExtraRow {
  name: string;
  note: string;
  cols: string[];
  frames: Canvas[];
}
export function sheet(title: string, sub: string, cols: string[], today: Canvas[], next: Canvas[], file: string, scale = 1, extra: ExtraRow[] = []): void {
  const W = PW, H = PH;
  const gap = 24, left = 150, head = 92, lab = 34;
  const SW = left + cols.length * (W + gap) + gap;
  const SH = head + (2 + extra.length) * (lab + H + gap) + 10;
  const { c, ctx } = canvas(SW, SH, scale);
  ctx.fillStyle = "#05060B";
  ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 30px Archivo";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(title, gap, 46);
  ctx.fillStyle = "#AEB3C7";
  ctx.font = "600 16px Archivo";
  ctx.fillText(sub, gap, 74);
  [today, next].forEach((row, r) => {
    const y = head + r * (lab + H + gap);
    ctx.fillStyle = r ? "#E2C07A" : "#AEB3C7";
    ctx.font = "900 22px Archivo";
    ctx.fillText(r ? "NEW" : "TODAY", gap, y + lab + 30);
    ctx.font = "600 13px Archivo";
    ctx.fillStyle = "#7D8297";
    ctx.fillText(r ? "mockup" : "main, live renderer", gap, y + lab + 52);
    row.forEach((f, i) => {
      const x = left + i * (W + gap);
      ctx.fillStyle = "#D4D6DF";
      ctx.font = "800 15px Archivo";
      ctx.fillText(cols[i]!, x, y + 22);
      ctx.drawImage(f as never, x, y + lab, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y + lab - 0.5, W + 1, H + 1);
    });
  });
  extra.forEach((row, e) => {
    const y = head + (2 + e) * (lab + H + gap);
    ctx.fillStyle = "#E2C07A";
    ctx.font = "900 22px Archivo";
    ctx.fillText(row.name, gap, y + lab + 30);
    ctx.font = "600 13px Archivo";
    ctx.fillStyle = "#7D8297";
    row.note.split("\n").forEach((line, i) => ctx.fillText(line, gap, y + lab + 52 + i * 17));
    row.frames.forEach((f, i) => {
      const x = left + i * (W + gap);
      ctx.fillStyle = "#D4D6DF";
      ctx.font = "800 15px Archivo";
      ctx.fillText(row.cols[i]!, x, y + 22);
      ctx.drawImage(f as never, x, y + lab, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y + lab - 0.5, W + 1, H + 1);
    });
  });
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, c.toBuffer("image/webp", 84));
}

/** Writes a clip's frames as PNGs into dir (assemble.py turns them into an animated WebP). */
export function writeFrames(dir: string, frames: Canvas[]): void {
  mkdirSync(dir, { recursive: true });
  frames.forEach((f, i) => writeFileSync(join(dir, `f${String(i).padStart(3, "0")}.png`), f.toBuffer("image/png")));
}

export function save(file: string, c: Canvas): void {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, c.toBuffer(file.endsWith(".png") ? "image/png" : "image/webp", 86));
}

/* ------------------------------ helpers ------------------------------ */

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => {
  k = clamp(k, 0, 1);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};

/** A label in the Joulz pop style (white or gold, heavy, a dark stroke). */
export function label(ctx: Ctx, text: string, x: number, y: number, o: { size?: number; color?: string; align?: CanvasTextAlign; alpha?: number; font?: string } = {}): void {
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.font = o.font ?? `900 ${Math.max(10, o.size ?? 16)}px Archivo`;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(6,8,15,.88)";
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.color ?? "#FFFFFF";
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A dark rounded chip with a label and value (the Action HUD pill's look). */
export function pill(ctx: Ctx, x: number, y: number, name: string, value: string, o: { right?: boolean; color?: string; ring?: string } = {}): void {
  ctx.save();
  ctx.font = "800 11px Archivo";
  const a = ctx.measureText(name).width;
  ctx.font = "900 17px Archivo";
  const w = a + ctx.measureText(value).width + 30;
  const h = 34;
  if (o.right) x -= w;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = "rgba(7,8,16,.87)";
  ctx.fill();
  ctx.strokeStyle = o.ring ?? "rgba(255,255,255,.22)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = o.color ?? "#FFFFFF";
  ctx.fillText(value, x + a + 18, y + h / 2);
  ctx.font = "800 11px Archivo";
  ctx.fillStyle = "#D4D6DF";
  ctx.fillText(name, x + 11, y + h / 2);
  ctx.restore();
}

export function arrow(ctx: Ctx, x: number, y: number, dir: number, size: number, color: string): void {
  // dir: angle in radians the arrow points to (0 = right).
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir);
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.6, -size * 0.75);
  ctx.lineTo(-size * 0.25, 0);
  ctx.lineTo(-size * 0.6, size * 0.75);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function glow(ctx: Ctx, color: string, blur: number): void {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}
export function noGlow(ctx: Ctx): void {
  ctx.shadowBlur = 0;
}

/**
 * A renderer's end frame `ms` after the run ended: the finish animations key their start on the first draw of a state
 * on a context, so the arena is drawn once at the start, then again on the same context `ms` later.
 */
export function finishArena(draw: (ctx: Ctx, w: number, h: number) => void, ms: number): (ctx: Ctx, w: number, h: number) => void {
  const W = PW, ARENA_H = PA;
  const a = canvas(W, ARENA_H, 2);
  setNow(10_000);
  draw(a.ctx, W, ARENA_H);
  setNow(10_000 + ms);
  a.ctx.fillStyle = "#07070A";
  a.ctx.fillRect(0, 0, W, ARENA_H);
  draw(a.ctx, W, ARENA_H);
  setNow(10_000);
  return (ctx) => ctx.drawImage(a.c as never, 0, 0, W, ARENA_H);
}

/**
 * Multiplayer (Joe, 18 Dec): a rival's mini-view, as race, ghost, live and Versus show it. A small card in a neutral
 * steel tone (gold stays "you"), a header naming the rival and the mode, and the game's own at-a-glance read of the
 * rival's progress in the new mechanic, painted by `paint` into the card's body (x, y, w, h).
 */
export const RIVAL = "#B9C2DA";
export function rivalCard(ctx: Ctx, x: number, y: number, w: number, h: number, title: string, paint: (ctx: Ctx, x: number, y: number, w: number, h: number) => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = "rgba(6,8,18,.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(185,194,218,.55)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = "800 11px Archivo";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = RIVAL;
  ctx.fillText(title, x + 8, y + 12);
  ctx.restore();
  ctx.save();
  paint(ctx, x + 8, y + 20, w - 16, h - 26);
  ctx.restore();
}
/** Small text inside a rival card (Archivo, never cut: callers size the card to fit). */
export function cardText(ctx: Ctx, text: string, x: number, y: number, o: { size?: number; color?: string; align?: CanvasTextAlign; weight?: number } = {}): void {
  ctx.save();
  ctx.font = `${o.weight ?? 800} ${o.size ?? 11}px Archivo`;
  ctx.textBaseline = "middle";
  ctx.textAlign = o.align ?? "left";
  ctx.fillStyle = o.color ?? "#EEF2FF";
  ctx.fillText(text, x, y);
  ctx.restore();
}
