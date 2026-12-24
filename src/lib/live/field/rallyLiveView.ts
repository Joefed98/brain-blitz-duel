/**
 * What a phone draws of Rally live (live server stage 1; docs/live/server-plan.md 2.3): the player's own end at the
 * bottom, and a ball that never jumps when the other player's news arrives late.
 *
 * Near the player's own paddle the ball is drawn at this very moment, where their paddle meets it. Near the other paddle
 * it is drawn as of the last moment that player's inputs are known, so their return is only drawn once it has happened. In
 * between, the drawing slides from one to the other: the ball looks a little slower going away and quicker coming back.
 * Floats are fine here: this only looks at the game.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { FieldPhone } from "./phone";
import { RALLY_LIVE_FACES, RALLY_LIVE_RUN_TICKS, rallyLiveTurn, type RallyLiveState } from "./rallyLive";

export interface RallyLiveView {
  /** Paddle centres and the ball's, px, with this player at the bottom. */
  mine: number;
  theirs: number;
  x: number;
  y: number;
  /** The ball is resting before a serve. */
  resting: boolean;
  /** The settled score (the stored one once the match is over): this player's, then the other's. */
  points: readonly [number, number];
  /** Seconds left, and seconds until the match starts or resumes (0 once it runs). */
  seconds: number;
  count: number;
  /** The other player isn't connected. */
  away: boolean;
}

/** How far behind now the other player's end is drawn, eased so a late message never makes the ball lurch. */
export class RallyLiveCamera {
  private lag = 0;
  constructor(private readonly phone: FieldPhone<RallyLiveState>) {}

  /** `frames`: the phone's `frames(now)`, when the caller already has them. */
  view(now: number, frames: readonly RallyLiveState[] = this.phone.frames(now)): RallyLiveView | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const time = phone.time(now);
    const turn = (s: RallyLiveState): RallyLiveState => (phone.seat === 1 ? rallyLiveTurn(s) : s);
    const last = turn(frames[frames.length - 1]!);
    const target = Math.min(24, Math.max(0, time - Math.max(phone.settled.tick, phone.known[1 - phone.seat] ?? 0)));
    this.lag += (target - this.lag) * (target > this.lag ? 0.2 : 0.02);
    const [near, far] = RALLY_LIVE_FACES;
    /** The moment a state is drawn at. */
    const shownAt = (s: RallyLiveState): number => s.tick + this.lag * Math.min(1, Math.max(0, (near - s.y / 256) / (near - far)));
    let i = frames.length - 1;
    let a = last;
    let b = last;
    while (i > 0 && shownAt(a) > time) {
      b = a;
      a = turn(frames[--i]!);
    }
    const from = shownAt(a);
    const to = shownAt(b);
    // A point between the two states: the ball went back to the middle, so it is drawn at one or the other.
    const share = a === b || a.serveAt !== b.serveAt || to <= from ? 0 : Math.min(1, Math.max(0, (time - from) / (to - from)));
    const mix = (p: number, q: number): number => (p + (q - p) * share) / 256;
    // Once over, the score is the stored result's: the last point ends the match, so no frame follows it.
    const points = phone.done?.result?.points ?? phone.settled.points;
    return {
      mine: last.paddle[0], theirs: last.paddle[1], x: mix(a.x, b.x), y: mix(a.y, b.y), resting: a.serveAt > 0, points: [points[phone.seat]!, points[1 - phone.seat]!],
      seconds: Math.max(0, Math.ceil((RALLY_LIVE_RUN_TICKS - Math.max(0, time)) / TICKS_PER_SECOND)), count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)), away: phone.known[1 - phone.seat] === -1,
    };
  }
}
