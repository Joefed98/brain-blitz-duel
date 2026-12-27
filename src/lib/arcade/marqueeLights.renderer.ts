import { arcadeReducedEffects } from "@/lib/fx/lowEnd";

/** A pair of pixel glints runs out along the rails as RUN BANKED opens.
 * All marks stay on the sign. No play state, animation loop or new timer. */
export function lightRails(
  c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  age: number, ink: string, still: boolean,
): void {
  if (width < 30) return;
  const u = height / 30;
  const p = still || arcadeReducedEffects() ? 1 : Math.min(1, Math.max(0, (age - 180) / 440));
  const peak = 4 * p * (1 - p);
  const travel = (width / 2 - 6 * u) * (1 - (1 - p) ** 2);
  c.save();
  for (const side of [-1, 1]) {
    const cx = x + side * travel;
    const cy = y + side * (height / 2 - u);
    c.fillStyle = ink;
    c.globalAlpha = 0.25 + peak * 0.35;
    c.fillRect(cx - 5 * u, cy - 2 * u, 10 * u, 4 * u);
    c.fillStyle = "white";
    c.globalAlpha = 0.75 + peak * 0.25;
    c.fillRect(cx - 2 * u, cy - u, 4 * u, 2 * u);
    if (peak > 0) {
      c.globalAlpha = peak;
      c.fillRect(cx - u, cy - 4 * u, 2 * u, 8 * u);
    }
  }
  c.restore();
}
