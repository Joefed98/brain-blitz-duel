/**
 * What somebody watching a live match sees (docs/live/server-plan.md section 21): a moment both players' moves are known for, so
 * nothing drawn is a guess and nothing is ever taken back. It runs a little behind the players (`lagMs`), smoothly. Any game.
 * Floats are fine: it only looks.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "./phone";
import { FIELD_AWAY_MS } from "./protocol";
import { replayFieldRecord } from "./record";

export interface Watched<S> {
  /** The states either side of the moment, and how far it is from the first to the second, 0 to 1. */
  a: S;
  b: S;
  share: number;
  /** The moment, in ticks. */
  tick: number;
  lagMs: number;
  /** Seconds until the match starts, or carries on; 0 once it runs. */
  count: number;
  /** Seconds each seat has left to come back; null for one who is there. */
  quiet: readonly (number | null)[];
  over: boolean;
}

/** A player's silence is shown after this long: shorter ones are only a slow moment (the phones' own rule). */
export const WATCH_QUIET_MS = 2_000;

export class FieldWatch<S extends { tick: number }> {
  private readonly lag: FieldLag<S>;
  private heard: { tick: number; at: number }[] = [];
  private last = 0;
  private looked = 0;
  private final: S | null = null;

  constructor(private readonly phone: FieldPhone<S>) {
    // Whichever player's news is older says how far behind to be. One who has left is not waited for.
    this.lag = new FieldLag(phone, ({ known }) => known.reduce((slow, tick, seat) => (tick >= 0 && (known[slow]! < 0 || tick < known[slow]!) ? seat : slow), 0));
  }

  /** The match as it ended: the settled game here stops a moment short of it, so the last of it comes from the record. */
  private ended(): S | null {
    const record = this.phone.done?.record;
    if (record) this.final ??= replayFieldRecord(this.phone.game, Number.parseInt(record, 10), this.phone.setup, record).state;
    return this.final;
  }

  look(now: number): Watched<S> | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const over = phone.phase === "done";
    // A tick more than the news is old, so that the settled end is not run into between two messages.
    const lag = this.lag.lag(now) + 1;
    const frames = phone.frames(now);
    // Never backwards: a late message makes it wait, not step back. A match that carries on from an earlier tick is another matter.
    const at = phone.time(now) - lag;
    // And after a wait it catches up at half as fast again, not in a jump. Only a screen far behind, which has just come, goes straight there.
    const step = ((now - this.looked) * TICKS_PER_SECOND * 1.5) / 1000;
    const near = at - this.last < TICKS_PER_SECOND ? Math.min(at, this.last + step) : at;
    const held = this.last - at < TICKS_PER_SECOND ? Math.max(this.last, near) : at;
    this.looked = now;
    // Nothing past the settled end: beyond it a frame is only the phone's own guess.
    const end = over ? (this.ended() ?? phone.settled).tick : phone.settled.tick;
    const tick = over ? end : Math.min(end, Math.max(0, held));
    this.last = tick;
    const i = Math.min(frames.length - 1, Math.max(0, Math.floor(tick) - frames[0]!.tick));
    const a = over ? (this.ended() ?? phone.settled) : frames[i]!;
    const b = over ? a : frames[Math.min(frames.length - 1, i + 1)]!;
    const count = Math.max(0, Math.ceil(phone.startsIn(now) / 1000));
    // Only while this screen itself hears the server can it say who is quiet.
    const hearing = now - phone.heardAt < 1_000;
    // While both play at once and unseen, no news of a player is no silence, unless the server says they are away.
    const unseen = phone.game.sealed?.(phone.settled) ?? false;
    const quiet = phone.known.map((known, seat) => {
      const was = this.heard[seat];
      if (!was || known > was.tick || (unseen && known >= 0) || count > 0 || !hearing) this.heard[seat] = { tick: known, at: now };
      const gone = now - this.heard[seat]!.at;
      return over || gone < WATCH_QUIET_MS ? null : Math.max(0, Math.ceil((FIELD_AWAY_MS - gone) / 1000));
    });
    return { a, b, share: Math.min(1, Math.max(0, tick - a.tick)), tick, lagMs: (lag * 1000) / TICKS_PER_SECOND, count, quiet, over };
  }
}
