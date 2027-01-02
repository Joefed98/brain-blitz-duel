import { defineGuide, type Look } from "../lib";

/** The marked rows and the gold one; from the gold row down to the buttons. */
const ROWS: Look = [0, 30, 382, 428];
const PLAY: Look = [0, 176, 382, 600];
const TRY2: [number, number, number, number] = [56, 258, 318, 62];

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Crack the hidden colours",
      words: "Find the right colours in the right order. All red pins and it is cracked.",
      play: { clip: "All red pins: cracked", from: 1900, to: 5300, cam: ROWS, marks: [{ at: 3500, ms: 1700, kind: "ring", on: [308, 260, 62, 58] }] },
    },
    { kind: "controls", title: "Fill the row, press Check", words: "Tap a colour for each place. The marks come up on the right.", play: { clip: "Fill the row, press Check", cam: [{ at: 0, on: PLAY }, { at: 3000, on: ROWS, ms: 600 }] } },
    {
      kind: "skill",
      title: "Read the marks",
      words: "Red: a right colour in the right place. Yellow: right colour, wrong place.",
      play: { clip: "Red: right place. Yellow: wrong", to: 1500, holds: [[300, 2600]], cam: ROWS, marks: [{ at: 300, kind: "ring", on: [308, 191, 62, 58], say: "Two in place, two to move", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Cracking it is worth 150. Speed and few tries are the last 50." },
    {
      kind: "master",
      title: "Make it fit every row",
      words: "Before you Check, pretend it is the code. Would each old row get its marks?",
      play: {
        clip: "All red pins: cracked",
        to: 3700,
        holds: [[2080, 1500], [2140, 1600]],
        cam: ROWS,
        marks: [
          { at: 2080, kind: "ring", on: [56, 190, 318, 60] },
          { at: 2080, kind: "say", on: TRY2, say: "Row 1: two in place. It fits", side: "below" },
          { at: 2140, kind: "ring", on: [56, 120, 318, 62] },
          { at: 2140, kind: "say", on: TRY2, say: "Free row: one green in place. It fits", side: "below" },
        ],
      },
    },
  ],
  score: { Tries: "full if you crack it by the Target" },
  master: "Tries",
});
