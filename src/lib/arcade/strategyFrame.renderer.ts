import { hudInWorld, noteHud } from "./hudPlacement";
import type { CanvasSize } from "./engine";
import { reducedMotion } from "./art.renderer";

export const progress = (value: number) => Math.max(0, Math.min(1, value));

/** Measure the label and value separately so the whole row fits, including a three-digit score. */
export function strategyStats(
  c: CanvasRenderingContext2D,
  width: number,
  stats: readonly [string, string][],
  top = 7,
) {
  if (!hudInWorld()) {
    for (const [label, value] of stats) noteHud({ label, value });
    return;
  }
  c.save();
  const fonts = ["600 12px Archivo, sans-serif", "800 15px Archivo, sans-serif"];
  const widths = stats.map((pair) =>
    pair.map((s, i) => {
      c.font = fonts[i]!;
      return c.measureText(s).width;
    }),
  );
  const total = widths.flat().reduce((sum, w) => sum + w, 0);
  const space = width - 16 - 5 * (stats.length - 1);
  const scale = Math.min(1, (space - 16 * stats.length) / total);
  const extra = (space - total * scale) / stats.length;
  let x = 8;
  c.textBaseline = "middle";
  c.textAlign = "left";
  stats.forEach((pair, i) => {
    const [a, b] = widths[i] as [number, number];
    const w = (a + b) * scale + extra;
    c.fillStyle = "rgba(16,21,35,.91)";
    c.strokeStyle = "rgba(255,255,255,.14)";
    c.beginPath();
    c.roundRect(x, top, w, 34, 17);
    c.fill();
    c.stroke();
    c.font = fonts[0]!;
    c.fillStyle = "#BBC4D6";
    c.fillText(pair[0], x + extra / 2 - 2, top + 18, a * scale);
    c.font = fonts[1]!;
    c.fillStyle = "#F3F1EC";
    c.fillText(pair[1], x + extra / 2 + a * scale + 2, top + 18, b * scale);
    x += w + 5;
  });
  c.restore();
}

/** The grade and its breakdown belong to the server reveal. Only actual counters on the stopped board. */
export function banked(
  c: CanvasRenderingContext2D,
  size: CanvasSize,
  ms: number,
  won: boolean,
  why: string,
  facts: string,
) {
  const alpha = reducedMotion() ? 1 : progress((ms - 980) / 230);
  if (!alpha) return;
  const w = Math.min(size.width - 24, 368),
    y = size.height - 104;
  c.save();
  c.translate((size.width - w) / 2, y);
  c.globalAlpha = alpha;
  c.fillStyle = "rgba(10,15,28,.96)";
  c.beginPath();
  c.moveTo(14, 0);
  c.lineTo(w, 0);
  c.lineTo(w, 88);
  c.lineTo(0, 88);
  c.lineTo(0, 14);
  c.closePath();
  c.fill();
  c.fillStyle = won ? "#F2C75C" : "#B9C1CF";
  c.fillRect(14, 0, w - 14, 3);
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = "800 12px Archivo, sans-serif";
  c.fillText("RUN BANKED", 16, 21);
  c.fillStyle = "#F3F1EC";
  c.font = "800 17px Archivo, sans-serif";
  c.fillText(why, 16, 45, w - 32);
  c.fillStyle = "#B9C1CF";
  c.font = "600 13px Archivo, sans-serif";
  c.fillText(facts, 16, 68, w - 32);
  c.restore();
}
