/**
 * Rainbow Bridge inkRev 22: a finger and the buttons into the one event a tick the sim records (inkPluck.ts).
 *
 *  - Drawing: the touch, then only the finger's newest place each tick, to a quarter px, so the line never lags behind it.
 *  - The pluck ("anywhere", the hold Joe's page opened with): a touch anywhere while a coin is dropping takes hold, and the
 *    finger's travel from that touch is the pull (down) and the lean (sideways). Letting go is sent on the very next tick.
 *  - A thumb slips as it lifts, so the pull sent is the one of LIFT_MS before, unless it was moving on purpose.
 *
 * Input only: the sim decides what every event does.
 */
import { INK_INPUT_LIFT, INK_INPUT_RELEASE, INK_INPUT_RESET, INK_INPUT_UNDO } from "./inkBridge";
import { clampInt } from "./engine";
import { INK_INPUT_GRAB, INK_INPUT_LET, INK_INPUT_PEN, INK_INPUT_PULL, LEAN_MOST, PULL_ONE } from "./inkPluck";
import type { InkPayload } from "./inkInputQueue";

/** World px of thumb for a whole pull, and the least it is squeezed to above the foot of the screen. */
const PULL_PX = 130;
const PULL_PX_LEAST = 70;
/** 4096ths of a turn a throw leans for each px of thumb sideways (0.55°). */
export const LEAN_PER_PX = 6.258;
const LIFT_MS = 45;
/** A pull (/1024) or a lean that changed this much in that time was meant. */
const MEANT = { pull: 123, lean: 102 } as const;

/** How far a thumb that touched at `y` travels for a whole pull, on a screen `foot` world px deep. */
export const pluckReach = (y: number, foot: number): number => Math.max(PULL_PX_LEAST, Math.min(PULL_PX, foot - y - 16));

/** What the sim is doing with a touch now. */
export type PluckPhase = "draw" | "drop" | "wait";

interface Finger {
  kind: "pen" | "pull" | "early";
  x0: number;
  y0: number;
  x: number;
  y: number;
  reach: number;
  past: { at: number; pull: number; lean: number }[];
}

export class InkPluckHand {
  private queue: InkPayload[] = [];
  private finger: Finger | null = null;
  private count = 0;
  private phase: PluckPhase = "draw";

  private next256(): number {
    return (this.count = (this.count + 1) % 256);
  }
  private at(x: number, y: number, start: boolean): InkPayload {
    return { k: INK_INPUT_PEN, a: clampInt(Math.round(x * 4), 0, 1560), b: clampInt(Math.round(y * 4), 0, 2920), c: start ? 1 : 0 };
  }
  private pen(x: number, y: number, start: boolean): void {
    const at = this.at(x, y, start);
    const last = this.queue[this.queue.length - 1];
    if (!start && last?.k === INK_INPUT_PEN && last.c === 0) this.queue[this.queue.length - 1] = at;
    else this.queue.push(at);
  }
  private pull(f: Finger): { pull: number; lean: number } {
    return { pull: clampInt(Math.round(((f.y - f.y0) / f.reach) * PULL_ONE), 0, PULL_ONE), lean: clampInt(Math.round((f.x - f.x0) * LEAN_PER_PX), -LEAN_MOST, LEAN_MOST) };
  }

  /** Undo, Clear or Drop. */
  press(k: typeof INK_INPUT_UNDO | typeof INK_INPUT_RESET | typeof INK_INPUT_RELEASE): void {
    // A line still under the finger is kept: it is set down first.
    if (this.finger?.kind === "pen") {
      this.finger = null;
      this.queue.push({ k: INK_INPUT_LIFT, a: this.next256(), b: 0, c: 0 });
    }
    this.queue.push({ k, a: this.next256(), b: 0, c: 0 });
  }
  /** A finger's place in world px at `at` ms (the event of a touch comes back, as the stage wants it); `foot` is how deep the screen is, in world px. */
  pointer(kind: "down" | "move" | "up", x: number, y: number, at: number, foot: number): InkPayload | null {
    if (kind === "down") {
      const f: Finger = { kind: this.phase === "drop" ? "pull" : this.phase === "draw" ? "pen" : "early", x0: x, y0: y, x, y, reach: pluckReach(y, foot), past: [{ at, pull: 0, lean: 0 }] };
      this.finger = f;
      if (f.kind === "pen") this.pen(x, y, true);
      else if (f.kind === "pull") this.queue.push({ k: INK_INPUT_GRAB, a: clampInt(Math.round(x * 4), 0, 1560), b: clampInt(Math.round(y * 4), 0, 2920), c: this.next256() });
      // A touch while a coin goes in does nothing yet: the sim passes over a line with no start.
      else return this.at(x, y, false);
      return this.queue[this.queue.length - 1]!;
    }
    const f = this.finger;
    if (!f) return null;
    f.x = x;
    f.y = y;
    if (f.kind === "pen") {
      this.pen(x, y, false);
      if (kind === "up") this.queue.push({ k: INK_INPUT_LIFT, a: this.next256(), b: 0, c: 0 });
    } else if (f.kind === "pull") {
      const now = this.pull(f);
      const last = this.queue[this.queue.length - 1];
      const waiting = last?.k === INK_INPUT_PULL;
      if (kind === "move") {
        f.past.push({ at, ...now });
        if (f.past.length > 40) f.past.shift();
        const pulled: InkPayload = { k: INK_INPUT_PULL, a: now.pull, b: now.lean, c: 0 };
        if (waiting) this.queue[this.queue.length - 1] = pulled;
        else this.queue.push(pulled);
      } else {
        let was = now;
        for (let i = f.past.length - 1; i >= 0; i--) {
          const p = f.past[i]!;
          if (at - p.at < LIFT_MS && i > 0) continue;
          if (Math.abs(p.pull - now.pull) < MEANT.pull && Math.abs(p.lean - now.lean) < MEANT.lean) was = p;
          break;
        }
        // Letting go never waits behind an older pull.
        if (waiting) this.queue.pop();
        this.queue.push({ k: INK_INPUT_LET, a: was.pull, b: was.lean, c: this.next256() });
      }
    }
    if (kind === "up") this.finger = null;
    return null;
  }
  /** The touch was taken away (a call, a system gesture): a held bridge is let down unplucked. */
  cancel(): void {
    const f = this.finger;
    this.finger = null;
    if (f?.kind === "pen") this.queue.push({ k: INK_INPUT_LIFT, a: this.next256(), b: 0, c: 0 });
    else if (f?.kind === "pull") this.queue.push({ k: INK_INPUT_LET, a: 0, b: 0, c: this.next256() });
  }
  /** The event for this tick, with what the sim is doing now. */
  next(phase: PluckPhase): InkPayload | null {
    const was = this.phase;
    this.phase = phase;
    if (phase !== was) {
      const f = this.finger;
      // A touch just before the next drop came up starts its line where the finger is now.
      if (phase === "draw" && f?.kind === "early") {
        f.kind = "pen";
        this.pen(f.x, f.y, true);
      } else if (phase !== "drop" && f?.kind === "pull") this.finger = null;
      // What was meant for the drop that is over goes with it.
      if (was === "drop") this.queue = this.queue.filter((e) => e.k !== INK_INPUT_GRAB && e.k !== INK_INPUT_PULL && e.k !== INK_INPUT_LET);
    }
    if (phase === "wait") {
      this.queue = [];
      return null;
    }
    return this.queue.shift() ?? null;
  }
}
