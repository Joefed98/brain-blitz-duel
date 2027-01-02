/**
 * What a phone draws of Rally live (live server stage 1; docs/live/server-plan.md 2.3): the player's own end at the
 * bottom, and a ball that never jumps when the other player's news arrives late.
 *
 * Near the player's own paddle the ball is drawn at this very moment, where their paddle meets it. Near the other paddle
 * it is drawn as of the last moment that player's inputs are known, so their return is only drawn once it has happened. In
 * between, the drawing slides from one to the other: the ball looks a little slower going away and quicker coming back.
 * Someone watching sees both ends as last known. Floats are fine here: this only looks at the game.
 *
 * The other paddle is drawn at the same moment as the ball beside it, so it is where it was when it hit, and then eased
 * (`PADDLE_EASE_MS`): a tap that moves it across the court in one tick is seen as a quick slide. Late news can still move
 * the ball's place: it then goes there at no more than `CATCH_UP` times its own speed. A point is drawn once the server's own
 * score has it: until then the ball runs on past the paddle and out of the court, and if it was returned after all it comes back
 * from there.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "../../field/phone";
import { RALLY_LIVE_BALL_R, RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W, RALLY_LIVE_WALL, rallyLiveTurn, type RallyLiveState } from "./game";
import { RALLY_LIVE_TUNING, type RallyLiveTuning } from "./tuning";

export interface RallyLiveView {
  /** Paddle centres and the ball's, px, with this player at the bottom. */
  mine: number;
  theirs: number;
  x: number;
  y: number;
  /** The ball is resting before a serve, and how much of that rest is left, 1 to 0. */
  resting: boolean;
  rest: number;
  /** It is out of the court and the server hasn't counted the point yet, or the match is over: draw no ball. */
  gone: boolean;
  /** Travelling away from this player, and its sideways way (-1, 0, 1). */
  leaving: boolean;
  way: number;
  /** Its own speed there, px a second. */
  speed: number;
  /** Returns so far in this rally, by where the ball is drawn. */
  rally: number;
  /** Returns in the match: this player's to this very moment, the other's as far as they are drawn. */
  returns: readonly [number, number];
  /** Points on both sides of the drawn moment: it changes when a new ball starts. */
  ball: number;
  /** How far behind now the other end is drawn, ms. */
  behindMs: number;
  /** The settled score (the stored one once the match is over): this player's, then the other's. */
  points: readonly [number, number];
  /** Seconds played past the time, in a decider's extra time (0 before it). */
  extra: number;
  /** Seconds left (0 in a decider's extra time), and seconds until the match starts or resumes (0 once it runs). */
  seconds: number;
  count: number;
  /** The other player isn't connected. */
  away: boolean;
}

/** The other paddle's easing: after this long it has gone two thirds of the way to where it should be. */
export const PADDLE_EASE_MS = 22;
/** The fastest it is drawn, px a second: across the court in a fifth of a second, however late the news. */
export const PADDLE_TOP_SPEED = 2_100;
/** The most a drawn ball moves, in its own speeds. */
export const CATCH_UP = 1.9;
/** Past the court's end by this much a ball is out of sight; and the least room beside it. */
const OUT = 14;
const EDGE = RALLY_LIVE_WALL + RALLY_LIVE_BALL_R;

export class RallyLiveCamera {
  private was: { now: number; theirs: number; x: number; y: number; vx: number; vy: number; speed: number; free: boolean; ball: number } | null = null;
  private readonly lag: FieldLag<RallyLiveState>;
  constructor(private readonly phone: FieldPhone<RallyLiveState>, private readonly tuning: RallyLiveTuning = RALLY_LIVE_TUNING) {
    // Someone watching follows whichever player's news is older.
    this.lag = new FieldLag(phone, (p) => (p.seat >= 0 ? 1 - p.seat : (p.known[0] ?? 0) <= (p.known[1] ?? 0) ? 0 : 1));
  }

  /** `frames`: the phone's `frames(now)`, when the caller already has them. */
  view(now: number, frames: readonly RallyLiveState[] = this.phone.frames(now)): RallyLiveView | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const time = phone.time(now);
    const turn = (s: RallyLiveState): RallyLiveState => (phone.seat === 1 ? rallyLiveTurn(s) : s);
    const last = turn(frames[frames.length - 1]!);
    const lag = this.lag.lag(now);
    const me = Math.max(0, phone.seat);
    const [near, far] = RALLY_LIVE_FACES;
    /** The moment a state is drawn at. */
    const shownAt = (s: RallyLiveState): number => s.tick + lag * (phone.seat < 0 ? 1 : Math.min(1, Math.max(0, (near - s.y / 256) / (near - far))));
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
    // A point the server hasn't counted: the ball is still the one before it.
    const early = a.points[0] + a.points[1] > points[0]! + points[1]!;
    const ball = Math.min(a.points[0] + a.points[1], points[0]! + points[1]!);
    const resting = a.serveAt > 0 && !early;
    // The rival's paddle, at the moment the ball is drawn at their end.
    const back = time - lag;
    let j = frames.length - 1;
    while (j > 0 && frames[j]!.tick > back) j--;
    const [p, q] = [turn(frames[j]!), turn(frames[Math.min(frames.length - 1, j + 1)]!)];
    let theirs = p.paddle[1] + (q.paddle[1] - p.paddle[1]) * Math.min(1, Math.max(0, back - p.tick));
    let [x, y] = [mix(a.x, b.x), mix(a.y, b.y)];
    const { was } = this;
    let { vx, vy, speed } = a;
    if (was && now > was.now) {
      const ms = now - was.now;
      const [slide, reach] = [(theirs - was.theirs) * (1 - Math.exp(-ms / PADDLE_EASE_MS)), (PADDLE_TOP_SPEED * ms) / 1000];
      theirs = was.theirs + Math.max(-reach, Math.min(reach, slide));
      const step = (ms * TICKS_PER_SECOND) / 256_000;
      if (early) {
        ({ vx, vy, speed } = was);
        [x, y] = [Math.min(RALLY_LIVE_W - EDGE, Math.max(EDGE, was.x + vx * step)), Math.min(RALLY_LIVE_H + OUT, Math.max(-OUT, was.y + vy * step))];
      } else if (was.free && !resting && was.ball === ball) {
        const far = Math.hypot(x - was.x, y - was.y);
        const most = 1 + CATCH_UP * a.speed * step;
        if (far > most) [x, y] = [was.x + ((x - was.x) * most) / far, was.y + ((y - was.y) * most) / far];
      }
    }
    if (!was || now > was.now) this.was = { now, theirs, x, y, vx, vy, speed, free: !resting, ball };
    const gone = phone.phase === "done" || y <= -OUT || y >= RALLY_LIVE_H + OUT;
    const over = Math.max(0, time) / TICKS_PER_SECOND - this.tuning.seconds;
    return {
      mine: last.paddle[0], theirs, x, y, resting, rest: resting ? Math.min(1, Math.max(0, (a.serveAt - time) / this.tuning.serveTicks)) : 0, gone,
      leaving: vy < 0, way: Math.sign(vx), speed: (speed * TICKS_PER_SECOND) / 256, rally: a.rally, returns: [last.returns[0], a.returns[1]], ball, behindMs: (lag * 1000) / TICKS_PER_SECOND, points: [points[me]!, points[1 - me]!],
      extra: phone.setup.decider ? Math.max(0, Math.ceil(over)) : 0, seconds: Math.max(0, Math.ceil(-over)), count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)), away: phone.known[1 - me] === -1,
    };
  }
}
