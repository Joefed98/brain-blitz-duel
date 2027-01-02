import { defineGuide, type Look } from "../lib";

/** The picture with its numbers. */
const BOARD: Look = [0, 170, 382, 420];

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Uncover the picture",
      words: "Fill the squares that the numbers ask for, in every row and column.",
      play: { clip: "Match every line to finish", from: 300, to: 3600, cam: BOARD },
      // Under Reduce Motion: the last square still to go, since the finished board glows for a moment.
      still: [0, 450],
    },
    { kind: "controls", title: "Drag to fill squares", words: "An 8 means eight filled in a row, so here it takes the whole column.", play: { clip: "8 means eight in a row", from: 900, cam: BOARD } },
    { kind: "skill", title: "Leave a gap between runs", words: "2 1 is two filled, then a gap, then one. Always in that order.", play: { clip: "2 1: two, a gap, then one", to: 3300, cam: BOARD } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong squares are the last 50." },
    {
      kind: "master",
      title: "Fill the sure middle",
      words: "Count a long run from each end. Squares in both counts are always filled.",
      play: {
        clip: "overlap",
        holds: [[100, 1700], [160, 1700], [220, 900]],
        cam: BOARD,
        marks: [
          { at: 100, kind: "area", on: "left" },
          { at: 100, kind: "say", on: "left", say: "6 from the left", side: "above" },
          { at: 160, kind: "area", on: "right" },
          { at: 160, kind: "say", on: "right", say: "6 from the right", side: "above" },
          { at: 220, kind: "ring", on: "both", say: "In both", side: "below" },
        ],
      },
    },
  ],
  score: { "Clean picture": "no wrong square filled" },
  master: ["Speed", "Clean picture"],
});
