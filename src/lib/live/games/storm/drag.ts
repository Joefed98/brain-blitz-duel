/**
 * Practice's own control (puzzles/storm.tsx): wherever the finger goes down, the spark's target moves by the finger's movement
 * times the gain from where the target was. Held at an edge it starts again from there, so turning back is felt at once.
 */
import { stormClampTarget, STORM_START_X, STORM_START_Y } from "@/lib/arcade/storm";

/** The same as `STORM_DRAG_GAIN` there; live-storm-check holds the two together. */
export const STORM_LIVE_DRAG_GAIN = 1.35;
type Point = { x: number; y: number };

export class StormDrag {
  target: Point = { x: STORM_START_X, y: STORM_START_Y };
  private from: { finger: Point; base: Point } | null = null;
  private finger: Point = { x: 0, y: 0 };

  down(finger: Point): void {
    this.finger = finger;
    this.from = { finger: { ...finger }, base: { ...this.target } };
  }
  move(finger: Point): Point | null {
    this.finger = finger;
    const { from } = this;
    if (!from) return null;
    const want = (k: "x" | "y") => Math.round(from.base[k] + (finger[k] - from.finger[k]) * STORM_LIVE_DRAG_GAIN);
    const [x, y] = [want("x"), want("y")];
    const at = stormClampTarget(x, y);
    if (at.x !== x) from.finger.x = finger.x - (at.x - from.base.x) / STORM_LIVE_DRAG_GAIN;
    if (at.y !== y) from.finger.y = finger.y - (at.y - from.base.y) / STORM_LIVE_DRAG_GAIN;
    this.target = { x: at.x, y: at.y };
    return this.target;
  }
  up(): void {
    this.from = null;
  }
  /** The spark was put here: the target is too, wherever the finger is. */
  start(at: Point): void {
    this.target = { ...at };
    if (this.from) this.from = { finger: { ...this.finger }, base: { ...at } };
  }
  nudge(dx: number, dy: number): Point {
    const at = stormClampTarget(Math.round(this.target.x + dx), Math.round(this.target.y + dy));
    this.target = { x: at.x, y: at.y };
    if (this.from) this.from = { finger: { ...this.finger }, base: { ...this.target } };
    return this.target;
  }
}
