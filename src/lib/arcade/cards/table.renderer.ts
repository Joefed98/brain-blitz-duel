import type { FinishChip } from "../finishPlaque.renderer";
import { hudInWorld, noteHud } from "../hudPlacement";
import { CARD_FONT, drawSuit, roundRect } from "./cards.renderer";

/** Wood outside the mat. The rail stops short of the first tappable row. */
export function paintTable(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number, bottom: number, tiles = false): void {
  ctx.save();
  const wood = ctx.createLinearGradient(0, 0, 0, h);
  wood.addColorStop(0, "#8a5530");
  wood.addColorStop(0.18, "#5b3219");
  wood.addColorStop(0.6, "#4a2814");
  wood.addColorStop(1, "#2f170a");
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w + 30; x += 15) {
    for (const offset of [0, 7]) {
      ctx.strokeStyle = offset ? "rgba(0,0,0,0.07)" : "rgba(255,220,170,0.05)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + offset, 0);
      ctx.lineTo(x + offset - h * 0.035, h);
      ctx.stroke();
    }
  }
  const top = 38;
  const height = bottom - top;
  roundRect(ctx, 4, top, w - 8, height, 10);
  ctx.strokeStyle = "#281206";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = "#ac8052";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  const scale = Math.max((tiles ? 1.6 : 1.04) * w / image.naturalWidth, height / image.naturalHeight);
  const iw = scale * image.naturalWidth;
  const ih = scale * image.naturalHeight;
  ctx.save();
  if (!tiles) ctx.filter = "hue-rotate(-92deg) saturate(0.95) brightness(1.08)";
  ctx.drawImage(image, (w - iw) / 2, top + (height - ih) * (tiles ? 0.46 : 0.5), iw, ih);
  ctx.restore();
  ctx.translate(w / 2, top);
  ctx.scale(w, height);
  for (const lamp of [false, true]) {
    ctx.save();
    ctx.translate(0, lamp ? 0.3 : 0.4);
    ctx.scale(lamp ? 0.75 : 1.2, lamp ? 0.46 : 0.9);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    if (lamp) {
      light.addColorStop(0, "rgba(255,238,196,0.30)");
      light.addColorStop(0.45, "rgba(255,238,196,0.10)");
      light.addColorStop(0.72, "rgba(255,238,196,0)");
    } else {
      light.addColorStop(0.55, "rgba(0,0,0,0)");
      light.addColorStop(1, "rgba(0,0,0,0.42)");
    }
    ctx.fillStyle = light;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.restore();
}

export function tableStats(ctx: CanvasRenderingContext2D, width: number, stats: [string, string][]): void {
  for (const [label, value] of stats) noteHud({ label, value });
  if (!hudInWorld()) return;
  ctx.save();
  const labelFont = `800 ${width === 356 ? 12 : 14}px ${CARD_FONT}`;
  const valueFont = `800 16px ${CARD_FONT}`;
  const widths = stats.map(([label, value]) => {
    ctx.font = labelFont;
    const left = ctx.measureText(label).width;
    ctx.font = valueFont;
    return left + ctx.measureText(value).width;
  });
  const total = widths.reduce((a, b) => a + b, 0);
  const spare = width - total - 8 * stats.length;
  const pad = Math.min(26, spare / stats.length);
  let x = (width - total - stats.length * (pad + 8) + 8) / 2;
  const brass = ctx.createLinearGradient(0, 5, 0, 31);
  brass.addColorStop(0, "#f3dc9a");
  brass.addColorStop(0.55, "#c99d4b");
  brass.addColorStop(1, "#a7782f");
  ctx.textBaseline = "middle";
  stats.forEach(([label, value], i) => {
    const w = widths[i]! + pad;
    roundRect(ctx, x, 5, w, 26, 6);
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,235,183,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#2a1608";
    ctx.textAlign = "left";
    ctx.font = labelFont;
    ctx.fillText(label, x + (pad - 6) / 2, 19);
    ctx.textAlign = "right";
    ctx.font = valueFont;
    ctx.fillText(value, x + w - (pad - 6) / 2, 19);
    x += w + 8;
  });
  ctx.restore();
}

export function tableSlot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, suit = -1, label = ""): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, Math.max(3, w * 0.075));
  ctx.fillStyle = "rgba(0,0,0,0.10)";
  ctx.fill();
  ctx.strokeStyle = "rgba(220,255,225,0.32)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  const ink = "rgba(225,255,230,0.52)";
  if (suit >= 0) drawSuit(ctx, suit, x + w / 2, y + h / 2, w * 0.42, ink);
  if (label) {
    ctx.fillStyle = ink;
    ctx.font = `800 14px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

/** The existing end-of-run counts on the table's marquee. Keep the shared plaque's clock,
 * count-up and chip offsets. These are play statistics, never a locally graded result. */
export function tableFinish(
  ctx: CanvasRenderingContext2D, w: number, h: number, ms: number,
  spec: { count: { value: number; after: string }; line: string; chips: readonly FinishChip[] },
  still: boolean,
): void {
  if (ms < 0) return;
  const t = still ? 10000 : ms;
  const ease = (age: number) => 1 - (1 - Math.max(0, Math.min(1, age))) ** 3;
  const height = 116 + spec.chips.length * 34;
  const top = (h - height) / 2;
  const bottom = top + height;
  ctx.save();
  ctx.fillStyle = `rgba(6,8,16,${0.6 * ease(t / 260)})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = Math.min(1, t / 220);
  const face = ctx.createLinearGradient(0, top, 0, bottom);
  face.addColorStop(0, "rgba(10,6,20,0.94)");
  face.addColorStop(0.55, "rgba(10,6,20,0.94)");
  face.addColorStop(1, "rgba(114,40,73,0.85)");
  ctx.fillStyle = face;
  ctx.fillRect(8, top, w - 16, height);
  for (const edge of [top, bottom]) {
    ctx.fillStyle = "#ff5c93";
    ctx.shadowColor = "#ff5c93";
    ctx.shadowBlur = 16;
    ctx.fillRect(8, edge - 1.5, w - 16, 3);
    ctx.shadowBlur = 0;
    for (let x = 14, i = 0; x < w - 14; x += 10, i++) {
      ctx.fillStyle = i % 3 === (edge === top ? 0 : 1) ? "#fff" : "rgba(255,92,147,0.55)";
      ctx.fillRect(x, edge + (edge === top ? -9 : 6), 3, 3);
    }
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = `900 30px ${CARD_FONT}`;
  ctx.shadowColor = "#ff5c93";
  ctx.shadowBlur = 12;
  ctx.fillText("RUN BANKED", w / 2, top + 34);
  ctx.shadowBlur = 0;
  ctx.font = `800 16px ${CARD_FONT}`;
  ctx.fillStyle = "#b5c6dd";
  ctx.fillText(spec.line, w / 2, top + 63);
  spec.chips.forEach((chip, i) => {
    const age = t - 380 - i * 170;
    if (age <= 0) return;
    const y = top + 90 + i * 34;
    ctx.save();
    ctx.globalAlpha = ease(age / 260);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(24, y + 16, w - 48, 1);
    ctx.fillStyle = "#b5c6dd";
    ctx.textAlign = "left";
    ctx.fillText(chip.label, 26, y);
    ctx.fillStyle = "#eef2ff";
    ctx.textAlign = "right";
    const value = typeof chip.value === "number" ? Math.round(chip.value * ease(age / 600)) : chip.value;
    ctx.fillText(String(value) + (chip.suffix ?? ""), w - 26, y);
    ctx.restore();
  });
  ctx.font = `900 24px ${CARD_FONT}`;
  ctx.fillStyle = "#e2c07a";
  ctx.fillText(String(Math.round(spec.count.value * ease((t - 120) / 900))) + spec.count.after, w / 2, bottom - 23);
  ctx.restore();
}
