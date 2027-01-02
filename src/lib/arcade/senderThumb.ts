/**
 * Return to Sender's thumb on senderRev 3 (1 Jan 2027; docs/arcade-standard/sender.md, "The blink"): turns touches into the sim's
 * inputs so that a blink is never read as a lift, nor a lift as a blink, whatever the phone's frames are doing.
 *
 *  - Every down and every up gets a tick of its own, in the order they happened. Two touches that arrive in one frame are never merged.
 *  - Blink or lift is judged on the touches' own times, not on when a frame got round to them. A thumb back within SENDER_BLINK_MS is
 *    sent as it is, and the sim still has the well open for it. Once it has been off longer, the sim is told so before anything else.
 *  - A phone hands a touch over a little after it happened (a frame or two, more when it is busy), so a lift is only called once a touch
 *    made in time would have arrived: the lateness this phone has lately shown, and a little over.
 *
 * No drawing and no wall clock of its own: the stage passes the time in, so the check runs the same code the phone does.
 */
import { SENDER_BLINK_MS, SENDER_LIFT_GONE, SENDER_LIFT_OFF } from "./senderVolley";

export interface ThumbInput {
  k: number;
  a: number;
  b: number;
  c: number;
}
interface Touch {
  kind: "down" | "up";
  x: number;
  y: number;
  at: number;
}
/** A touch's own time is trusted unless it is nowhere near now (some old browsers count from another start). */
const ODD_MS = 2000;
/** How long past a blink to wait for a touch still on its way: never less than the first, never more than the second (the sim waits 300 ms in all). */
const LEAST_WAIT_MS = 34;
const MOST_WAIT_MS = 90;

export class SenderThumb {
  private queue: Touch[] = [];
  /** Where the thumb is now (null: off), and what the sim was last told. */
  private at: { x: number; y: number } | null = null;
  private down = false;
  /** When the thumb last came off, while the sim may still be waiting for it. */
  private offAt: number | null = null;
  /** How late this phone's touches arrive: the worst lately, easing off as they come in sooner. */
  private lateness = 0;
  /** How long the thumb was off in each return so far, ms (diagnostics alone). */
  readonly offs: number[] = [];

  touch(kind: "down" | "move" | "up", x: number, y: number, at: number, now: number): void {
    const when = Math.abs(now - at) < ODD_MS ? Math.min(at, now) : now;
    this.lateness = Math.max(now - when, this.lateness * 0.97);
    if (kind === "move") {
      // A drag only ever moves the press it belongs to.
      const last = this.queue[this.queue.length - 1];
      if (last?.kind === "down") [last.x, last.y] = [x, y];
      else if (!last && this.at) this.at = { x, y };
      return;
    }
    this.queue.push({ kind, x, y, at: when });
  }

  /** What to tell the sim this tick, or null for nothing new. `waiting`: the sim has a well open with the thumb off it. */
  next(waiting: boolean, now: number): ThumbInput | null {
    const head = this.queue[0];
    if (this.offAt !== null && !this.down) {
      const wait = Math.min(MOST_WAIT_MS, Math.max(LEAST_WAIT_MS, this.lateness * 1.25 + 17));
      const late = head?.kind === "down" ? head.at - this.offAt > SENDER_BLINK_MS : now - this.offAt > SENDER_BLINK_MS + wait;
      if (waiting && late) {
        this.offAt = null;
        return { k: 2, a: SENDER_LIFT_GONE, b: 0, c: 0 };
      }
      if (late) this.offAt = null;
    }
    if (head) {
      this.queue.shift();
      if (head.kind === "up") {
        this.at = null;
        if (!this.down) return null;
        this.down = false;
        this.offAt = head.at;
        return { k: 2, a: SENDER_LIFT_OFF, b: 0, c: 0 };
      }
      if (this.offAt !== null) this.offs.push(head.at - this.offAt);
      this.offAt = null;
      this.down = true;
      this.at = { x: head.x, y: head.y };
    }
    return this.down && this.at ? { k: 1, a: this.at.x, b: this.at.y, c: 0 } : null;
  }
}

/** Whether the blink has been learned on this device (two in one run): until then the first volleys say how. */
const KNOWN = "sender-blink-v1";
export function knowsBlink(): boolean {
  try {
    return window.localStorage.getItem(KNOWN) === "1";
  } catch {
    return true;
  }
}
export function learnedBlink(): void {
  try {
    window.localStorage.setItem(KNOWN, "1");
  } catch {
    /* said again next time */
  }
}
