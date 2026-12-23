/**
 * Cue Ball's one cue action (poolRev 9, 23 Dec 2026, docs/gameplay/games/pool.md; input mapping and camera state only: the
 * sim, the table and the input log are poolRev 8's). Pure arithmetic with no DOM and no three.js, so pool-v9-check drives
 * exactly what the stage does.
 *
 *  - PoolAimDrag: a sideways drag behind the white, or a drag round it from above, turned into a change of the aim.
 *  - PoolCueHand: the cue in the hand. Pull it back (the length is the power), push it through; the shot goes on the tick
 *    the tip reaches the white.
 *  - PoolCamera: 0 behind the white, 1 above the table, and the moves between them.
 */

/** Every figure here is a Trial value, for Joe's tuning (px are the phone's own, CSS px). */
export const POOL9_TRIAL = {
  /** The aim turned by a pixel of drag (degrees): `slowDeg` up to `slowPxS`, `fastDeg` from `fastPxS`, blended between. */
  slowDeg: 0.03,
  fastDeg: 0.3,
  slowPxS: 40,
  fastPxS: 400,
  /** The drag's speed is read over this long (ms). It sets only how fine the drag is; the aim itself is never smoothed. */
  speedMs: 60,
  /** A full pull (px), the same in both views; at least `pullLeast` where the screen's edge leaves less room than that. */
  pullPx: 90,
  pullLeast: 48,
  /** A pull under this share of full is no shot. */
  pullMin: 0.04,
  /** A cue eased forward and held still this long (ms, within `restPx`) is a new, softer power, not a push. */
  restMs: 120,
  restPx: 2,
  /** A push let go on the move carries the cue on through: at least this fast (px/s) and at least this share of the pull done. */
  carryPxS: 250,
  carryDone: 0.4,
  /** Taking hold: this near the cue's line (px each side). Moving this far (px) more across than back turns the aim instead. */
  gripPx: 30,
  gripTurnPx: 6,
  /** A tap: under this much movement (px) and this quick (ms). */
  tapPx: 7,
  tapMs: 300,
  /** The camera's moves (ms): the lift after the strike, the return, the button's rise or drop, the swing to a tapped spot. */
  liftMs: 350,
  returnMs: 450,
  riseMs: 450,
  swingMs: 220,
  /** A pinch this much closer (or wider) than it began goes all the way from one view to the other. */
  pinchFull: 0.45,
} as const;

const T = POOL9_TRIAL;
const RAD = Math.PI / 180;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const poolWrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};

/** How far a drag at this speed (px/s) is from fine (0) to fast (1). */
export const poolDragPace = (pxPerS: number): number => clamp01((Math.abs(pxPerS) - T.slowPxS) / (T.fastPxS - T.slowPxS));
/** The aim (radians) a pixel of drag turns at this speed. */
export const poolAimPerPx = (pxPerS: number): number => (T.slowDeg + (T.fastDeg - T.slowDeg) * poolDragPace(pxPerS)) * RAD;

/* ================================== The aim ================================== */

/** One drag's turn of the aim. Positions in px, times in ms. */
export class PoolAimDrag {
  private readonly seen: { at: number; d: number }[] = [];
  private run = 0;

  /** The drag's speed (px/s) over the last moments, `d` px of travel just added. */
  private pace(d: number, at: number): number {
    this.run += Math.abs(d);
    this.seen.push({ at, d: this.run });
    while (this.seen.length > 2 && at - this.seen[1]!.at >= T.speedMs) this.seen.shift();
    const first = this.seen[0]!;
    // The clock's own grain (some phones round a touch's time) never reads as an endless speed.
    return ((this.run - first.d) / Math.max(8, at - first.at)) * 1000;
  }

  constructor(at: number) {
    this.seen.push({ at, d: 0 });
  }

  /** Behind the white: `dx` px to the right turns the shot right (radians, clockwise from above). Up and down never aim. */
  behind(dx: number, at: number): number {
    return dx * poolAimPerPx(this.pace(dx, at));
  }

  /**
   * From above: the finger's own turn round the white (`turn`, radians) at `dist` px from it. A quick drag turns the cue
   * with the finger, finer the further out (`FINE_FROM` px and beyond, as poolRev 8's); a slow one is as fine as behind.
   */
  above(turn: number, dist: number, at: number): number {
    const across = turn * dist;
    const pace = poolDragPace(this.pace(across, at));
    const quick = turn * Math.max(FINE_MIN, Math.min(1, FINE_FROM / Math.max(1, dist)));
    const fine = Math.sign(turn) * Math.min(Math.abs(quick), Math.abs(across) * T.slowDeg * RAD);
    return fine + (quick - fine) * pace;
  }
}
const FINE_FROM = 110;
const FINE_MIN = 0.3;

/* ================================== The cue ================================== */

/** What the views draw of the cue in the hand: how far back the tip is (0 at the white) and the power it is set to. */
export interface PoolPull {
  back: number;
  power: number;
}

/** The cue from taking hold of it to the strike. Lengths in px along the cue, back from the white positive. */
export class PoolCueHand {
  /** Full power's length for this pull (px): POOL9_TRIAL.pullPx, less only where the screen's edge is nearer. */
  readonly full: number;
  private anchor: number;
  private at: number;
  private backPx = 0;
  /** The pull the push started from: the power. */
  private set = 0;
  private restAt: number;
  private restPx = 0;
  private readonly seen: { at: number; px: number }[] = [];
  /** The hand let go on the push: the cue runs on at this speed (px a tick). */
  private carry = 0;
  /** True once the shot has gone, or the cue was let go. */
  done = false;

  constructor(along: number, at: number, room: number = Infinity) {
    this.full = Math.max(T.pullLeast, Math.min(T.pullPx, room));
    this.anchor = along;
    this.at = at;
    this.restAt = at;
    this.seen.push({ at, px: 0 });
  }

  get pull(): PoolPull {
    return { back: this.backPx / this.full, power: this.set / this.full };
  }
  get carrying(): boolean {
    return this.carry > 0;
  }
  /** How far back it has been set (px): a stage tells a pull from a turn by it. */
  get length(): number {
    return this.set;
  }

  /** The hand at `along` px (back positive). Returns the power (0…1) when the tip has just reached the white, else null. */
  move(along: number, at: number): number | null {
    if (this.done || this.carry) return null;
    // The hand may run on past full: the cue stays at full, and comes forward from the first pixel back.
    if (along - this.anchor > this.full) this.anchor = along - this.full;
    const px = Math.max(0, along - this.anchor);
    this.at = at;
    this.see(px, at);
    this.backPx = px;
    if (px >= this.set) this.settle(px, at);
    else if (Math.abs(px - this.restPx) > T.restPx) {
      this.restPx = px;
      this.restAt = at;
    } else this.rest(at);
    if (px <= 0 && this.set / this.full >= T.pullMin) {
      this.done = true;
      return this.set / this.full;
    }
    return null;
  }

  private see(px: number, at: number): void {
    this.seen.push({ at, px });
    while (this.seen.length > 2 && at - this.seen[1]!.at >= T.speedMs) this.seen.shift();
  }
  private settle(px: number, at: number): void {
    this.set = px;
    this.restPx = px;
    this.restAt = at;
  }
  /** Held still, eased forward: that is the power now. */
  private rest(at: number): void {
    if (at - this.restAt >= T.restMs && this.backPx < this.set) this.settle(this.backPx, at);
  }

  /** A sim tick (the clock in ms, so a cue held still is read though no finger moves). Returns the power on the strike. */
  tick(at: number): number | null {
    if (this.done) return null;
    if (!this.carry) {
      // A cue held still sends no touches: noted here, so the push after it is timed from its own start.
      this.see(this.backPx, at);
      this.rest(at);
      return null;
    }
    this.backPx = Math.max(0, this.backPx - this.carry);
    if (this.backPx > 0) return null;
    this.done = true;
    return this.set / this.full;
  }

  /** The hand lets go: a push on the move carries on through; anything else puts the cue down (no shot). */
  release(at: number): void {
    if (this.done || this.carry) return;
    const first = this.seen[0]!;
    const speed = at - this.at < T.speedMs * 1.5 ? ((first.px - this.backPx) / Math.max(8, at - first.at)) * 1000 : 0;
    const pushed = this.set > 0 ? 1 - this.backPx / this.set : 0;
    if (this.set / this.full >= T.pullMin && speed >= T.carryPxS && pushed >= T.carryDone) this.carry = speed / 60;
    else this.cancel();
  }

  /** Put down with no shot (a second finger, a lost touch, the time). */
  cancel(): void {
    this.done = true;
    this.carry = 0;
    this.backPx = 0;
    this.set = 0;
  }
}

/* ================================= The camera ================================= */

/** Where the camera is: 0 behind the white, 1 above the table. Times in ms; display and touch mapping only, never logged. */
export class PoolCamera {
  /** Whether the view behind the white can be drawn here (the 3D view is up). Without it the table is always seen from above. */
  behindOk = false;
  private from = 0;
  private to = 0;
  private start = -1e9;
  private ms = 1;
  private pinched: { from: number; k: number } | null = null;
  private rolling = false;

  k(now: number): number {
    if (!this.behindOk) return 1;
    if (this.pinched) return this.pinched.k;
    return this.from + (this.to - this.from) * ease((now - this.start) / this.ms);
  }
  /** The view being aimed in: the one the camera is in or on its way to. */
  above(): boolean {
    return !this.behindOk || (this.pinched ? this.pinched.k >= 0.5 : this.to >= 0.5);
  }
  moving(now: number): boolean {
    return this.behindOk && (this.pinched !== null || now - this.start < this.ms);
  }
  private go(to: number, ms: number, now: number): void {
    this.from = this.k(now);
    this.to = to;
    this.start = now;
    this.ms = ms;
    this.pinched = null;
  }
  /** A new run: behind the white at once. */
  reset(): void {
    this.from = this.to = 0;
    this.start = -1e9;
    this.pinched = null;
    this.rolling = false;
  }
  /** The table's state each frame: the strike lifts the camera, the balls at rest bring it back behind the white. */
  follow(rolling: boolean, now: number): void {
    if (rolling === this.rolling) return;
    this.rolling = rolling;
    this.go(rolling ? 1 : 0, rolling ? T.liftMs : T.returnMs, now);
  }
  /** The button (or V): to the other view. Not while the balls roll. */
  toggle(now: number): void {
    if (this.rolling || !this.behindOk) return;
    this.go(this.above() ? 0 : 1, T.riseMs, now);
  }
  /** Two fingers: `ratio` is their distance apart over what it was when the second landed. In rises, out comes down. */
  pinch(ratio: number, now: number): void {
    if (this.rolling || !this.behindOk) return;
    const from = this.pinched?.from ?? this.k(now);
    const by = ratio < 1 ? (1 - ratio) / T.pinchFull : -(ratio - 1) / (T.pinchFull / (1 - T.pinchFull));
    this.pinched = { from, k: clamp01(from + by) };
  }
  /** The fingers lift: on to whichever view the pinch was heading for. */
  pinchEnd(now: number): void {
    const p = this.pinched;
    if (!p) return;
    const went = p.k - p.from;
    const to = Math.abs(went) < 0.12 ? (p.from >= 0.5 ? 1 : 0) : went > 0 ? 1 : 0;
    this.go(to, Math.max(120, T.riseMs * Math.abs(to - p.k)), now);
  }
}
