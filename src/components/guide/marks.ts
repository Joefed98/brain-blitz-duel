import { drawLights } from "@/lib/demo/marks";
import { lightOf, wallAt, type GuideBox, type GuideMark, type GuidePart } from "@/lib/guides/types";

type Place = (x: number, y: number) => { x: number; y: number };

/** A step's rings and words over the picture at `wall` ms into its part (px of the recorded region, placed by the camera). */
export function drawMarks(ctx: CanvasRenderingContext2D, part: GuidePart, wall: number, end: number, region: { w: number; h: number }, place: Place, size: { w: number; h: number }, always = false): void {
  const marks = part.marks ?? [];
  for (const mark of marks) {
    const t = wallAt(part, mark.at, end);
    if (!always && (wall < t || wall > t + mark.ms)) continue;
    const into = always ? mark.ms / 2 : wall - t;
    if (mark.kind === "way") drawWay(ctx, mark, always ? 1 : Math.min(1, into / 700), Math.min(1, (mark.ms - into) / 200), (x, y) => place(x / region.w, y / region.h));
    else if (mark.kind !== "say") {
      const at = mark.on.map(([x, y, w, h]): GuideBox => [x / region.w, y / region.h, w / region.w, h / region.h]);
      if (lightOf(mark) !== "dim") drawRim(ctx, at, Boolean(mark.round), Math.min(1, into / 200, (mark.ms - into) / 200), place);
      drawLights(ctx, [{ kind: lightOf(mark), t: 0, ms: mark.ms, at, ...(mark.round ? { round: true } : {}) }], into, place, size);
    }
  }
  // The words last, so no ring lies over them.
  for (const [i, mark] of marks.entries()) {
    const t = wallAt(part, mark.at, end);
    if (!mark.say || !mark.on.length || (!always && (wall < t || wall > t + mark.ms))) continue;
    const into = always ? mark.ms / 2 : wall - t;
    const put = (x: number, y: number) => place(x / region.w, y / region.h);
    // All of a step's marks at once (Reduce Motion): of words that would lie over one another, the last are the ones to read.
    if (always) {
      const own = plateOf(ctx, mark, put, size);
      if (marks.slice(i + 1).some((later) => later.say && later.on.length && meets(own, plateOf(ctx, later, put, size)))) continue;
    }
    drawWords(ctx, mark, Math.min(1, into / 180, (mark.ms - into) / 180), put, size);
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

const WORDS_FONT = "700 15px Archivo, system-ui, sans-serif";
type Plate = { x: number; y: number; w: number; h: number };
const meets = (a: Plate, b: Plate): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Where a mark's words go: beside what they name, kept inside the picture. */
function plateOf(ctx: CanvasRenderingContext2D, mark: GuideMark, place: Place, size: { w: number; h: number }): Plate {
  const box = mark.on[0]!;
  const a = place(box[0], box[1]);
  const b = place(box[0] + box[2], box[1] + box[3]);
  ctx.font = WORDS_FONT;
  const lines = mark.say!.split("\n");
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
  const h = lines.length * 19 + 9;
  const mid = (a.x + b.x) / 2;
  const side = mark.side ?? "above";
  const x = side === "left" ? a.x - w - 10 : side === "right" ? b.x + 10 : mid - w / 2;
  const y = side === "above" ? a.y - h - 10 : side === "below" ? b.y + 10 : (a.y + b.y) / 2 - h / 2;
  return { x: Math.max(6, Math.min(size.w - w - 6, x)), y: Math.max(6, Math.min(size.h - h - 6, y)), w, h };
}

/** A few words on a dark plate: one line, or two where it is given two. */
function drawWords(ctx: CanvasRenderingContext2D, mark: GuideMark, alpha: number, place: Place, size: { w: number; h: number }): void {
  const at = plateOf(ctx, mark, place, size);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = WORDS_FONT;
  ctx.beginPath();
  ctx.roundRect(at.x, at.y, at.w, at.h, 8);
  ctx.fillStyle = "rgba(6,8,15,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "rgb(255,255,255)";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const [i, l] of mark.say!.split("\n").entries()) ctx.fillText(l, at.x + at.w / 2, at.y + 5 + 19 * (i + 0.5));
  ctx.restore();
}
