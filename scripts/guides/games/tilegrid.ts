import { defineGuide, type Look } from "../lib";

/** Three rows of the grid round the crosses; the grid and the rack. */
const ROWS: Look = [0, 20, 382, 430];
const ALL: Look = [0, 90, 382, 650];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Use every tile", words: "Join them all in one crossword, with a word each way through every cross.", play: { clip: "All down and joined? Tap Done", from: 800, to: 4400, cam: [0, 0, 382, 792] } },
    { kind: "controls", title: "Tap a tile, then a square", words: "Or drag it there. Moving it again is free.", play: { clip: "Tap a tile, then a square", from: 500, to: 4400, cam: ALL } },
    { kind: "skill", title: "Fill the crosses first", words: "A cross fills when a real word runs through it both across and down.", play: { clip: "Two words meet on each cross", from: 200, holds: [[3400, 900]], cam: ROWS, marks: [{ at: 3400, ms: 1900, kind: "ring", round: true, on: [194, 170, 36, 36], say: "Filled", side: "right" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and a right first Done are the last 50." },
    {
      kind: "master",
      title: "Grow the words you have",
      words: "Add letters to a word before you start another. ARC can be SEARCH.",
      play: {
        clip: "grow",
        holds: [[250, 900]],
        cam: ALL,
        marks: [
          { at: 250, kind: "ring", on: "arc" },
          { at: 3750, ms: 1450, kind: "ring", on: "search", say: "Three tiles gone, one word", side: "below" },
        ],
      },
    },
  ],
  score: { Accuracy: "less for each Done that is not right" },
  master: "Speed",
});
