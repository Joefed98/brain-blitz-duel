/**
 * What a phone draws in a turn-taking live game (Cue Ball, Curl Champ): which moment of the match, and whether its player
 * may play. The same for both games and drawing only; nothing here is read by a sim.
 *
 * A player's own turn is drawn at this moment, with their shot at once. The other player's turn is drawn a little in the
 * past, no further ahead than their news has come, so their shot starts from the cue and not halfway down the table. The
 * picture only ever goes forward: where a turn passes from one to the other it waits, or skips on, while nothing moves.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "../field/phone";
import { opened, type OpenedState } from "./opener";

export interface TurnsView<O, T> {
  /** The state to draw, and in the opener the one to draw the other player's half from. */
  state: OpenedState<O, T>;
  theirs: OpenedState<O, T>;
  /** The opener is on, or its result is up. */
  opening: boolean;
  /** This player is at the table and may play now. */
  mine: boolean;
  /** The seat at the table. */
  turn: number;
  /** Whole seconds left on the shot clock; null while things move, or in the opener. */
  clock: number | null;
  /** The count before a start; 0 once it runs. */
  count: number;
  /** The other player is away. */
  away: boolean;
}

export class TurnsCamera<O, T> {
  private readonly lag: FieldLag<OpenedState<O, T>>;
  private shown = -Infinity;
  private follow = 0;

  /** `turnTicks` and `graceTicks`: the game's shot clock, and how much of its end is kept off the screen. */
  constructor(readonly phone: FieldPhone<OpenedState<O, T>>, private readonly turnTicks: number, private readonly graceTicks: number) {
    this.lag = new FieldLag(phone, () => this.follow);
  }

  view(now: number): TurnsView<O, T> | null {
    const { phone } = this;
    const live = phone.at(Infinity, now);
    if (!live) return null;
    const time = phone.time(now);
    // A match sent afresh can stand behind the one that was drawn.
    if (this.shown > time) this.shown = -Infinity;
    this.follow = opened(live) ? live.play.turn : Math.max(0, 1 - phone.seat);
    const past = Math.max(this.shown, time - this.lag.lag(now));
    const theirs = phone.at(past, now)!;
    // Their turn, or a shot of theirs still rolling in the picture though it is over by now: let it finish.
    const theirTurn = opened(live) && live.play.turn !== phone.seat;
    const rolling = opened(theirs) && theirs.play.turn !== phone.seat && theirs.play.moving;
    const behind = theirTurn || rolling;
    this.shown = behind ? past : time;
    // The same whole tick either way, so the picture never steps back as a turn passes.
    const state = behind ? theirs : phone.at(time, now)!;
    const { play } = state;
    const left = this.turnTicks - this.graceTicks - (play.tick - play.since);
    return {
      state,
      theirs,
      opening: !opened(state),
      mine: this.mayPlay(live),
      turn: play.turn,
      clock: !opened(state) || play.moving ? null : Math.max(0, Math.ceil(left / TICKS_PER_SECOND)),
      count: Math.ceil(phone.startsIn(now) / 1000),
      away: phone.seat >= 0 && phone.known[1 - phone.seat] === -1,
    };
  }

  /** At the table, at rest, with time on the clock, and the server agrees the turn has begun (so the shot will count). */
  private mayPlay(live: OpenedState<O, T>): boolean {
    const { phone } = this;
    const settled = phone.settled!;
    const { play } = live;
    return (
      phone.phase === "playing" && opened(settled) && play.turn === phone.seat && !play.moving && settled.play.turns === play.turns && !phone.game.isOver(live) &&
      play.tick - play.since < this.turnTicks - this.graceTicks
    );
  }
}
