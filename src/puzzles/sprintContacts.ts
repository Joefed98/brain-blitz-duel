import type { SprintInput, SprintInputKind } from "@/lib/duel/sprint";

/** Press / flick arbitration for sprintRev 3. A tap and a flick both
 * belong to the contact time. A longer plant can be followed by a jump
 * or a dip without lifting. The two halves share one log, even when one
 * hand lifts first. Nothing provisional can trip the runner. */
export const SPRINT_PLANT_MS = 80;
export const SPRINT_FLICK_PX = 14;

type Down = {
  x: number;
  y: number;
  step: SprintInput;
  planted: boolean;
  resolved: boolean;
};

/** Each action is emitted exactly once. Motion in the other direction
 * after take-off is part of the same gesture, not a second swipe. */
export class SprintContacts {
  private hands = new Map<number, Down>();
  private queue: { move: SprintInput; ready: boolean; cancelled?: boolean }[] = [];

  get pending() {
    return this.queue.length > 0;
  }

  private flush() {
    const moves: SprintInput[] = [];
    while (this.queue[0]?.ready) {
      const item = this.queue.shift()!;
      if (!item.cancelled) moves.push(item.move);
    }
    return moves;
  }

  private resolve(contact: Down, kind: SprintInputKind | null) {
    const item = this.queue.find((i) => i.move === contact.step);
    if (!item) return;
    if (kind) item.move.k = kind;
    else item.cancelled = true;
    item.ready = true;
    contact.planted = true;
  }

  down(id: number, x: number, y: number, side: "L" | "R", t: number) {
    const old = this.hands.get(id);
    if (old) this.resolve(old, null);
    const step = { k: side, t };
    this.hands.set(id, { x, y, step, planted: false, resolved: false });
    this.queue.push({ move: step, ready: false });
    return this.flush();
  }

  key(k: SprintInputKind, t: number) {
    this.queue.push({ move: { k, t }, ready: true });
    return this.flush();
  }

  plant(id: number) {
    const hand = this.hands.get(id);
    if (hand && !hand.planted) this.resolve(hand, hand.step.k);
    return this.flush();
  }

  move(id: number, x: number, y: number, t: number, release = false) {
    const hand = this.hands.get(id);
    if (!hand) return [];
    if (release) this.hands.delete(id);
    if (hand.resolved) return [];
    const rise = hand.y - y;
    const flick = Math.abs(rise) >= SPRINT_FLICK_PX && Math.abs(rise) >= Math.abs(hand.x - x);
    if (!hand.planted && t - hand.step.t >= SPRINT_PLANT_MS) this.resolve(hand, hand.step.k);
    if (flick) {
      const k = rise > 0 ? "J" : "D";
      if (!hand.planted) this.resolve(hand, k);
      else this.queue.push({ move: { k, t }, ready: true });
      hand.resolved = true;
    } else if (release && !hand.planted) this.resolve(hand, hand.step.k);
    return this.flush();
  }

  cancel(id: number) {
    const hand = this.hands.get(id);
    if (hand && !hand.planted) this.resolve(hand, null);
    this.hands.delete(id);
    return this.flush();
  }
}
