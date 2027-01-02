import { reducedMotion } from "./art.renderer";
import { slipstreamDiveReach, SLIPSTREAM_REV_3, slipstreamExitGap, type SlipstreamState } from "./slipstream";

/** The rails stay at the edge of the lens, clear of the pack in either view. */
export function diveRails(ctx: CanvasRenderingContext2D, w: number, h: number, s: Readonly<SlipstreamState>): void {
  if (s.rev < SLIPSTREAM_REV_3 || s.ended) return;
  const ready = s.up && s.height === 256;
  if (!ready && !s.boost) return;
  ctx.save();
  ctx.lineCap = "round";
  const near = slipstreamExitGap(s.pos) <= slipstreamDiveReach(s);
  const still = reducedMotion();
  for (const sign of [-1, 1]) {
    ctx.save();
    if (sign === 1) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    if (ready) {
      // The exit's painted arrows go gold in the same window.
      for (let i = 0; i < 3; i++) {
        const y = h * 0.56 + 13 * i;
        ctx.beginPath();
        ctx.moveTo(9, y);
        ctx.lineTo(19, y + 6);
        ctx.lineTo(29, y);
        ctx.strokeStyle = "#142340";
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = near ? "#FFDA68" : "#EEFBFF";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    } else if (!still) {
      ctx.globalAlpha = Math.min(1, s.boost / 12) * 0.7;
      for (let i = 0; i < 8; i++) {
        const t = ((s.tick - s.lastSwoop + i * 7) % 19) / 19;
        const x = 8 + (i * 13) % 44;
        const y = h * (0.38 + t * 0.55);
        ctx.beginPath();
        ctx.moveTo(x + 12, y - Math.min(24, s.boostV) * 2);
        ctx.lineTo(x, y);
        ctx.lineWidth = 1 + (i % 3);
        ctx.strokeStyle = i % 3 ? "#FFF9DA" : "#FFDA68";
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
