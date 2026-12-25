/**
 * The room a no-clock round needs in its move lists (Practice without a clock, 25 Dec 2026, noClock.ts).
 *
 * Every puzzle that sends its moves caps how many it reads, and five read a move's time as at most seven digits (2 h 46
 * min). Both are far past any timed round and within reach of a player who takes an hour, so inside a no-clock round the
 * caps are LONG_ROUND_ROOM times longer and a time may have eight digits (27 hours, past NO_CLOCK_LIMIT_MS).
 *
 * Off everywhere by default: a timed round, a room, the Daily, a stored round and every replay read exactly the caps
 * they always did. The server turns it on only around one synchronous read of a deal sealed as no-clock
 * (`withLongRound`); the phone only while a no-clock round is on screen (`setLongRound`). Pure, no imports.
 */

/** How many times longer the move lists may be in a no-clock round. */
export const LONG_ROUND_ROOM = 20;

let long = false;

/** True inside a no-clock round. */
export const inLongRound = (): boolean => long;

/** A move list's cap: `cap` as ever, longer inside a no-clock round. */
export const roomFor = (cap: number): number => (long ? cap * LONG_ROUND_ROOM : cap);

/** The most digits a move's time may have: seven as ever, eight inside a no-clock round. */
export const timeDigits = (): number => (long ? 8 : 7);

/** A game's own clock: `ms` as ever, never inside a no-clock round (a board that sends itself then never does). */
export const lastMoment = (ms: number): number => (long ? Infinity : ms);

/** Run a synchronous read as a no-clock round's (or not), restoring what was in force after. */
export function withLongRound<T>(on: boolean, run: () => T): T {
  const before = long;
  long = on;
  try {
    return run();
  } finally {
    long = before;
  }
}

/** The phone: a no-clock round is on screen (one round at a time). Never called on the server. */
export function setLongRound(on: boolean): void {
  long = on;
}
