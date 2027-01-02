import { drawLights } from "@/lib/demo/marks";
import { lightOf, wallAt, type GuideBox, type GuideMark, type GuidePart } from "@/lib/guides/types";

type Place = (x: number, y: number) => { x: number; y: number };

/** A step's rings and words over the picture at `wall` ms into its part (px of the recorded region, placed by the camera). */
export function drawMarks(ctx: CanvasRenderingContext2D, part: GuidePart, wall: number, end: number, region: { w: number; h: number }, place: Place, size: { w: number; h: number }, always = false): void {
  for (const mark of part.marks ?? []) {
    const t = wallAt(part, mark.at, end);
    if (!always && (wall < t || wall > t + mark.ms)) continue;
    const into = always ? mark.ms / 2 : wall - t;
    if (mark.kind === "way") drawWay(ctx, mark, always ? 1 : Math.min(1, into / 700), Math.min(1, (mark.ms - into) / 200), (x, y) => place(x / region.w, y / region.h));
    else if (mark.kind !== "say") {
      const at = mark.on.map(([x, y, w, h]): GuideBox => [x / region.w, y / region.h, w / region.w, h / region.h]);
      if (lightOf(mark) !== "dim") drawRim(ctx, at, Boolean(mark.round), Math.min(1, into / 200, (mark.ms - into) / 200), place);
      drawLights(ctx, [{ kind: lightOf(mark), t: 0, ms: mark.ms, at, ...(mark.round ? { round: true } : {}) }], into, place, size);
    }
    if (mark.say && mark.on.length) drawWords(ctx, mark, Math.min(1, into / 180, (mark.ms - into) / 180), (x, y) => place(x / region.w, y / region.h), size);
  }
}

/** A soft dark band under a ring, so a white one also stands out on a pale board (cream paper, white squares). */
function drawRim(ctx: CanvasRenderingContext2D, boxes: readonly GuideBox[], round: boolean, alpha: number, place: Place): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.strokeStyle = "rgba(6,8,15,0.5)";
  ctx.lineWidth = 9;
  for (const [x, y, w, h] of boxes) {
    const a = place(x, y);
    const b = place(x + w, y + h);
    ctx.beginPath();
    if (round) ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, (b.x - a.x) / 2 + 4, (b.y - a.y) / 2 + 4, 0, 0, Math.PI * 2);
    else ctx.roundRect(a.x - 4, a.y - 4, b.x - a.x + 8, b.y - a.y + 8, 9);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where something goes, from its sim's own path: dashes running out along it. */
function drawWay(ctx: CanvasRenderingContext2D, mark: GuideMark, out: number, alpha: number, place: Place): void {
  const way = (mark.way ?? []).slice(0, Math.max(2, Math.round((mark.way?.length ?? 0) * out)));
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.setLineDash([2, 9]);
  ctx.lineCap = "round";
  for (const [style, width] of [["rgba(6,8,15,0.8)", 7], ["rgb(255,255,255)", 4]] as const) {
    ctx.beginPath();
    for (const [i, [x, y]] of way.entries()) {
      const at = place(x, y);
      if (i) ctx.lineTo(at.x, at.y);
      else ctx.moveTo(at.x, at.y);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
}

/** A few words beside what they name, on a dark plate, kept inside the picture: one line, or two where it is given two. */
function drawWords(ctx: CanvasRenderingContext2D, mark: GuideMark, alpha: number, place: Place, size: { w: number; h: number }): void {
  const box = mark.on[0]!;
  const a = place(box[0], box[1]);
  const b = place(box[0] + box[2], box[1] + box[3]);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = "700 15px Archivo, system-ui, sans-serif";
  const lines = mark.say!.split("\n");
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
  const th = lines.length * 19 + 9;
  const mid = (a.x + b.x) / 2;
  const side = mark.side ?? "above";
  const x = side === "left" ? a.x - tw - 10 : side === "right" ? b.x + 10 : mid - tw / 2;
  const y = side === "above" ? a.y - th - 10 : side === "below" ? b.y + 10 : (a.y + b.y) / 2 - th / 2;
  const px = Math.max(6, Math.min(size.w - tw - 6, x));
  const py = Math.max(6, Math.min(size.h - th - 6, y));
  ctx.beginPath();
  ctx.roundRect(px, py, tw, th, 8);
  ctx.fillStyle = "rgba(6,8,15,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "rgb(255,255,255)";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  lines.forEach((l, i) => ctx.fillText(l, px + tw / 2, py + 5 + 19 * (i + 0.5)));
  ctx.restore();
}
