/**
 * Circuit Duel's performance box (the December 2026 looks build; docs/design/signed-dec-2026/circuit/box/): chips on the
 * board. The big one carries the score on seven segments, three small ones run down its right side, one for each part,
 * joined by their traces, and the module under it holds the result line and the gold key. The same chips for a win and a
 * loss. Its words are the component's (src/components/joulz/CircuitBox.tsx), which reads its sizes from here.
 */
import { paintDigits, paintScrew, type JoulzBoxFrame } from "./joulzBox.renderer";
import { cutRect, easeOut, glow, linear, polygon, radial, rgba, rrect, span, type Ctx, type Rgb } from "./joulzArt.renderer";

export const CIRCUIT_BOX = {
  w: 332,
  h: 298,
  /** The big chip, and the glass its digits stand on. */
  main: { x: 0, y: 32, w: 190, h: 146 },
  score: { x: 95, y: 105 },
  chips: [
    { x: 224, y: 3, w: 104, h: 82 },
    { x: 207, y: 102, w: 104, h: 82 },
    { x: 178, y: 206, w: 118, h: 82 },
  ],
  line: { x: 94, y: 202, w: 176, h: 32 },
  button: { x: 27, y: 226, w: 108, h: 41 },
  figure: "#FFF1CC",
} as const;

/** circuitRev 3 has four parts: four chips down the right side, a little shorter, stepping in under the big one. */
const FOUR = [
  { x: 226, y: 4, w: 104, h: 66 },
  { x: 216, y: 79, w: 104, h: 66 },
  { x: 206, y: 154, w: 104, h: 66 },
  { x: 196, y: 229, w: 104, h: 66 },
] as const;
export const circuitChips = (parts: number): readonly { x: number; y: number; w: number; h: number }[] => (parts > 3 ? FOUR : CIRCUIT_BOX.chips);

const PIN = [[0, "#B9803C"], [0.34, "#FFEDBE"], [0.62, "#F0C678"], [1, "#8A5522"]] as const;

/** Gold legs along an edge. */
function pins(c: Ctx, x: number, y: number, w: number, h: number, n: number): void {
  const pitch = w / n;
  c.fillStyle = linear(c, 0, y, 0, y + h, PIN);
  for (let i = 0; i < n; i++) c.fillRect(x + i * pitch + pitch * 0.2, y, pitch * 0.62, h);
}
function pinsDown(c: Ctx, x: number, y: number, w: number, h: number, n: number): void {
  const pitch = h / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = linear(c, 0, y + i * pitch, 0, y + (i + 0.6) * pitch, PIN);
    c.fillRect(x, y + i * pitch + pitch * 0.2, w, pitch * 0.55);
  }
}

/** Which of the seven bars each digit lights: top, upper right, lower right, foot, lower left, upper left, middle. */
const BARS: Readonly<Record<string, string>> = { "0": "1111110", "1": "0110000", "2": "1101101", "3": "1111001", "4": "0110011", "5": "1011011", "6": "1011111", "7": "1110000", "8": "1111111", "9": "1111011" };

function sevenBar(c: Ctx, x: number, y: number, w: number, h: number, t: number, digit: string | null): void {
  const on = digit === null ? "0000000" : BARS[digit] ?? "0000000";
  const g = 1.6;
  const across = (cy: number): [number, number][] => [[x + t * 0.55 + g, cy], [x + t * 1.05 + g, cy - t / 2], [x + w - t * 1.05 - g, cy - t / 2], [x + w - t * 0.55 - g, cy], [x + w - t * 1.05 - g, cy + t / 2], [x + t * 1.05 + g, cy + t / 2]];
  const down = (cx: number, y0: number, y1: number): [number, number][] => [[cx, y0 + g], [cx + t / 2, y0 + t * 0.5 + g], [cx + t / 2, y1 - t * 0.5 - g], [cx, y1 - g], [cx - t / 2, y1 - t * 0.5 - g], [cx - t / 2, y0 + t * 0.5 + g]];
  const m = y + h / 2;
  const top = y + t / 2;
  const foot = y + h - t / 2;
  const l = x + t / 2;
  const r = x + w - t / 2;
  const shapes = [across(top), down(r, top, m), down(r, m, foot), across(foot), down(l, m, foot), down(l, top, m), across(m)];
  shapes.forEach((pts, i) => {
    polygon(c, pts);
    c.fillStyle = on[i] === "1" ? "#FFF1CC" : "rgba(70,96,110,0.2)";
    c.fill();
  });
}

const CHIP_FACE = [[0, "#2A7488"], [0.3, "#1A5264"], [0.7, "#123F4F"], [1, "#1C5566"]] as const;

function smallChip(c: Ctx, b: { x: number; y: number; w: number; h: number }, bar: Rgb, lit: number): void {
  pins(c, b.x + 12, b.y - 3.4, b.w - 24, 7, 11);
  pins(c, b.x + 12, b.y + b.h - 3.6, b.w - 24, 7, 11);
  cutRect(c, b.x, b.y, b.w, b.h, 13);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, CHIP_FACE);
  c.fill();
  c.strokeStyle = "#7DBBCB";
  c.lineWidth = 1.1;
  c.stroke();
  pinsDown(c, b.x + 0.6, b.y + b.h / 2 - 15, 7, 32, 3);
  pinsDown(c, b.x + b.w - 7.6, b.y + b.h / 2 - 15, 7, 32, 3);
  cutRect(c, b.x + 8.5, b.y + 8.5, b.w - 17, b.h - 17, 10);
  c.fillStyle = "#05070D";
  c.fill();
  c.strokeStyle = "#5E8794";
  c.lineWidth = 0.9;
  c.stroke();
  c.save();
  c.clip();
  c.fillStyle = radial(c, b.x + b.w / 2, b.y + 8, 1, 34, [[0, rgba(bar, 0.42 * lit)], [1, rgba(bar, 0)]]);
  c.fillRect(b.x, b.y, b.w, b.h);
  c.restore();
  c.fillStyle = rgba(bar, 0.25 + 0.75 * lit);
  c.fillRect(b.x + b.w / 2 - 26, b.y + 8, 52, 1.8);
  // Dark until its part arrives.
  if (lit < 1) {
    cutRect(c, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 14);
    c.fillStyle = `rgba(4,6,10,${(0.72 * (1 - lit)).toFixed(3)})`;
    c.fill();
  }
}

/** Each part's figure as the chips draw it. */
export type CircuitBoxFigures = readonly (string | null)[];

export function paintCircuitBox(c: Ctx, f: JoulzBoxFrame, figures: CircuitBoxFigures): void {
  const chips = circuitChips(figures.length);
  const last = chips.length - 1;
  const M = CIRCUIT_BOX.main;
  c.save();
  c.globalAlpha = easeOut(f.t / 240);
  const lit = (i: number) => easeOut(span(f.t, 260 + i * 170, 560 + i * 170));

  // The traces: gold from the big chip, cyan from chip to chip.
  c.fillStyle = "rgba(3,6,10,0.72)";
  c.fillRect(M.x + M.w - 2, 52, 56, 38);
  c.fillRect(M.x + M.w - 2, 142, 90, 40);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? "#C4924C" : "#F2CC86";
    const y = 56 + i * 4.6;
    c.fillRect(M.x + M.w - 1, y, 34 + Math.max(0, i - 5) * 8, 1.7);
    c.fillRect(M.x + M.w - 1, y + 92, i > 5 ? 92 : 18, 1.7);
  }
  for (const [x, y, k] of chips.slice(0, last).map((b, i) => [b.x + (i ? 34 : 42), b.y + b.h, lit(i + 1)] as const)) {
    c.strokeStyle = `rgba(41,220,240,${(0.2 + 0.8 * k).toFixed(3)})`;
    c.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.moveTo(x + j * 7.4, y);
      c.lineTo(x + j * 7.4, y + 4);
      c.lineTo(x + j * 7.4 - (last > 2 ? 5 : 13), y + (last > 2 ? 7 : 16));
      c.lineTo(x + j * 7.4 - (last > 2 ? 5 : 13), y + (last > 2 ? 11 : 21));
      c.stroke();
    }
  }

  // The module with the key.
  pins(c, 18, 278, 124, 15, 15);
  c.beginPath();
  c.moveTo(1, 186);
  c.lineTo(176, 186);
  c.lineTo(176, 270);
  c.lineTo(164, 282);
  c.lineTo(15, 282);
  c.lineTo(1, 268);
  c.closePath();
  c.fillStyle = linear(c, 0, 186, 0, 282, [[0, "#0C2C3A"], [0.5, "#123E50"], [1, "#0B2D3B"]]);
  c.fill();
  c.strokeStyle = "#2F5F74";
  c.lineWidth = 1.2;
  c.stroke();
  paintScrew(c, 13, 247, 5, 2.4);
  paintScrew(c, 149, 247, 5, 2.4);
  const K = CIRCUIT_BOX.button;
  rrect(c, K.x - 3.4, K.y - 3.4, K.w + 6.8, K.h + 6.8, 6);
  c.fillStyle = "#071722";
  c.fill();
  c.strokeStyle = "#3A6B80";
  c.lineWidth = 1;
  c.stroke();
  rrect(c, K.x, K.y, K.w, K.h, 4);
  c.fillStyle = linear(c, 0, K.y, 0, K.y + K.h, [[0, "#FFE9B4"], [0.12, "#F6D998"], [0.6, "#E3B667"], [1, "#B07C36"]]);
  c.fill();
  const key = easeOut(f.lit);
  if (key < 1) {
    c.fillStyle = `rgba(10,8,6,${(0.45 * (1 - key)).toFixed(3)})`;
    c.fill();
  } else if (f.win) glow(c, K.x + K.w / 2, K.y + K.h / 2, 90, [255, 206, 120], 0.1);

  // The three part chips.
  const CYAN: Rgb = [41, 220, 240];
  const zero = f.done && figures[last] === "0";
  chips.forEach((b, i) => smallChip(c, b, i === last && zero ? [255, 52, 88] : i > 0 && i < last ? [240, 200, 124] : CYAN, lit(i)));
  chips.forEach((b, i) => {
    const text = figures[i];
    if (!text) return;
    const red = i === last && zero;
    c.save();
    c.globalAlpha *= lit(i);
    paintDigits(c, text, b.x + b.w / 2, b.y + b.h * 0.4, last > 2 ? 19 : 23, red ? [255, 60, 92] : [70, 130, 150], red ? "#FF5473" : "#E6FAFF", 0.86);
    c.restore();
  });

  // The big chip.
  pins(c, M.x + 22, M.y - 7, M.w - 44, 12, 25);
  pins(c, M.x + 22, M.y + M.h - 5, M.w - 44, 12, 25);
  cutRect(c, M.x, M.y, M.w, M.h, 22);
  c.fillStyle = linear(c, M.x, M.y, M.x + M.w * 0.4, M.y + M.h, [[0, "#317389"], [0.26, "#174A5C"], [0.7, "#0F3546"], [1, "#1A5060"]]);
  c.fill();
  c.strokeStyle = "#6CA3B8";
  c.lineWidth = 1.3;
  c.stroke();
  cutRect(c, M.x + 9, M.y + 9, M.w - 18, M.h - 18, 17);
  c.fillStyle = "#7596A8";
  c.fill();
  cutRect(c, M.x + 11, M.y + 11, M.w - 22, M.h - 22, 16);
  c.fillStyle = linear(c, 0, M.y, 0, M.y + M.h, [[0, "#070C15"], [0.6, "#0A1420"], [1, "#0D1D2B"]]);
  c.fill();
  cutRect(c, M.x + 16, M.y + 19, M.w - 32, M.h - 38, 13);
  c.strokeStyle = "#21485A";
  c.lineWidth = 1.2;
  c.stroke();
  for (const [x, y] of [[9.2, 16.8], [M.w - 9.2, 16.8], [9.2, M.h - 16.8], [M.w - 9.2, M.h - 16.8]] as const) paintScrew(c, M.x + x, M.y + y, 3.6, 0.8);
  const text = f.score === null ? "" : String(f.score);
  if (text) glow(c, CIRCUIT_BOX.score.x + 20, CIRCUIT_BOX.score.y, 92, [255, 222, 150], 0.05);
  const w = 43;
  const pitch = 49;
  for (let i = 0; i < 3; i++) {
    const ch = text[text.length - 3 + i] ?? null;
    sevenBar(c, CIRCUIT_BOX.score.x - (pitch * 2 + w) / 2 + i * pitch, CIRCUIT_BOX.score.y - 37.5, w, 75, 7.6, ch);
  }

  // The result line's window, over the join.
  const P = CIRCUIT_BOX.line;
  cutRect(c, P.x - P.w / 2 - 5, P.y - P.h / 2, P.w + 10, P.h, 6);
  c.fillStyle = "#070D15";
  c.fill();
  c.strokeStyle = "#2B5265";
  c.lineWidth = 1.2;
  c.stroke();
  c.restore();
}
