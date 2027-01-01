/**
 * One thumb on the race (downhillRev 5, 31 Dec 2026; docs/design/mockups-dec-2026/races/downhill/, the controls sheet): what the finger, the
 * keys and the tilt ask of the skis, a tick at a time. Nothing is decided here: he is told how far to lean, and when to go down and come up,
 * and the skis (downhillRace.ts) make a push or a tuck of it. Down goes out the moment the finger drops, so his crouch has no wait in it.
 *
 *  - drag sideways: the lean, DRAG_FULL px to all of it, from wherever the finger went down; dragged further, the middle follows, so turning
 *    the other way answers at once;
 *  - drop: down (both poles go in, or he folds); lift, or slide back up: up. Sideways still steers while he is down;
 *  - ← →: the lean rolls over while held; ↑ or Space is one push; ↓ is down for as long as it is held;
 *  - tilt leans him whenever no finger or key does.
 */
import { DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_STAND, DH_TUCK } from "./downhill";

/** World px to full lean. */
export const DRAG_FULL = 88;
/** A drop this quick (px, within so many ticks) is down; so is a slow one of DROP_SLOW. Back up by RISE is up. */
const DROP = 14, DROP_TICKS = 8, DROP_SLOW = 32, RISE = 14;
/** A key's push: down this many ticks. */
const KEY_PUSH = 7;
/** How far a held key leans him, and how quickly. */
const KEY_LEAN = 56, KEY_ROLL = 4;
/** With tilt on, a finger takes the steering over once it has slid this far sideways. */
const TAKE = 18;

export interface ThumbPayload {
  k: number;
  a: number;
  b: 0;
  c: 0;
}

export class RaceThumb {
  private finger: { x0: number; lean: number; steers: boolean; x: number; y: number; top: number; low: number; trail: { x: number; y: number; t: number }[] } | null = null;
  private readonly held = new Set<string>();
  private readonly acts: number[] = [];
  private keyLean = 0;
  private keyUp = -1;
  private now = 0;
  private sent = { lean: 0, at: -9, act: false };
  /** Down by the finger, and by the ↓ key: he is down while either asks. */
  private dropped = false;
  private down = false;
  /** Tilt's lean, or null when it is off. */
  tilt: number | null = null;
  /** Whether anything has been touched yet. */
  used = false;

  touch(kind: "down" | "move" | "up", x: number, y: number): void {
    this.used = true;
    const t = this.now;
    if (kind === "down") {
      this.finger = { x0: x, lean: 0, steers: this.tilt === null, x, y, top: y, low: y, trail: [{ x, y, t }] };
      this.dropped = false;
      return this.ask();
    }
    const f = this.finger;
    if (!f) return;
    const dx = x - f.x, dy = y - f.y;
    if (!f.steers && Math.abs(x - f.x0) >= TAKE) {
      f.steers = true;
      f.x0 = x - ((this.tilt ?? 0) * DRAG_FULL) / DH_LEAN_MAX;
    }
    f.x0 = Math.max(x - DRAG_FULL, Math.min(x + DRAG_FULL, f.x0));
    f.lean = Math.round(((x - f.x0) * DH_LEAN_MAX) / DRAG_FULL);
    // A sideways drag that wanders up or down is still a sideways drag.
    if (Math.abs(dx) > Math.abs(dy)) {
      f.top += dy;
      f.low += dy;
    }
    f.top = Math.min(f.top, y);
    f.low = Math.max(f.low, y);
    f.x = x;
    f.y = y;
    f.trail.push({ x, y, t });
    while (f.trail.length > 2 && t - f.trail[0]!.t > DROP_TICKS) f.trail.shift();
    if (!this.dropped) {
      const quick = f.trail.some((p) => y - p.y >= DROP && Math.abs(x - p.x) <= y - p.y && t - p.t <= DROP_TICKS);
      if (quick || y - f.top >= DROP_SLOW) {
        this.dropped = true;
        f.low = y;
      }
    } else if (f.low - y >= RISE) {
      this.dropped = false;
      f.top = y;
      f.trail = [{ x, y, t }];
    }
    if (kind === "up") {
      this.finger = null;
      this.dropped = false;
    }
    this.ask();
  }

  /** A key; false when it is not one of his. */
  key(kind: "down" | "up", key: string): boolean {
    if (key === "ArrowUp" || key === " " || key === "Space" || key === "Spacebar") {
      this.used = true;
      if (kind === "down" && !this.held.has("push")) {
        this.held.add("push");
        if (this.keyUp < 0) this.keyUp = this.now + KEY_PUSH;
      } else if (kind === "up") this.held.delete("push");
    } else if (key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowRight") {
      this.used = true;
      if (kind === "down") this.held.add(key);
      else this.held.delete(key);
    } else return false;
    this.ask();
    return true;
  }

  private ask(): void {
    const want = this.dropped || this.keyUp >= 0 || this.held.has("ArrowDown");
    if (want === this.down) return;
    this.down = want;
    this.acts.push(want ? DH_TUCK : DH_STAND);
  }

  /** What goes to the skis this tick. */
  tick(tick: number): ThumbPayload | null {
    this.now = tick;
    if (this.keyUp >= 0 && tick >= this.keyUp) {
      this.keyUp = -1;
      this.ask();
    }
    const to = ((this.held.has("ArrowRight") ? 1 : 0) - (this.held.has("ArrowLeft") ? 1 : 0)) * KEY_LEAN;
    this.keyLean += Math.max(-KEY_ROLL, Math.min(KEY_ROLL, to - this.keyLean));
    if (!this.used && this.tilt === null) return null;
    const a = this.acts.shift(), last = this.sent;
    if (a !== undefined) {
      last.act = true;
      return { k: DH_INPUT_ACT, a, b: 0, c: 0 };
    }
    const keys = this.keyLean !== 0 || to !== 0, byTilt = !this.finger?.steers && !keys && this.tilt !== null;
    const lean = this.finger?.steers ? this.finger.lean : keys ? this.keyLean : (this.tilt ?? 0);
    // Tilt trembles: at most 30 a second. The same lean again says nothing.
    if (!last.act && (lean === last.lean || (byTilt && tick - last.at < 2))) return { k: DH_INPUT_LEAN, a: last.lean, b: 0, c: 0 };
    this.sent = { lean, at: tick, act: false };
    return { k: DH_INPUT_LEAN, a: lean, b: 0, c: 0 };
  }
}
