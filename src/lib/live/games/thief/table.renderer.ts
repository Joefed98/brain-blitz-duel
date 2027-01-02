/** Word Thief's live table: two steel vaults of cream letters, the loose letters and the line being spelt, in the signed look (polish-word/looks/thief.css), on a canvas. Display only. */
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp01, drawSprite, JZ_FONT, linear, radial, rrect, type Ctx } from "@/lib/arcade/joulzArt.renderer";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ThiefLayout {
  /** Theirs, then this player's own. */
  vaults: readonly [Box, Box];
  /** A word's place in a vault: two across. */
  rows: number;
  tile: Box;
  tray: Box;
  letter: number;
  /** The word being stolen, its letters to tap; the line, its seven places; the two buttons. Only for a player. */
  from: Box | null;
  line: Box | null;
  clear: Box | null;
  enter: Box | null;
}
/** `most`: the highest place a word has in either vault. */
export function thiefLayout({ width: W, height: A }: CanvasSize, play: boolean, most: number): ThiefLayout {
  const pad = 8;
  const w = W - 2 * pad;
  const low = A < 640;
  let y = A - (low ? 6 : 14);
  const take = (h: number, gap: number): Box => {
    y -= h;
    const b = { x: pad, y, w, h };
    y -= gap;
    return b;
  };
  let clear: Box | null = null;
  let enter: Box | null = null;
  let line: Box | null = null;
  let from: Box | null = null;
  const letter = Math.min((w - 8) / 7, low ? 42 : 48);
  if (play) {
    const b = take(44, low ? 6 : 10);
    clear = { ...b, x: W / 2 - 138, w: 130 };
    enter = { ...b, x: W / 2 + 8, w: 130 };
    line = take(low ? 42 : 48, low ? 6 : 8);
  }
  const tray = take(2 * letter + 14, low ? 6 : 8);
  if (play) from = take(letter + 4, low ? 4 : 8);
  const top = 6;
  const h = (y - top - 6) / 2;
  const rows = Math.max(5, Math.ceil((most + 1) / 2));
  return { vaults: [{ x: pad, y: top, w, h }, { x: pad, y: top + h + 6, w, h }], rows, tile: { x: 0, y: 0, w: (w - 36) / 2 / 7, h: Math.min(34, (h - 12) / rows - 4) }, tray, letter, from, line, clear, enter };
}
/** Where a word of a vault starts. */
export function thiefWordAt(L: ThiefLayout, side: 0 | 1, slot: number): { x: number; y: number } {
  const v = L.vaults[side];
  return { x: v.x + 12 + (slot % 2) * (v.w / 2), y: v.y + 7 + Math.floor(slot / 2) * (L.tile.h + 4) };
}
export const thiefLetterAt = (L: ThiefLayout, slot: number): { x: number; y: number } => ({ x: L.tray.x + 4 + (slot % 7) * L.letter, y: L.tray.y + 6 + Math.floor(slot / 7) * (L.letter + 2) });
export const inBox = (b: Box | null, x: number, y: number, by = 0): b is Box => !!b && x >= b.x - by && x < b.x + b.w + by && y >= b.y - by && y < b.y + b.h + by;

export function paintBank(c: Ctx, { width: W, height: A }: CanvasSize): void {
  drawSprite(c, `th-bank:${Math.round(W)}x${Math.round(A)}`, 0, 0, W, A, (g) => {
    g.fillStyle = linear(g, 0, 0, 0, A, [[0, "#273e5d"], [0.34, "#223753"], [0.62, "#1d304b"], [0.84, "#16263f"], [1, "#0f1c32"]]);
    g.fillRect(0, 0, W, A);
    g.fillStyle = radial(g, W * 0.3, 0, 0, W * 0.9, [[0, "rgba(74,106,150,0.5)"], [1, "rgba(74,106,150,0)"]]);
    g.fillRect(0, 0, W, A);
  }, 1);
}
export function drawVault(c: Ctx, b: Box, colour: string): void {
  drawSprite(c, `th-vault:${Math.round(b.w)}x${Math.round(b.h)}:${colour}`, b.x - 2, b.y - 2, b.w + 4, b.h + 4, (g) => {
    g.translate(2, 2);
    g.fillStyle = linear(g, 0, 0, b.w, b.h, [[0, "#9fb0bd"], [0.3, "#66798a"], [0.6, "#8597a5"], [1, "#4a5b6c"]]);
    rrect(g, 0, 0, b.w, b.h, 9);
    g.fill();
    g.fillStyle = "#101c31";
    rrect(g, 3.5, 3.5, b.w - 7, b.h - 7, 6.5);
    g.fill();
    g.fillStyle = colour;
    rrect(g, 3.5, 12, 3, b.h - 24, 1.5);
    g.fill();
  });
}
export function drawTray(c: Ctx, b: Box): void {
  c.fillStyle = "#0d1728";
  rrect(c, b.x, b.y, b.w, b.h, 10);
  c.fill();
  c.strokeStyle = "#30435c";
  c.lineWidth = 1;
  c.stroke();
}
export type TileTone = "cream" | "blue" | "gold" | "you" | "them";
const TONES: Record<TileTone, readonly [light: string, deep: string, ledge: string]> = {
  cream: ["#f8f0e0", "#f0e4c8", "#a98650"],
  blue: ["#98eaff", "#80dfff", "#1d86bb"],
  gold: ["#ffedb0", "#f3c24c", "#a36a12"],
  you: ["#a6f5ff", "#4fe3fb", "#0e7f9c"],
  them: ["#ffd3bd", "#ff9c74", "#a2451f"],
};
/** One letter's tile, its top left at x, y. */
export function drawLetter(c: Ctx, letter: string, x: number, y: number, w: number, h: number, tone: TileTone = "cream", a = 1): void {
  if (a <= 0) return;
  c.save();
  c.globalAlpha *= clamp01(a);
  const ledge = Math.min(4, h * 0.11);
  drawSprite(c, `th-tile:${letter}:${tone}:${Math.round(w * 4)}x${Math.round(h * 4)}`, x, y, w, h, (g) => {
    const [light, deep, under] = TONES[tone];
    g.fillStyle = under;
    rrect(g, 0.6, ledge, w - 1.2, h - ledge, Math.min(6, w * 0.16));
    g.fill();
    g.fillStyle = linear(g, 0, 0, w, h, [[0, light], [1, deep]]);
    rrect(g, 0.6, 0, w - 1.2, h - ledge, Math.min(6, w * 0.16));
    g.fill();
    g.fillStyle = "#101b3e";
    g.font = `800 ${Math.round(Math.min(w * 0.68, h * 0.62))}px ${JZ_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(letter, w / 2, (h - ledge) / 2 + h * 0.03);
  });
  c.restore();
}
export function drawButton(c: Ctx, b: Box, text: string, tone: "blue" | "gold", on: boolean, left = 0): void {
  const [face, under] = tone === "blue" ? ["#8fd0f5", "#3a7fae"] : ["#f3cf7e", "#a8761f"];
  c.save();
  c.globalAlpha *= on ? 1 : 0.42;
  c.fillStyle = under;
  rrect(c, b.x, b.y + 3, b.w, b.h - 3, 10);
  c.fill();
  c.fillStyle = face;
  rrect(c, b.x, b.y, b.w, b.h - 4, 10);
  c.fill();
  c.restore();
  if (left > 0) {
    c.fillStyle = "#e0263c";
    rrect(c, b.x, b.y + b.h - 8, b.w * clamp01(left), 4, 2);
    c.fill();
  }
  c.fillStyle = "#12203c";
  c.font = `800 17px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, b.x + b.w / 2, b.y + b.h / 2 - 1);
}
export function write(c: Ctx, text: string, x: number, y: number, px: number, colour: string, align: CanvasTextAlign = "left", weight = 700): void {
  c.font = `${weight} ${px}px ${JZ_FONT}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = colour;
  c.fillText(text, x, y);
}
