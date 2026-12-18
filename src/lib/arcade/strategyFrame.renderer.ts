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
  const w = Math.min(size.width - 32, 380),
    y = size.height - 116 + 24 * (1 - alpha);
  c.save();
  c.translate((size.width - w) / 2, y);
  c.globalAlpha = alpha;
  c.fillStyle = "#111A2D";
  c.beginPath();
  c.moveTo(14, 0);
  c.lineTo(w, 0);
  c.lineTo(w, 94);
  c.lineTo(w - 14, 108);
  c.lineTo(0, 108);
  c.lineTo(0, 14);
  c.closePath();
  c.fill();
  const metal = c.createLinearGradient(0, 0, w, 0);
  metal.addColorStop(0, "#95652A");
  metal.addColorStop(0.45, "#FFF1BE");
  metal.addColorStop(1, "#CD882D");
  c.fillStyle = won ? metal : "#39445A";
  c.fillRect(14, 0, w - 14, 3);
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = "800 12px Archivo, sans-serif";
  c.fillStyle = won ? "#F2C75C" : "#CBD2E1";
  c.letterSpacing = "1.6px";
  c.fillText("RUN BANKED", 18, 24);
  c.letterSpacing = "0px";
  c.fillStyle = "#F3F1EC";
  c.font = "800 17px Archivo, sans-serif";
  c.fillText(why, 18, 52, w - 36);
  c.fillStyle = "#B9C1CF";
  c.font = "600 13px Archivo, sans-serif";
  const words = facts.split(" · ");
  let line = "",
    row = 0;
  for (const word of words) {
    const candidate = line ? line + " · " + word : word;
    if (line && c.measureText(candidate).width > w - 36) {
      c.fillText(line, 18, 77, w - 36);
      line = word;
      row++;
    } else line = candidate;
  }
  c.fillText(line, 18, row ? 93 : 79, w - 36);
  c.restore();
}
