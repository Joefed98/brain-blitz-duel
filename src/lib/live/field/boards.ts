/**
 * The second shape: two players on separate boards who send effects to each other (Blockzone). Wraps a one-player sim into
 * a FieldGame.
 *
 * An effect sent on tick t reaches the other board on t + `travelTicks`, inside the sim. That journey is what hides the
 * line: as long as it is longer than the news takes, a player's own board on their own phone is never corrected, whatever
 * the other player's line does. So it must be at least twice the settling delay (checked here), and it is worth showing as
 * a warning ("four rows on their way").
 */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FieldGame, FieldSetup, FieldStanding } from "./game";

/** An effect: whole numbers whose meaning is the game's (rows, a kind, a column). */
export type FieldEffect = readonly number[];

export interface BoardsState<B> {
  tick: number;
  boards: readonly [B, B];
  /** On their way: the seat they will reach, the tick they land on, and what they are. In landing order. */
  flights: readonly { to: number; at: number; effect: FieldEffect }[];
}

export interface BoardsSpec<B> extends Pick<FieldGame<BoardsState<B>>, "id" | "rev" | "runTicks" | "inputRanges" | "score"> {
  /** Defaults: 30 ticks (half a second) and 100 ms. */
  delayTicks?: number;
  sendMs?: number;
  travelTicks: number;
  /** Give both seats the same deal: `seat` is for names and colours, not for luck. */
  init: (seed: number, setup: FieldSetup, seat: number) => B;
  /** One tick of one board: its player's input, the effects landing on it now, and the effects it sends. */
  step: (board: B, input: ArcadeInputEvent | null, landing: readonly FieldEffect[]) => { board: B; sent?: readonly FieldEffect[] };
  isOver: (boards: readonly [B, B], tick: number) => boolean;
  standing: (boards: readonly [B, B]) => FieldStanding;
  sums: (board: B) => number[];
}

export function boardsGame<B>(spec: BoardsSpec<B>): FieldGame<BoardsState<B>> {
  const delayTicks = spec.delayTicks ?? 30;
  if (spec.travelTicks < 2 * delayTicks) throw new Error(`${spec.id}: effects must travel at least twice the settling delay`);
  return {
    id: spec.id, rev: spec.rev, seats: 2, runTicks: spec.runTicks, delayTicks, late: "queue", sendMs: spec.sendMs ?? 100, inputRanges: spec.inputRanges, score: spec.score,
    init: (seed, setup) => ({ tick: 0, boards: [spec.init(seed, setup, 0), spec.init(seed, setup, 1)], flights: [] }),
    step: (s, inputs) => {
      const tick = s.tick + 1;
      const landing = s.flights.filter((f) => f.at === tick);
      const played = s.boards.map((board, seat) => spec.step(board, inputs[seat] ?? null, landing.filter((f) => f.to === seat).map((f) => f.effect)));
      const sent = played.flatMap((p, seat) => (p.sent ?? []).map((effect) => ({ to: 1 - seat, at: tick + spec.travelTicks, effect })));
      const flights = landing.length || sent.length ? [...s.flights.filter((f) => f.at > tick), ...sent] : s.flights;
      return { tick, boards: [played[0]!.board, played[1]!.board], flights };
    },
    isOver: (s) => s.tick >= spec.runTicks || spec.isOver(s.boards, s.tick),
    standing: (s) => spec.standing(s.boards),
    sums: (s) => [s.tick, ...s.boards.flatMap(spec.sums), s.flights.length, ...s.flights.flatMap((f) => [f.to, f.at, ...f.effect])],
  };
}
