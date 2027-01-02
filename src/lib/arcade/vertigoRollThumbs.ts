/**
 * Vertigo's thumbs on the rolling race (vertigoRev 4, 31 Dec 2026): touches read into the one input the sim takes, a push held
 * left or right, a hop and a spin. Phone only, never the sim; no browser types, so vertigo-roll-check plays through this reader.
 *
 *  - The thumb down longest pushes the ball: how far it is from where it landed is how hard, all the way at `full` px. Slid
 *    past that, the place it is measured from follows it, so coming back is felt at once.
 *  - Another thumb landing hops, the moment it lands. A lone quick tap hops as it lifts.
 *  - In the air a quick swipe spins the ball: up runs it on, down makes it bite, left or right hooks it that way. Either thumb,
 *    once a hop. The steering thumb's swipe is a spin and nothing else: the push stays as it was until the ball is down, and is
 *    measured afresh from there.
 */
export const VR_THUMB = {
  /** Trial: px from where the thumb landed for the whole push, and the little that is no push at all. */
  full: 58,
  dead: 4,
  /** Trial: a swipe goes this far (px) within this long (ms). */
  swipePx: 24,
  swipeMs: 150,
  /** A touch that moves less than this (px) and lifts within this long (ms) is a tap. */
  tapPx: 12,
  tapMs: 240,
  /** A swipe made just before the ball leaves the ground still counts (ticks). */
  early: 7,
  thumbs: 2,
} as const;

export type VrSpinAsk = 0 | 1 | 2 | 3 | 4;
export interface VrAsked {
  /** The push held, −100 to 100. */
  push: number;
  hop: boolean;
  spin: VrSpinAsk;
  /** How many more ticks the spin is kept for. */
  keep: number;
}
export const vrAsked = (): VrAsked => ({ push: 0, hop: false, spin: 0, keep: 0 });

interface Thumb { id: number; x0: number; y0: number; x: number; y: number; at: number; moved: number; hopped: boolean; swiped: boolean; path: { x: number; y: number; t: number }[] }

/** The push for a thumb this far (px) from where it is measured. */
export function vrPush(dx: number): number {
  const a = Math.abs(dx);
  if (!(a > VR_THUMB.dead)) return 0;
  return (dx < 0 ? -1 : 1) * Math.round(Math.min(1, (a - VR_THUMB.dead) / (VR_THUMB.full - VR_THUMB.dead)) * 50) * 2;
}
/** The spin a swipe of (dx, dy) px asks for: 1 forward, 2 back, 3 left, 4 right. */
export const vrSwipe = (dx: number, dy: number): VrSpinAsk => (Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 2) : dx < 0 ? 3 : 4);

export class VrThumbs {
  private readonly thumbs: Thumb[] = [];
  private air = false;
  private frozen = false;
  constructor(private readonly asked: VrAsked) {}

  /** Whether a thumb is down that pushes. */
  get steering(): boolean {
    return this.thumbs.length > 0;
  }

  /** The steering thumb's push from here on is measured from where it is now, as if it had `push` already. */
  private anchor(q: Thumb, push = 0): void {
    q.x0 = q.x - (push ? Math.sign(push) * (VR_THUMB.dead + (Math.abs(push) / 100) * (VR_THUMB.full - VR_THUMB.dead)) : 0);
  }

  /** A touch lands (px, ms). Returns whether it is followed. */
  down(id: number, x: number, y: number, t: number): boolean {
    if (this.thumbs.length >= VR_THUMB.thumbs || this.thumbs.some((q) => q.id === id)) return false;
    const second = this.thumbs.length > 0 && !this.air;
    if (second) this.asked.hop = true;
    this.thumbs.push({ id, x0: x, y0: y, x, y, at: t, moved: 0, hopped: second, swiped: false, path: [{ x, y, t }] });
    return true;
  }

  move(id: number, x: number, y: number, t: number): void {
    const q = this.thumbs.find((p) => p.id === id);
    if (!q) return;
    q.x = x; q.y = y;
    q.moved = Math.max(q.moved, Math.hypot(x - q.path[0]!.x, y - q.path[0]!.y), Math.abs(x - q.x0));
    const from = t - VR_THUMB.swipeMs, lead = q === this.thumbs[0];
    while (q.path.length > 1 && q.path[0]!.t < from) q.path.shift();
    q.path.push({ x, y, t });
    if (!q.swiped && (this.air || q.hopped)) {
      const a = q.path.find((p) => Math.hypot(x - p.x, y - p.y) >= VR_THUMB.swipePx && p.t >= from);
      if (a) {
        q.swiped = true;
        this.asked.spin = vrSwipe(x - a.x, y - a.y);
        this.asked.keep = VR_THUMB.early;
        if (lead) this.frozen = true;
        return;
      }
    }
    if (!lead || this.frozen) return;
    const d = x - q.x0;
    if (Math.abs(d) > VR_THUMB.full) q.x0 = x - Math.sign(d) * VR_THUMB.full;
    this.asked.push = vrPush(x - q.x0);
  }

  /** A touch ends; `cancelled` when the phone took it (never a tap). */
  up(id: number, t: number, cancelled = false): void {
    const i = this.thumbs.findIndex((p) => p.id === id);
    if (i < 0) return;
    const [q] = this.thumbs.splice(i, 1);
    if (!cancelled && !q!.hopped && !q!.swiped && q!.moved < VR_THUMB.tapPx && t - q!.at < VR_THUMB.tapMs) this.asked.hop = true;
    if (i > 0) return;
    // The one left takes over the steering from where it is.
    this.frozen = false;
    this.asked.push = 0;
    if (this.thumbs[0]) this.anchor(this.thumbs[0]);
  }

  /** Told every tick whether the ball is in the air: a swipe is only what is made there, and the push starts afresh as it lands. */
  tick(air: boolean): void {
    if (air !== this.air) {
      this.air = air;
      for (const q of this.thumbs) {
        const last = q.path[q.path.length - 1]!, swiped = q.swiped;
        if (air) q.path = [last];
        else { q.swiped = false; q.hopped = false; if (this.frozen && q === this.thumbs[0]) { this.anchor(q); this.asked.push = 0; } }
        // A thumb that was down as it left, or swiped in the air, is no tap; one that touched just before the landing still is.
        if (air || swiped) q.at = -1e9;
      }
      if (!air) this.frozen = false;
    }
  }

  /** Every touch let go, with nothing asked (the run is over). */
  clear(): void {
    this.thumbs.length = 0;
    this.frozen = false;
    Object.assign(this.asked, vrAsked());
  }
}

/** One tick's input from what is asked: sent only when it says something new. `sent`: the push the sim has. */
export function vrTake(asked: VrAsked, sent: { push: number }, s: { air: number; spin: number; phase: number }): { a: number; b: number; c: number } | null {
  const b = asked.hop ? 1 : 0;
  let c: number = 0;
  asked.hop = false;
  if (asked.spin) {
    if ((s.air && !s.spin) || (b && !s.air)) { c = asked.spin; asked.spin = 0; }
    else if (--asked.keep <= 0 || (s.air && s.spin)) asked.spin = 0;
  }
  const a = Math.max(-100, Math.min(100, Math.round(asked.push)));
  if (a === sent.push && !b && !c) return null;
  sent.push = a;
  return { a, b, c };
}
