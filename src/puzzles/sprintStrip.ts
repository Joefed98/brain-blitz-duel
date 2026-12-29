/** Hundred Metres' reveal: the race from the start to the line, with the colours its key and its 10 m bars share. Display only. */
import { drawSprintCaptain } from "./sprintLook.renderer";

/** The colours of the reveal's key, the trail and the 10 m bars: one each. */
export const SPRINT_RUN_COLOURS = { rhythm: "#3DDC84", off: "#8F9BBF", stumble: "#FF3B5C", dip: "#F2C75C" } as const;

/** The reveal's picture of the run (the gallery's YOUR RACE strip): the trail, hurdles, slips, the dip and the Captain. */
export function drawRaceStrip(
  ctx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  o: { trail: readonly (readonly [number, number, number])[]; hurdles: readonly number[]; states: readonly (boolean | null)[]; slipsMm: readonly number[]; endMm: number; dipAtMm: number | null },
): void {
  const RV = SPRINT_RUN_COLOURS;
  const bg = ctx.createLinearGradient(0, 0, 0, ph);
  bg.addColorStop(0, "#07080d");
  bg.addColorStop(0.42, "#26211f");
  bg.addColorStop(0.42, "#6b2f26");
  bg.addColorStop(0.7, "#ac6242");
  bg.addColorStop(1, "#5a2720");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pw, ph);
  const L0 = 12;
  const R0 = pw - 14;
  const mx = (m: number) => L0 + ((R0 - L0) * m) / 100;
  const ly = ph * 0.62;
  const lh = ph * 0.2;
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(0, ly - 1, pw, 1.5);
  ctx.fillRect(0, ly + lh, pw, 1.5);
  for (const [a, b, good] of o.trail) {
    ctx.fillStyle = good ? RV.rhythm : RV.off;
    ctx.fillRect(mx(a / 1000), ly + lh * 0.3, mx(b / 1000) - mx(a / 1000), lh * 0.4);
  }
  const end = o.endMm / 1000;
  if (end < 100) {
    ctx.fillStyle = "rgba(4,4,12,0.5)";
    ctx.fillRect(mx(end), ly - 2, R0 - mx(end) + 14, lh + 4);
  }
  if (o.dipAtMm !== null) {
    const at = 100 - o.dipAtMm / 1000;
    ctx.fillStyle = RV.dip;
    ctx.fillRect(mx(97), ly + lh * 0.3, mx(100) - mx(97), lh * 0.4);
    ctx.beginPath();
    ctx.moveTo(mx(at), ly + lh + 2);
    ctx.lineTo(mx(at) - 5, ly + lh + 10);
    ctx.lineTo(mx(at) + 5, ly + lh + 10);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(mx(100) - 1, ly - 6, 3, lh + 12);
  o.hurdles.forEach((mm, i) => {
    const st = o.states[i];
    ctx.fillStyle = st === true ? "#E8ECF5" : st === false ? RV.stumble : "rgba(255,255,255,0.35)";
    const m = mm / 1000;
    ctx.fillRect(mx(m) - 1.5, ly - 12, 3, 12);
    ctx.fillRect(mx(m) - 4, ly - 13, 8, 3);
  });
  for (const mm of o.slipsMm) {
    const m = mm / 1000;
    ctx.fillStyle = RV.stumble;
    ctx.beginPath();
    ctx.moveTo(mx(m), ly + lh + 4);
    ctx.lineTo(mx(m) - 4, ly + lh + 11);
    ctx.lineTo(mx(m) + 4, ly + lh + 11);
    ctx.fill();
  }
  const tall = ph * 0.42;
  drawSprintCaptain(ctx, end >= 100 ? "run" : "ready", Math.min(mx(end) - (end >= 100 ? tall * 0.3 : 0), R0 - tall * 0.42), ly + lh * 0.72, tall, { shadow: false });
}
