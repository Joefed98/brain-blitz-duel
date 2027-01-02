/**
 * What a phone draws of Puck Rush live (docs/live/server-plan.md 2.3): the player's own end at the bottom, their stick
 * under their thumb at once, and a puck that doesn't jump when the other player's news arrives late.
 *
 * In the player's own half nobody else can touch the puck, so there it is drawn at this very moment. In the other half it
 * is drawn, with the other player's stick, as of the last moment that player's thumb is known, so their strike is only
 * drawn once it has happened. Between the two the puck falls behind and catches up at set rates (tuning.ts): it looks a
 * little slower going away, and quicker coming back. Someone watching sees it all as last known. Floats are fine here: this only looks at the game.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { PR_U } from "@/lib/arcade/puckrush";
import { FieldLag, type FieldPhone } from "../../field/phone";
import { PUCK_RUSH_LIVE_PLAY, puckRushLiveTurn, type PuckRushLiveState } from "./game";
import { PUCK_RUSH_LIVE_DRAWING as D, PUCK_RUSH_LIVE_TUNING, type PuckRushLiveTuning } from "./tuning";

export interface PuckRushLiveView {
  /** Table units, this player's end at the bottom: their stick, the other's (turned to this side) and the puck. */
  mine: { x: number; y: number };
  theirs: { x: number; y: number };
  puck: { x: number; y: number };
  /** Their own stick's last move, the sim's units a tick. */
  move: { x: number; y: number };
  /** The state the puck is drawn from (this player's side up): its phase, hits and rails, for the picture and the sounds. */
  state: PuckRushLiveState;
  /** The match as this phone has it at this very moment, for what the player's own thumb has just done (theirs: as last known). */
  latest: PuckRushLiveState;
  /** The settled score (the stored one once the match is over): this player's, then the other's. */
  points: readonly [number, number];
  /** Seconds left (0 in a decider's extra time), how far into extra time it is (0: not in it), and seconds until the match starts or resumes (0 once it runs). */
  seconds: number;
  extra: number;
  count: number;
  /** Seconds before a held puck is given away, once it is close; and whether this player is the one holding it. */
  hold: number | null;
  holding: boolean;
  /** The other player isn't connected. */
  away: boolean;
  /** How late the other player's stick is drawn, ms. */
  behindMs: number;
}

export class PuckRushLiveCamera {
  private readonly lag: FieldLag<PuckRushLiveState>;
  /** How late the puck is drawn, ticks. */
  behind = 0;
  private last: { now: number; y: number } | null = null;
  constructor(private readonly phone: FieldPhone<PuckRushLiveState>, private readonly tuning: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING) {
    // Someone watching follows whichever player's news is older.
    this.lag = new FieldLag(phone, (p) => (p.seat >= 0 ? 1 - p.seat : (p.known[0] ?? 0) <= (p.known[1] ?? 0) ? 0 : 1));
  }

  /** `frames`: the phone's `frames(now)`, when the caller already has them. */
  view(now: number, frames: readonly PuckRushLiveState[] = this.phone.frames(now)): PuckRushLiveView | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const time = phone.time(now);
    const watching = phone.seat < 0;
    const me = Math.max(0, phone.seat);
    const turn = (s: PuckRushLiveState): PuckRushLiveState => (phone.seat === 1 ? puckRushLiveTurn(s) : s);
    /** The two states either side of a moment, and how far between them it is. */
    const at = (moment: number): [PuckRushLiveState, PuckRushLiveState, number] => {
      let i = frames.length - 1;
      while (i > 0 && frames[i]!.tick > moment) i--;
      const a = turn(frames[i]!);
      const b = i + 1 < frames.length ? turn(frames[i + 1]!) : a;
      return [a, b, a === b ? 0 : Math.min(1, Math.max(0, moment - a.tick))];
    };
    const mix = (p: number, q: number, share: number): number => (p + (q - p) * share) / PR_U;

    /** How late the other player's news is. */
    const news = this.lag.lag(now);
    const dt = this.last ? Math.min(12, Math.max(0, ((now - this.last.now) * TICKS_PER_SECOND) / 1000)) : 0;
    const y = this.last?.y ?? 0;
    const target = news * Math.min(1, Math.max(0, (y - D.from) / (D.to - D.from)));
    this.behind = watching ? news : this.behind + Math.max(-D.catchUp * dt, Math.min(D.slow * dt, target - this.behind));

    const [a, b, share] = at(time - this.behind);
    // A new puck drops onto its spot: it is drawn at one place or the other, never between.
    const whole = a.phase === b.phase || b.phase === PUCK_RUSH_LIVE_PLAY ? share : 0;
    const puck = { x: mix(a.x, b.x, whole), y: mix(a.y, b.y, whole) };
    this.last = { now, y: puck.y };
    const [c, d, part] = at(time - news);
    const latest = turn(frames[frames.length - 1]!);
    const mine = latest.sticks[0];
    // Once over, the score is the stored result's: the last goal ends the match, so no frame follows it.
    const points = phone.done?.result?.points ?? phone.settled.goals;
    const left = (a.since + this.tuning.holdTicks - time) / TICKS_PER_SECOND;
    return {
      mine: watching ? { x: mix(c.sticks[0].x, d.sticks[0].x, part), y: mix(c.sticks[0].y, d.sticks[0].y, part) } : { x: mine.x / PR_U, y: mine.y / PR_U },
      theirs: { x: -mix(c.sticks[1].x, d.sticks[1].x, part), y: -mix(c.sticks[1].y, d.sticks[1].y, part) },
      puck, move: { x: mine.m1x, y: mine.m1y }, state: a, latest: watching ? a : latest,
      points: [points[me]!, points[1 - me]!],
      seconds: Math.max(0, Math.ceil((this.tuning.seconds * TICKS_PER_SECOND - Math.max(0, time)) / TICKS_PER_SECOND)),
      extra: phone.settled.decider === 1 && time > this.tuning.seconds * TICKS_PER_SECOND ? Math.ceil(time / TICKS_PER_SECOND - this.tuning.seconds) : 0,
      count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)),
      hold: !phone.done && a.phase === PUCK_RUSH_LIVE_PLAY && left <= D.holdWarnSeconds ? Math.max(1, Math.ceil(left)) : null,
      holding: a.side === 0,
      away: phone.known[1 - me] === -1,
      behindMs: (news * 1000) / TICKS_PER_SECOND,
    };
  }
}
