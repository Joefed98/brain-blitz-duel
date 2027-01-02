import { defineGuide, type Look } from "../lib";

/** The lower rows with the number keys; the grid; its upper rows. */
const LOW: Look = [0, 349, 382, 430];
const GRID: Look = [0, 32, 382, 642];
const TOP: Look = [0, 30, 382, 300];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make every cage add up", words: "Fill the grid. Each outlined cage adds to the small number in its corner.", play: { clip: "Every cage adds to its sum", cam: LOW } },
    { kind: "controls", title: "Tap a square, then a digit", words: "No digit twice in a row, a column, a box or a cage.", play: { clip: "control", cam: LOW } },
    {
      kind: "skill",
      title: "Start with the small cages",
      words: "A 3 in two squares can only be 1 and 2. The row decides which is where.",
      play: {
        clip: "three",
        holds: [[100, 1700]],
        cam: TOP,
        marks: [
          { at: 100, kind: "ring", on: "three" },
          { at: 100, kind: "ring", on: "two", say: "This row has its 2", side: "below" },
        ],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong digits are the last 50." },
    {
      kind: "master",
      title: "Every column adds up to 21",
      words: "Take away its whole cages and the digits you know. What is left is yours.",
      play: {
        clip: "column",
        holds: [[60, 1500], [120, 1500]],
        cam: GRID,
        marks: [
          { at: 60, ms: 3000, kind: "dim", on: ["nine", "six", "four"] },
          { at: 60, kind: "say", on: "column", say: "9, 6 and 4 make 19", side: "right" },
          { at: 120, kind: "ring", on: "left", say: "21 take away 19 is 2", side: "right" },
        ],
      },
    },
  ],
  score: { "Clean grid": "no wrong digit entered" },
  master: "Speed",
});
