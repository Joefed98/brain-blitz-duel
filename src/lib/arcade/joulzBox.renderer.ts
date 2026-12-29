/**
 * What the five Joulz performance boxes share (the December 2026 looks build): lit digits, screws and the time each part of
 * a box comes alight. Each box is its own object (storm2Box.renderer.ts and the other four); this only holds the pieces
 * they all use. Display only: the figures are the server's, read by the box component.
 */
import { clamp01, cutRect, glow, linear, rgba, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";

/** One frame of a box: the time since it arrived, how far its score has counted, and whether everything has landed. */
export interface JoulzBoxFrame {
  /** ms since the box arrived (very large under reduced motion). */
  t: number;
  /** The figure the score shows now, or null while it has not arrived. */
  score: number | null;
  /** How far the count has run, 0 to 1. */
  k: number;
  /** The count has landed: the line and the button light. */
  done: boolean;
  /** 0 to 1 over the moments after it landed. */
  lit: number;
  win: boolean;
  /** Each part's share of its own maximum as shown now, 0 to 1 (0 while it has not arrived). */
  parts: readonly number[];
}

/** The digits' strokes in a 20 × 36 box. */
const DIGITS: Readonly<Record<string, string>> = {
  "0": "M10 1.5C4.6 1.5 2 5.2 2 10.5V25.5C2 30.8 4.6 34.5 10 34.5C15.4 34.5 18 30.8 18 25.5V10.5C18 5.2 15.4 1.5 10 1.5Z",
  "1": "M2.5 9L10.5 2V34M2 34.3H18.5",
  "2": "M2.4 9.8C2.8 4.6 5.8 1.5 10.3 1.5C15 1.5 17.8 4.5 17.8 9C17.8 13 15.6 15.8 12 20L2.4 31.8V34.3H18.2",
  "3": "M2.8 2H16.8L9 14.6C14.8 14 18 18 18 23.6C18 30.2 14.6 34.5 9.4 34.5C5 34.5 2.2 31.6 1.8 27.4",
  "4": "M12.4 1.6L2 26.4H18.4M14 17V34.6",
  "5": "M16.8 2H4.2L3 16C4.6 14 7 13 9.8 13C15 13 18 17.2 18 23.6C18 30.4 14.8 34.5 9.4 34.5C5.2 34.5 2.4 31.8 2 27.8",
  "6": "M12.6 1.6L4 16.6C2.6 19 2 21.4 2 24C2 30.6 5 34.5 10 34.5C15 34.5 18 30.6 18 24.4C18 18.4 15 14.6 10.4 14.6C7 14.6 4.4 16.6 3 19.4",
  "7": "M2 2H18L8 34.6",
  "8": "M10 1.5C5.8 1.5 3.2 4.6 3.2 9C3.2 13.2 5.8 16.4 10 16.4C14.2 16.4 16.8 13.2 16.8 9C16.8 4.6 14.2 1.5 10 1.5ZM10 16.4C5 16.4 2 20 2 25.2C2 30.8 5 34.5 10 34.5C15 34.5 18 30.8 18 25.2C18 20 15 16.4 10 16.4Z",
  "9": "M7.4 34.4L16 19.4C17.4 17 18 14.6 18 12C18 5.4 15 1.5 10 1.5C5 1.5 2 5.4 2 11.6C2 17.6 5 21.4 9.6 21.4C13 21.4 15.6 19.4 17 16.6",
};

/** Lit digits centred on (x, y), `h` px tall, as a glowing readout. */
export function paintDigits(c: Ctx, text: string, x: number, y: number, h: number, rgb: Rgb, core: string, weight = 1, halo = 1): void {
  if (typeof Path2D === "undefined") return;
  const k = h / 36;
  const pitch = 26 * k;
  const x0 = x - (text.length * pitch) / 2 + (pitch - 20 * k) / 2;
  glow(c, x, y, (text.length * pitch) / 2 + h * 0.7, rgb, 0.4 * halo);
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "round";
  [...text].forEach((ch, i) => {
    const d = DIGITS[ch];
    if (!d) return;
    const path = new Path2D(d);
    c.save();
    c.translate(x0 + i * pitch, y - h / 2);
    c.scale(k, k);
    c.strokeStyle = rgba(rgb, 0.2 * halo);
    c.lineWidth = 9 * weight;
    c.stroke(path);
    c.strokeStyle = rgba(rgb, 0.4 * halo);
    c.lineWidth = 5.6 * weight;
    c.stroke(path);
    c.strokeStyle = core;
    c.lineWidth = 3.4 * weight;
    c.stroke(path);
    if (ch === "0") {
      c.fillStyle = core;
      c.beginPath();
      c.arc(10, 18, 2.2, 0, TAU);
      c.fill();
    }
    c.restore();
  });
  c.restore();
}
/** Dark scan lines over a readout, drawn after its digits. */
export function paintScan(c: Ctx, x: number, y: number, w: number, h: number, a: number): void {
  c.fillStyle = `rgba(2,16,30,${a})`;
  for (let yy = y; yy < y + h; yy += 2.6) c.fillRect(x, yy, w, 0.9);
}

/** A slotted screw. */
export function paintScrew(c: Ctx, x: number, y: number, r: number, turn = 0.8): void {
  c.fillStyle = linear(c, x - r, y - r, x + r, y + r, [[0, "#8FA3B4"], [0.5, "#4B5D6E"], [1, "#25313E"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(6,10,16,0.85)";
  c.lineWidth = Math.max(0.8, r * 0.24);
  c.beginPath();
  c.moveTo(x - Math.cos(turn) * r * 0.75, y - Math.sin(turn) * r * 0.75);
  c.lineTo(x + Math.cos(turn) * r * 0.75, y + Math.sin(turn) * r * 0.75);
  c.stroke();
}

/** The gold cut-cornered button's plate, dark until `lit`. Its word is the real button's, laid over it. */
export function paintGoldButton(c: Ctx, x: number, y: number, w: number, h: number, cut: number, lit: number): void {
  const k = clamp01(lit);
  c.save();
  cutRect(c, x, y, w, h, cut);
  c.fillStyle = linear(c, 0, y, 0, y + h, [[0, "#FFF0C6"], [0.6, "#F2D296"], [0.93, "#C08A44"], [1, "#6E4114"]]);
  c.fill();
  // A dark groove runs round just inside its bright edge.
  cutRect(c, x + 1.4, y + 1.4, w - 2.8, h - 2.8, cut - 0.6);
  c.fillStyle = "#8A5620";
  c.fill();
  cutRect(c, x + 2.7, y + 2.7, w - 5.4, h - 5.4, cut - 1.2);
  c.fillStyle = linear(c, 0, y, 0, y + h, [[0, "#FFE7AE"], [0.08, "#F0CC86"], [0.5, "#E8C37A"], [0.92, "#DDB468"], [1, "#B98A42"]]);
  c.fill();
  c.strokeStyle = "rgba(110,62,16,0.8)";
  c.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const xx = x + w / 2 + side * (w / 2 - 12 - j * 3.4);
      c.beginPath();
      c.moveTo(xx, y + h / 2 - 6);
      c.lineTo(xx, y + h / 2 + 6);
      c.stroke();
    }
  }
  if (k < 1) {
    cutRect(c, x, y, w, h, cut);
    c.fillStyle = `rgba(8,6,4,${(0.76 * (1 - k)).toFixed(3)})`;
    c.fill();
  }
  c.restore();
}
