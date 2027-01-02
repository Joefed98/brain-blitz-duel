/**
 * What one player knows and the others must not (docs/live/server-plan.md section 22): the part a game, a phone and a replay
 * need. The game never holds a secret: its state says only whose it is, and when it opens. The server draws it (draw.ts),
 * tells its owner alone, and puts it into the match for everybody on the tick it opens.
 *
 * Pure, and no drawing here: this file is in the phones' bundle, draw.ts never is.
 */

/** `n` whole numbers from 0 to `of` - 1, drawn for seat `seat` (-1: nobody's, for the game's own chances) in hand `hand`. */
export interface SecretAsk {
  /** Every hand is drawn afresh. The game numbers them. */
  hand: number;
  seat: number;
  n: number;
  of: number;
  /** Dealt from one pack of `of` a hand, so no two seats and no two places have the same one (which figure is yours). Seats 0 to 15 need `of` of at least 16 × `n`. */
  pack?: true;
}

/** What opened on one tick: for each thing the game asked for, in its order, the numbers. */
export type Opening = number[][];
/** On the wire and in the stored match: the tick it opened on, and what. */
export type OpenedAt = [tick: number, values: Opening];
/** To its owner alone: everything of theirs that is still hidden, by hand. */
export type OwnSecret = [hand: number, values: number[]];

export interface SecretRules<S> {
  /** What is hidden now and whose. From the state alone, and the same everywhere. */
  held: (state: S) => readonly SecretAsk[];
  /**
   * What opens on the very next tick: `step` is given it there. Empty on every other. A game waits a fixed time after the
   * call before it says so, whatever the numbers are, so the wait tells nobody anything.
   */
  opens: (state: S) => readonly SecretAsk[];
}

/** Whether `values` can be the answer to `asks`. */
export function fitsAsks(asks: readonly SecretAsk[], values: Opening | undefined): values is Opening {
  return !!values && values.length === asks.length && asks.every(({ n, of }, i) => values[i]!.length === n && values[i]!.every((v) => Number.isInteger(v) && v >= 0 && v < of));
}

/** In a stored record: openings by `;`, a tick's asks by `:`, numbers by `.`. */
export const encodeOpenings = (openings: readonly Opening[]): string => openings.map((o) => o.map((v) => v.join(".")).join(":")).join(";");
export const decodeOpenings = (text: string): Opening[] => (text ? text.split(";").map((o) => o.split(":").map((v) => (v ? v.split(".").map((x) => (/^\d{1,10}$/.test(x) ? Number(x) : -1)) : []))) : []);

/** What a replay opened, for the app to hold against the key: what the game asked for, and what the record said. */
export interface Revealed {
  asks: readonly SecretAsk[];
  values: Opening;
}

/** A record's openings, handed to a replay one tick at a time. */
export class RecordOpenings<S> {
  readonly revealed: Revealed[] = [];
  private next = 0;
  private bad = false;
  constructor(private readonly rules: SecretRules<S> | undefined, private readonly openings: readonly Opening[] = []) {}

  /** What opens on the tick after `state`, or null. */
  after(state: S): Opening | null {
    const asks = this.rules?.opens(state) ?? [];
    if (!asks.length) return null;
    const values = this.openings[this.next++];
    if (!fitsAsks(asks, values)) {
      this.bad = true;
      return null;
    }
    this.revealed.push({ asks, values });
    return values;
  }

  /** Whether the record held exactly what the game asked for. */
  get fault(): string | null {
    return this.bad || this.next !== this.openings.length ? "other secrets than the match asked for" : null;
  }
}
