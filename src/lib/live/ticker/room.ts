/**
 * The games with room for the event ticker's 30 px (docs/live/ticker.md "Room"): with the strip under the header nothing played or
 * tapped is any smaller, only the free space round it. Every other game draws its board to fill the phone, so the strip would
 * shrink it: there the strip isn't drawn and the "finished" ping stays as it was. Measured in a room of 16 at 375 x 667,
 * 390 x 844 and 390 x 664 by event-ticker-room-check; a new game starts without it.
 */
import type { PuzzleType } from "@/lib/duel/types";

/** How tall for its width a screen must be: a 375 x 667 phone, or a 390 x 844 one in Safari with its bars showing (390 x 664). */
const FULL = 667 / 375;
const SAFARI = 664 / 390;

export const TICKER_ROOM: ReadonlyMap<PuzzleType, number> = new Map<PuzzleType, number>([
  // Retro
  ["breaker", SAFARI], ["goldrush", SAFARI],
  // Sports
  ["bullseye", FULL], ["puckrush", SAFARI],
  // Cards & Board
  ["freecell", SAFARI],
  // Action
  ["swing", SAFARI], ["ricochet", SAFARI], ["skyline", SAFARI], ["nightshift", SAFARI], ["swerve", SAFARI],
  // Word, Number
  ["swapword", FULL], ["checkout", SAFARI],
  // Pattern
  ["flow", SAFARI], ["gravity", FULL], ["pipes", SAFARI], ["blueprint", SAFARI],
  // Logic
  ["lightup", SAFARI], ["nonogram", SAFARI], ["shikaku", FULL], ["queens", SAFARI], ["tents", SAFARI], ["trail", SAFARI],
]);

/** Whether this game has room for the strip on a screen this size. */
export function hasTickerRoom(type: PuzzleType, width: number, height: number): boolean {
  const need = TICKER_ROOM.get(type);
  return need !== undefined && width > 0 && height / width >= need - 1e-9;
}
