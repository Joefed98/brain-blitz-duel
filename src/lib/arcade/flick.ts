/**
 * Reading a flick off the finger (input mapping only; no sim imports it). The direction and speed are the finger's over its
 * last FLICK_WINDOW_MS before it lifted, so a slow wind-up doesn't count and a finger that stopped first throws nothing.
 * Positions are in px of the play area and `t` is the pointer event's own time (ms), not the time it was handled.
 */
export const FLICK_WINDOW_MS = 80;
/** A finger still for this long before it lifts has let go of the flick. */
export const FLICK_STILL_MS = 60;

export interface FlickPoint {
  x: number;
  y: number;
  t: number;
}

export interface FlickRead {
  /** The finger's velocity as it lifted, px a second. */
  vx: number;
  vy: number;
  speed: number;
}

export class FlickMeter {
  private pts: FlickPoint[] = [];

  start(x: number, y: number, t: number): void {
    this.pts = [{ x, y, t }];
  }

  move(x: number, y: number, t: number): void {
    const last = this.pts.at(-1);
    if (last && last.x === x && last.y === y) return;
    this.pts.push({ x, y, t });
    while (this.pts.length > 2 && t - this.pts[1]!.t > FLICK_WINDOW_MS * 2) this.pts.shift();
  }

  /** The finger's velocity as it lifts at `t` (null: it had stopped, or never moved). */
  lift(t: number): FlickRead | null {
    const end = this.pts.at(-1);
    if (!end || this.pts.length < 2 || t - end.t > FLICK_STILL_MS) return null;
    const pts = this.pts.filter((p) => end.t - p.t <= FLICK_WINDOW_MS);
    if (pts.length < 2) pts.unshift(this.pts.at(-2)!);
    const first = pts[0]!;
    const dt = Math.max(8, end.t - first.t) / 1000;
    const vx = (end.x - first.x) / dt;
    const vy = (end.y - first.y) / dt;
    return { vx, vy, speed: Math.hypot(vx, vy) };
  }
}

/** A direction on the screen in the sims' 65536ths: 0 straight up, right positive. */
export function flickAngle(vx: number, vy: number): number {
  return Math.round((Math.atan2(vx, -vy) * 65536) / (2 * Math.PI));
}
