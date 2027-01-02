/**
 * Who goes first, settled by play: a short opening contest both players take at the same moment, then a turn-taking game
 * (../field/turns.ts) that its winner starts. Cue Ball's lag and Curl Champ's closest stone are both one of these.
 *
 * Each player plays the opener alone and the two never touch, so neither can spoil the other's. The server keeps each
 * player's to itself until both have played or their time is up (`sealed`), so nobody learns from the other's. When it is
 * settled the result stays up for `showTicks` before the first turn's clock starts.
 */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FieldGame } from "../field/game";
import { turnsGame, type TurnsSpec, type TurnsState } from "../field/turns";

export interface OpenedState<O, T> {
  tick: number;
  opener: O;
  /** The tick the first turn begins after; 0 until the opener is settled. */
  openedAt: number;
  /** The game itself, on its own ticks from 0; it stands still until the opener is settled. */
  play: TurnsState<T>;
}

export interface OpenerSpec<O> {
  /** The most ticks it can take, retakes included, and how long its result stays up before the first turn. */
  maxTicks: number;
  showTicks: number;
  init: (seed: number) => O;
  /** One tick, with both players' inputs. */
  step: (opener: O, inputs: readonly (ArcadeInputEvent | null)[]) => O;
  /** Who goes first, or null while it isn't settled. */
  first: (opener: O) => number | null;
  sums: (opener: O) => number[];
  /** The tick this try begins after: an input made before it belongs to the last one. */
  since: (opener: O) => number;
  /** Somebody has still to play this try: neither may learn what the other has done in it. */
  sealed: (opener: O) => boolean;
}
/** A game whose clock counts the opener too: told on which tick of the match its first turn begins. */
export interface OpenedSpec<T> extends TurnsSpec<T> {
  begin?: (table: T, openedAt: number) => T;
}

export function openedTurnsGame<O, T>(opener: OpenerSpec<O>, spec: OpenedSpec<T>): FieldGame<OpenedState<O, T>> {
  // A game of turns has no secrets (../match/secrets.ts), and its type would say it might.
  const { won, secrets: _none, ...game } = turnsGame(spec);
  return {
    ...game,
    runTicks: opener.maxTicks + opener.showTicks + game.runTicks,
    init: (seed, setup) => ({ tick: 0, opener: opener.init(seed), openedAt: 0, play: game.init(seed, setup) }),
    step: (s, inputs) => {
      const tick = s.tick + 1;
      if (s.openedAt) return tick <= s.openedAt ? { ...s, tick } : { ...s, tick, play: game.step(s.play, inputs) };
      const next = opener.step(s.opener, inputs);
      const first = opener.first(next);
      if (first === null) return { ...s, tick, opener: next };
      const openedAt = tick + opener.showTicks;
      return { tick, opener: next, openedAt, play: { ...s.play, turn: first, table: spec.begin?.(s.play.table, openedAt) ?? s.play.table } };
    },
    isOver: (s) => s.openedAt > 0 && s.tick > s.openedAt && game.isOver(s.play),
    standing: (s) => game.standing(s.play),
    ...(won ? { won: (s: OpenedState<O, T>) => won(s.play) } : {}),
    sums: (s) => [s.tick, s.openedAt, ...opener.sums(s.opener), ...game.sums(s.play)],
    counts: (s, seat, input, made) =>
      !s.openedAt ? s.tick >= opener.since(s.opener) && made > opener.since(s.opener)
      : s.tick >= s.openedAt && made > s.openedAt && game.counts!(s.play, seat, input, made - s.openedAt),
    sealed: (s) => !s.openedAt && s.tick >= opener.since(s.opener) && opener.sealed(s.opener),
  };
}

/** Whether the turns are being played: the opener is settled and its result has been shown. */
export const opened = (s: Pick<OpenedState<unknown, unknown>, "tick" | "openedAt">): boolean => s.openedAt > 0 && s.tick >= s.openedAt;
