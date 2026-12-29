/**
 * The Number games' level lines (D2, 22 Nov 2026; docs/polish-plan-final/difficulty-spec.md "Number"): one plain line a
 * level beyond Normal, what the level changes, for the round intro, the "?" help and a game's page (levelAbout.ts). The
 * settings themselves are the registry's (gameLevels.ts); these lines name them. Plain data only.
 */
import type { Level } from "./levels";

export const NUMBER_LEVEL_ABOUT: Readonly<Record<string, Partial<Record<Exclude<Level, "normal">, string>>>> = {
  balance: {
    easy: "Two short scales of six holes, sharing four weights.",
    hard: "Three ten-hole scales, all in view, share seven weights.",
    expert: "Three ten-hole scales that hide their totals, and one of the eight weights has to stay on the tray.",
  },
  target: {
    easy: "A two-digit target that two or three of the numbers make, with two large numbers.",
    hard: "Two targets in a row in 100 seconds, the second one needing all six numbers.",
    expert: "Three targets in a row in 120 seconds, the last one from small numbers using all six.",
  },
  equation: {
    easy: "Numbers from 2 to 9, one or two gaps on each line, and no division.",
    hard: "Numbers up to 25, more gaps on each line and division from line 3, in 85 seconds.",
    expert: "Every sign is missing on every line, numbers go up to 30, two tries each, in 78 seconds.",
  },
  numpyramid: {
    easy: "Two four-row pyramids with one linked brick, and no spare stones in the trays.",
    hard: "More empty bricks and bigger numbers, with one spare stone in each tray.",
    expert: "The biggest numbers and one tray for both pyramids, with three spare stones.",
  },
  measure: {
    easy: "Three short puzzles with two jugs and the tap.",
    hard: "Three jugs on every puzzle, and no tap from the third puzzle on.",
    expert: "No tap on any puzzle, the big jug starts full, and fewer pours are allowed.",
  },
  checkout: {
    easy: "Three targets with three darts each, and any dart can finish. Only finishing wedges close.",
    hard: "Uneven, shuffled numbers. A scoring treble closes that treble ring, and two or more finishes are traps.",
    expert: "Two minus wedges and exact dart counts, and every scoring dart closes its wedge.",
  },
  numline: {
    easy: "A dash at every tenth of each line, each with its number.",
    hard: "Only three dashes a line, harder fractions and a line from −100 to 100.",
    expert: "One dash halfway, a line to 10,000, harder fractions and negatives, in 65 seconds.",
  },
  blowfirst: {
    easy: "Four bombs at a time, whole steps, and a bomb on its last beat burns red.",
    hard: "Six bombs at a time, some climb and some halve, and nine closer calls to name.",
    expert: "Six bombs with no plates: watch how fast each number moves. Nine calls, some a beat apart.",
  },
  kakuro: {
    easy: "A small 5 × 5 grid with about ten squares to fill and one digit you can’t use.",
    hard: "Seven squares across by six down, with two digits in short supply.",
    expert: "The full 7 × 7 grid with three digits in short supply and no help from the clue sets.",
  },
};
