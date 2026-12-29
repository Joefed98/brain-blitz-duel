/**
 * Home Run's swipe read on the phone (homerunRev 9, 23 Dec 2026): when a finger's movement becomes a swing, which way it
 * goes and how fast. Input only: the sim gets the start, then the direction and the speed, each on its own tick.
 */
import { HR5_AIM_MAX, HR9_SPEED_MAX } from "./homerunInnings";

export interface HrSwipePoint { x: number; y: number; t: number }
export interface HrSwipe {
  points: HrSwipePoint[];
  /** The swing has started (its first input sent), and the finger has lifted since. */
  started: boolean;
  lifted: boolean;
}

/** A swipe is movement within this long (ms): a finger resting or drifting while it waits for the pitch is no swing. */
const WINDOW_MS = 150;
/** The speed is the fastest over any stretch at least this long (ms), so one late touch sample cannot make it. */
const SPEED_MS = 24;

export function hrSwipeDown(x: number, y: number, t: number): HrSwipe {
  return { points: [{ x, y, t }], started: false, lifted: false };
}

/** Adds a move; true when this move starts the swing (`startPx` moved inside the window). */
export function hrSwipeMove(s: HrSwipe, x: number, y: number, t: number, startPx: number): boolean {
  if (s.lifted) return false;
  const p = s.points;
  // A finger that rested here until now starts its swipe from here, now.
  if (!s.started && p.length === 1) p[0]!.t = Math.max(p[0]!.t, t - 17);
  p.push({ x, y, t });
  if (s.started) return false;
  while (p.length > 2 && p[0]!.t < t - WINDOW_MS) p.shift();
  const dx = x - p[0]!.x;
  const dy = y - p[0]!.y;
  if (dx * dx + dy * dy < startPx * startPx) {
    // Still again: the wait starts over from here.
    if (p.length > 1 && t - p[p.length - 2]!.t > WINDOW_MS) s.points = [{ x, y, t }];
    return false;
  }
  s.started = true;
  return true;
}

/** The swipe's direction so far (tenths of a degree: 0 up, + = up and left, pulled to left field). */
export function hrSwipeAim(s: HrSwipe): number {
  const a = s.points[0]!;
  const b = s.points[s.points.length - 1]!;
  return Math.max(-HR5_AIM_MAX, Math.min(HR5_AIM_MAX, Math.round((Math.atan2(a.x - b.x, a.y - b.y) * 1800) / Math.PI)));
}

/** The swipe's speed (px a second): its fastest stretch. */
export function hrSwipeSpeed(s: HrSwipe): number {
  const p = s.points;
  let best = 0;
  for (let j = 1; j < p.length; j++)
    for (let i = j - 1; i >= 0; i--) {
      const ms = p[j]!.t - p[i]!.t;
      if (ms < SPEED_MS && !(i === 0 && j === p.length - 1)) continue;
      best = Math.max(best, (Math.hypot(p[j]!.x - p[i]!.x, p[j]!.y - p[i]!.y) * 1000) / Math.max(SPEED_MS, ms));
      break;
    }
  return Math.min(HR9_SPEED_MAX, Math.round(best));
}
