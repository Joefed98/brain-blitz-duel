/**
 * A rival's run as samples in time, and where they are at any moment of it: a curve through the samples, asked once a frame, so
 * the ghost moves with every frame and never in steps. Pure.
 */
import { RIVAL_SAMPLE_MS, type RivalRules, type RivalSample } from "./rules";

/** Where a ghost is drawn: its three coordinates, and how fast it is going along each (a second). */
export interface RivalView {
  at: readonly [number, number, number];
  vel: readonly [number, number, number];
  /** The last known third coordinate as it was sent, never between two: Grappler's ring in hand (reads.ts). */
  held: number;
}
type V3 = [number, number, number];

/** The last sample at or before `ms` (-1: none). */
export function indexAt(list: readonly RivalSample[], ms: number): number {
  let lo = 0, hi = list.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (list[m]![0] <= ms) lo = m + 1;
    else hi = m;
  }
  return lo - 1;
}

/** Too far between two samples to have been run: a restart. A longer wait between them (packets lost) allows a longer way. */
export function isJump(a: RivalSample, b: RivalSample, snap: number): boolean {
  const most = snap * Math.max(1, (b[0] - a[0]) / RIVAL_SAMPLE_MS / 2);
  return Math.abs(b[1] - a[1]) > most || Math.abs(b[2] - a[2]) > most || Math.abs(b[3] - a[3]) > most;
}

/** The place at `ms`: on a curve through the samples either side; held before the first, after the last and up to a jump. */
export function placeAt(list: readonly RivalSample[], ms: number, snap: number): V3 | null {
  if (!list.length) return null;
  const i = indexAt(list, ms);
  const p = list[Math.max(0, i)]!, q = list[i + 1];
  if (i < 0 || !q || isJump(p, q, snap)) return [p[1], p[2], p[3]];
  const before = list[i - 1], after = list[i + 2], dt = q[0] - p[0], k = (ms - p[0]) / dt;
  const a = before && !isJump(before, p, snap) ? before : null, b = after && !isJump(q, after, snap) ? after : null;
  const k2 = k * k, k3 = k2 * k;
  return [1, 2, 3].map((n) => {
    const y0 = p[n]!, y1 = q[n]!, line = (y1 - y0) / dt;
    const m0 = a ? (y1 - a[n]!) / (q[0] - a[0]) : line, m1 = b ? (b[n]! - y0) / (b[0] - p[0]) : line;
    return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * dt * m0 + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * dt * m1;
  }) as V3;
}

/** How long a speed is measured over (ms). */
const SPAN = 800;

/** When the run last jumped before `ms`, or when it began. */
function smoothSince(list: readonly RivalSample[], ms: number, snap: number): number {
  let i = indexAt(list, ms);
  while (i > 0 && ms - list[i]![0] < SPAN && !isJump(list[i - 1]!, list[i]!, snap)) i--;
  return list[Math.max(0, i)]![0];
}

/** The place at `ms` and the speed it is moving at, measured over the last frame or three. */
export function viewAt(list: readonly RivalSample[], ms: number, rules: RivalRules): RivalView | null {
  const at = placeAt(list, ms, rules.snap);
  if (!at) return null;
  const from = Math.max(ms - 50, smoothSince(list, ms, rules.snap));
  const was = ms - from >= 1 ? placeAt(list, from, rules.snap)! : at;
  const per = ms - from >= 1 ? 1000 / (ms - from) : 0;
  return { at, held: list[Math.max(0, indexAt(list, ms))]![3], vel: [(at[0] - was[0]) * per, (at[1] - was[1]) * per, (at[2] - was[2]) * per] };
}

/** The steady speed along the course's own coordinate at `ms` (a ms), eased in again after a jump so that nothing leaps. */
function pace(list: readonly RivalSample[], ms: number, rules: RivalRules): number {
  if (rules.lead === null) return 0;
  const from = Math.max(ms - SPAN, smoothSince(list, ms, rules.snap)), span = ms - from;
  if (span < 1) return 0;
  const a = placeAt(list, from, rules.snap)!, b = placeAt(list, ms, rules.snap)!;
  return ((b[rules.lead] - a[rules.lead]) / span) * Math.min(1, span / SPAN);
}

/**
 * A live rival: samples come in batches, a little late. They are played `delay` behind, so there is always a next sample to move
 * to, and drawn forward by their own steady speed on a course that allows it (rules.lead). A batch that is late itself is run on
 * from the last speed for a moment; whatever that got wrong is let out over a few frames, never in one.
 */
export class LiveRival {
  private list: RivalSample[] = [];
  private owed: V3 = [0, 0, 0];
  private owedAt = 0;
  constructor(private readonly rules: RivalRules, private readonly delay: number) {}

  get samples(): readonly RivalSample[] {
    return this.list;
  }

  /** New samples at the moment `now` (ms of the round); ones already had, or from before them, are left out. */
  hear(batch: readonly RivalSample[], now: number): void {
    const last = this.list[this.list.length - 1];
    const fresh = batch.filter((s) => !last || s[0] > last[0]);
    if (!fresh.length) return;
    const was = last ? this.view(now) : null;
    this.list = [...this.list, ...fresh];
    const is = was ? this.raw(now) : null;
    this.owed = [0, 0, 0];
    this.owedAt = now;
    if (!was || !is) return;
    const gap = was.at.map((v, i) => v - is.at[i]!) as V3;
    // A restart between what was drawn and what is now known is drawn as one; anything else is let out smoothly.
    const from = Math.max(0, Math.min(indexAt(this.list, last![0]), indexAt(this.list, now - this.delay))), to = Math.min(this.list.length - 1, indexAt(this.list, now - this.delay) + 1);
    for (let i = from + 1; i <= to; i++) if (isJump(this.list[i - 1]!, this.list[i]!, this.rules.snap)) return;
    this.owed = gap;
  }

  private raw(now: number): RivalView | null {
    const last = this.list[this.list.length - 1];
    if (!last) return null;
    const ms = now - this.delay, on = Math.min(ms, last[0]), v = viewAt(this.list, on, this.rules)!;
    const { lead } = this.rules;
    const late = ms - on, at = [...v.at] as V3;
    if (lead === null) {
      // A course that winds: on the way it was going, less and less.
      if (late > 0) v.vel.forEach((s, i) => void (at[i]! += (s / 1000) * DRIFT * (1 - Math.exp(-late / DRIFT))));
      return { ...v, at };
    }
    const run = late <= RUN_ON ? late : RUN_ON + RUN_ON * (1 - Math.exp((RUN_ON - late) / RUN_ON));
    at[lead] += pace(this.list, on, this.rules) * (run + Math.max(0, Math.min(this.delay, now - this.list[0]![0])));
    return { ...v, at };
  }

  view(now: number): RivalView | null {
    const v = this.raw(now);
    if (!v) return null;
    const k = Math.exp(-Math.max(0, now - this.owedAt) / SETTLE);
    if (k < 0.002) return v;
    return { ...v, at: v.at.map((a, i) => a + this.owed[i]! * k) as V3 };
  }
}
/** A late batch is run on at full speed for this long, then slower and slower (twice as far at most); off a winding course's line
 * for no more than a moment. A correction is let out at this pace (all ms). */
const RUN_ON = 600;
const DRIFT = 220;
const SETTLE = 320;
