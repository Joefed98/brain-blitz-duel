/** Trio's live table: the signed cream tiles with their enamel marks on green felt (TrioTable.tsx), on a canvas. Used by the match for two and by the whole room's. Display only. */
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp01, drawSprite, radial, rrect, type Ctx } from "@/lib/arcade/joulzArt.renderer";
import { trioValues } from "@/lib/duel/trio";

const SHAPES = ["M9.2 1h13.300l-5.5 7.800h5.800L6.2 23l3.6-9.600H2.600z", "M12 2 23 21.500H1z", "M3 1.500h18v10.800c0 5-4.7 8.3-9 10.2-4.3-1.9-9-5.2-9-10.200z"] as const;
const COLOURS = [["#bf2339", "#cf5a62"], ["#6537a5", "#9168b4"], ["#0a7768", "#5aa292"]] as const;
const paths: (Path2D | undefined)[] = [];

export interface TrioLayout {
  across: number;
  x: number;
  y: number;
  w: number;
  h: number;
  gx: number;
  gy: number;
}
/** Twelve places: three across, or six on a wide screen. */
export function trioLayout({ width: W, height: A }: CanvasSize, foot = 0): TrioLayout {
  const across = W > A * 1.1 ? 6 : 3;
  const down = 12 / across;
  const [gx, gy, pad] = [11, 9, 9];
  let w = (W - 2 * pad - (across - 1) * gx) / across;
  let h = (A - foot - 2 * pad - (down - 1) * gy) / down;
  w = Math.min(w, h * 1.25);
  h = Math.min(h, w * 1.45);
  return { across, w, h, gx, gy, x: (W - across * w - (across - 1) * gx) / 2, y: (A - foot - down * h - (down - 1) * gy) / 2 };
}
export const trioBox = (L: TrioLayout, i: number): { x: number; y: number } => ({ x: L.x + (i % L.across) * (L.w + L.gx), y: L.y + Math.floor(i / L.across) * (L.h + L.gy) });
/** The place under a finger, or -1. The gaps belong to the nearest tile. */
export function trioPlaceAt(size: CanvasSize, x: number, y: number, foot = 0): number {
  const L = trioLayout(size, foot);
  const c = Math.floor((x - L.x + L.gx / 2) / (L.w + L.gx));
  const r = Math.floor((y - L.y + L.gy / 2) / (L.h + L.gy));
  return c < 0 || r < 0 || c >= L.across || r >= 12 / L.across ? -1 : r * L.across + c;
}

export function paintFelt(c: Ctx, { width: W, height: A }: CanvasSize): void {
  drawSprite(c, `tr-felt:${Math.round(W)}x${Math.round(A)}`, 0, 0, W, A, (g) => {
    g.fillStyle = "#08463a";
    g.fillRect(0, 0, W, A);
    g.fillStyle = radial(g, W * 0.32, A * 0.27, 0, Math.max(W, A) * 0.75, [[0, "rgba(44,140,104,0.34)"], [0.6, "rgba(8,70,58,0)"], [1, "rgba(2,24,20,0.5)"]]);
    g.fillRect(0, 0, W, A);
  }, 1);
}
function mark(c: Ctx, shape: number, colour: number, fill: number, px: number, line: number): void {
  const path = (paths[shape] ??= new Path2D(SHAPES[shape]!));
  const [deep, pale] = COLOURS[colour]!;
  c.save();
  c.scale(px / 24, px / 24);
  c.translate(-12, -12);
  if (fill === 0) {
    const g = c.createLinearGradient(6, 7, 23, 23);
    g.addColorStop(0.25, deep);
    g.addColorStop(1, pale);
    c.fillStyle = g;
    c.fill(path);
  } else if (fill === 2) {
    c.save();
    c.clip(path);
    c.fillStyle = deep;
    for (const y of [6.2, 10.2, 14.2, 18.2]) c.fillRect(0, y - 0.85, 24, 1.7);
    c.restore();
  }
  c.strokeStyle = deep;
  c.lineWidth = line;
  c.lineJoin = "round";
  c.stroke(path);
  c.restore();
}
/** A tile's marks, centred on 0, 0. */
export function paintMarks(c: Ctx, tile: number, w: number, h: number, easy: boolean): void {
  const [shape, colour, number, fill] = trioValues(tile);
  const n = easy ? 1 : number + 1;
  const px = n === 1 ? Math.min(57, h * 0.45, w * 0.56) : Math.min(38, h * 0.25, w * 0.4);
  for (let i = 0; i < n; i++) {
    c.save();
    c.translate(0, (i - (n - 1) / 2) * px * 1.06);
    mark(c, shape, colour, fill, px, n === 1 ? 1.45 : 1.7);
    c.restore();
  }
}
export interface TileLook {
  ring?: string | null;
  /** How far down on the table, 0 (above it) to 1. */
  in?: number;
  a?: number;
  lift?: number;
  tint?: string | null;
}
export function drawTile(c: Ctx, tile: number, x: number, y: number, w: number, h: number, easy: boolean, { ring = null, in: on = 1, a = 1, lift = 0, tint = null }: TileLook = {}): void {
  if (a <= 0 || on <= 0) return;
  const key = `tr-tile:${tile}:${Math.round(w * 2)}x${Math.round(h * 2)}:${easy ? 1 : 0}`;
  c.save();
  c.globalAlpha *= clamp01(on * 1.6) * a;
  c.translate(x + w / 2, y + h / 2 - lift - (1 - on) * 14);
  const pad = 10;
  drawSprite(c, key, -w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad, (g) => {
    g.translate(pad, pad);
    g.shadowColor = "rgba(2,28,22,0.75)";
    g.shadowBlur = 7;
    g.shadowOffsetY = 5;
    g.fillStyle = "#98826a";
    rrect(g, 0, 2, w, h, 10);
    g.fill();
    g.shadowColor = "transparent";
    g.fillStyle = "#b9a68a";
    rrect(g, 0, 1, w, h, 10);
    g.fill();
    g.fillStyle = radial(g, w * 0.25, h * 0.24, 0, Math.max(w, h) * 1.05, [[0, "#fffef6"], [0.3, "#fff8ea"], [0.52, "#fff3df"], [0.88, "#f0e5cb"], [1, "#ece0c4"]]);
    rrect(g, 0, 0, w, h, 10);
    g.fill();
    g.translate(w / 2, h / 2);
    paintMarks(g, tile, w, h, easy);
  });
  if (tint) {
    c.fillStyle = tint;
    rrect(c, -w / 2, -h / 2, w, h, 10);
    c.fill();
  }
  if (ring) {
    c.strokeStyle = ring;
    c.lineWidth = 4;
    rrect(c, -w / 2 - 1, -h / 2 - 1, w + 2, h + 2, 11);
    c.stroke();
  }
  c.restore();
}
/** An empty place: a shallow in the felt. */
export function drawHollow(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.fillStyle = "rgba(2,28,22,0.34)";
  rrect(c, x, y, w, h, 10);
  c.fill();
}
