/**
 * Hit Me's levels as plain data (hitRev 1, 27 Dec 2026; docs/arcade-standard/hitme.md), kept out of the sim so the levels
 * registry (gameLevels.ts) reads them without loading it. No import of game code.
 *
 * | Level  | What is new                                                                                  |
 * | Easy   | build 21 or fire early; you see the next two cards, and a gun this card would jam turns red    |
 * | Normal | ships that take two and three hits; one card ahead, no warning                               |
 * | Hard   | shielded ships: only a 21 breaks one, and it guards everything behind it                     |
 * | Expert | ships that swing into the next lane halfway down, so you load the gun they are going to      |
 */
import type { Level } from "@/lib/levels/levels";

export interface HitmeLevel {
  ships: number;
  /** A ship's pace, 1/256 px a tick (a glider goes a little quicker, a heavy a little slower). */
  speed: number;
  /** Ticks between two ships, about; closer towards the end. */
  gap: number;
  /** Of every hundred ships: those that take two hits, and three. */
  two: number;
  three: number;
  /** Of every hundred ships from the sixth on: shielded; swinging to the next lane. */
  shield: number;
  swing: number;
  lives: number;
  /** Cards you can see after the one in hand. */
  ahead: number;
  /** A gun this card would jam turns red. Drawn only. */
  warn: boolean;
  /** Ships to shoot down with 21s for that part in full. */
  goal: number;
}

export const HITME_LEVELS: Readonly<Record<Level, HitmeLevel>> = {
  easy: { ships: 24, speed: 70, gap: 112, two: 20, three: 8, shield: 0, swing: 0, lives: 3, ahead: 2, warn: true, goal: 19 },
  normal: { ships: 34, speed: 84, gap: 82, two: 32, three: 16, shield: 0, swing: 0, lives: 3, ahead: 1, warn: false, goal: 26 },
  hard: { ships: 36, speed: 88, gap: 80, two: 32, three: 18, shield: 24, swing: 0, lives: 3, ahead: 1, warn: false, goal: 28 },
  expert: { ships: 38, speed: 97, gap: 74, two: 34, three: 24, shield: 28, swing: 34, lives: 3, ahead: 1, warn: false, goal: 29 },
};
