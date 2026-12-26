/**
 * The third shape: turn-taking on one table (Cue Ball, Curl Champ). Wraps a table sim into a FieldGame and keeps the turn,
 * the shot clock and whose input counts.
 *
 * The clock runs in ticks like any other match, so a turn's time is exact for both players and on replay. Only the player at the
 * table is heard, and they are heard while things move too (sweeping). What the other player should merely see (a cue
 * swinging as it is aimed) is not an input: send it with `phone.show`, which nothing stores and no sim reads.
 */
import { rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FieldGame, FieldSetup, FieldStanding } from "./game";

export interface TurnsState<T> {
  tick: number;
  /** The seat at the table, how many turns there have been before this one, and the tick this one began. */
  turn: number;
  turns: number;
  since: number;
  /** A shot is under way: the shot clock is stopped until everything rests. */
  moving: boolean;
  table: T;
}

export interface TurnsSpec<T> extends Pick<FieldGame<TurnsState<T>>, "id" | "rev" | "runTicks" | "inputRanges" | "score"> {
  /** Defaults: 15 ticks and 250 ms. */
  delayTicks?: number;
  sendMs?: number;
  /** The shot clock. */
  turnTicks: number;
  init: (seed: number, setup: FieldSetup) => T;
  /** Who plays first; a seeded toss when left out. */
  first?: (seed: number) => number;
  /** One tick of the table with the input of the seat at it. */
  step: (table: T, input: ArcadeInputEvent | null, seat: number) => T;
  /** Nothing is moving: the seat at the table may play. */
  resting: (table: T) => boolean;
  /** The turn is over (all is at rest after a shot, or the shot clock ran out): the table as it goes on, and who plays next. */
  settle: (table: T, seat: number, ranOut: boolean) => { table: T; next: number };
  isOver: (table: T) => boolean;
  standing: (table: T) => FieldStanding;
  won?: (table: T) => number | null;
  sums: (table: T) => number[];
}

export function turnsGame<T>(spec: TurnsSpec<T>): FieldGame<TurnsState<T>> {
  return {
    id: spec.id, rev: spec.rev, seats: 2, runTicks: spec.runTicks, delayTicks: spec.delayTicks ?? 15, late: "queue", sendMs: spec.sendMs ?? 250, inputRanges: spec.inputRanges, score: spec.score,
    init: (seed, setup) => ({ tick: 0, turn: spec.first?.(seed) ?? rngBelow((seed ^ 0x70552a11) | 0, 2).value, turns: 0, since: 0, moving: false, table: spec.init(seed, setup) }),
    step: (s, inputs) => {
      const tick = s.tick + 1;
      const table = spec.step(s.table, inputs[s.turn] ?? null, s.turn);
      const resting = spec.resting(table);
      const ranOut = !s.moving && resting && tick - s.since >= spec.turnTicks;
      if ((s.moving && resting) || ranOut) {
        const settled = spec.settle(table, s.turn, ranOut);
        return { tick, turn: settled.next, turns: s.turns + 1, since: tick, moving: false, table: settled.table };
      }
      return { ...s, tick, moving: !resting, table };
    },
    isOver: (s) => s.tick >= spec.runTicks || spec.isOver(s.table),
    standing: (s) => spec.standing(s.table),
    ...(spec.won ? { won: (s: TurnsState<T>) => spec.won!(s.table) } : {}),
    sums: (s) => [s.tick, s.turn, s.turns, s.since, s.moving ? 1 : 0, ...spec.sums(s.table)],
    // Only the player at the table, and only for this turn: a shot made too late never opens a later one.
    counts: (s, seat, _input, made) => seat === s.turn && made > s.since,
  };
}
