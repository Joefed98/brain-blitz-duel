/**
 * Gold Rush's flicks (Joe, 22 and 23 Dec 2026; input mapping only, no stamp; phone side, never imported by the sim). A
 * flick anywhere on the mine sends the direction the four-way pad's key sends, and lifting the finger sends the pad's
 * release, so a run is recorded, replayed and scored as the same inputs whichever way it was played:
 *  - a flick is one direction: the way the finger first moves GR2_FLICK_PX. The sim digs one tile for it (or keeps it as
 *    the queued turn during a move);
 *  - the finger kept down keeps digging that way, until it lifts or the digger is blocked (rock, bedrock or the edge);
 *    going on after that takes a new flick. A finger that wanders while it holds never turns the digger;
 *  - with two thumbs the newest flick counts; lifting an older finger changes nothing.
 * The four-way pad stays as a choice in Settings → Game controls (off by default), kept on this device.
 */
import { useSyncExternalStore } from "react";

import { GR2_BED, GR2_COLS, GR2_DOWN, GR2_LEFT, GR2_RELEASE, GR2_RIGHT, GR2_ROCK, GR2_UP, type Goldrush2State } from "./goldrush2";

/** Trial: how far a finger moves (CSS px) before it is a flick. */
export const GR2_FLICK_PX = 18;

/** The direction of a finger's move (1 up, 2 right, 3 down, 4 left), or 0 while it is too short or exactly diagonal. */
export function goldrushFlick(dx: number, dy: number): number {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < GR2_FLICK_PX || ax === ay) return 0;
  return ax > ay ? (dx > 0 ? GR2_RIGHT : GR2_LEFT) : dy > 0 ? GR2_DOWN : GR2_UP;
}

/** Whether a held direction has nowhere to go: the digger is still and the next tile that way can't be dug. */
export function goldrushHoldBlocked(s: Goldrush2State, dir: number): boolean {
  if (s.ended || s.out || s.busy > s.tick || s.queued || s.want !== dir) return false;
  const x = (s.at % GR2_COLS) + (dir === GR2_RIGHT ? 1 : dir === GR2_LEFT ? -1 : 0);
  const y = Math.floor(s.at / GR2_COLS) + (dir === GR2_DOWN ? 1 : dir === GR2_UP ? -1 : 0);
  if (x < 0 || x >= GR2_COLS || y < 0 || y >= s.rows) return true;
  const cell = s.grid[y * GR2_COLS + x];
  return cell === GR2_ROCK || cell === GR2_BED;
}

/** The fingers on the mine. Each call gives the inputs to send, in order (kind 10's `a`: 1 to 4, or 0 to let go). */
export class GoldrushSwipe {
  private fingers = new Map<number, { x: number; y: number; dir: number }>();
  private holder: number | null = null;

  down(id: number, x: number, y: number): void {
    this.fingers.set(id, { x, y, dir: 0 });
  }
  /** Whether this finger went down on the mine. */
  has(id: number): boolean {
    return this.fingers.has(id);
  }
  move(id: number, x: number, y: number): number[] {
    const f = this.fingers.get(id);
    if (!f || f.dir) return [];
    f.dir = goldrushFlick(x - f.x, y - f.y);
    if (!f.dir) return [];
    this.holder = id;
    return [f.dir];
  }
  /** The finger lifts at (x, y): a flick so quick that no move was seen still counts. */
  up(id: number, x: number, y: number): number[] {
    return [...this.move(id, x, y), ...this.cancel(id)];
  }
  cancel(id: number): number[] {
    this.fingers.delete(id);
    return this.holder === id ? this.stop() : [];
  }
  /** The direction being held, or 0. */
  held(): number {
    return this.holder === null ? 0 : (this.fingers.get(this.holder)?.dir ?? 0);
  }
  /** Lets go with the finger still down (the digger is blocked). */
  stop(): number[] {
    if (this.holder === null) return [];
    this.holder = null;
    return [GR2_RELEASE];
  }
}

/* ───────────────────────── the pad, as a choice ───────────────────────── */

export const GOLDRUSH_PAD_KEY = "duelz-goldrush-pad:v1";

let cached: boolean | null = null;
const listeners = new Set<() => void>();

/** Whether this device plays Gold Rush with the four-way pad (off unless chosen). */
export function goldrushPadOn(): boolean {
  if (cached !== null) return cached;
  try {
    cached = typeof window !== "undefined" && window.localStorage.getItem(GOLDRUSH_PAD_KEY) === "1";
  } catch {
    cached = false;
  }
  return cached;
}

export function setGoldrushPad(on: boolean): void {
  cached = on;
  try {
    window.localStorage.setItem(GOLDRUSH_PAD_KEY, on ? "1" : "0");
  } catch {
    /* device storage unavailable: kept for this visit */
  }
  for (const l of listeners) l();
}

export function useGoldrushPad(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    goldrushPadOn,
    () => false,
  );
}
