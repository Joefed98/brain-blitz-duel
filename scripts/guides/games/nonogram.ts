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
    { kind: "controls", title: "Drag to fill squares", words: "An 8 means eight filled in a row, so here it takes the whole row.", play: { clip: "8 means eight in a row", from: 900, cam: BOARD } },
    { kind: "skill", title: "Leave a gap between runs", words: "1 2 is one filled, then a gap, then two. Always in that order.", play: { clip: "1 2: one, a gap, then two", to: 3300, cam: BOARD } },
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
          { at: 100, kind: "area", on: "top" },
          { at: 100, kind: "say", on: "top", say: "7 from the top", side: "right" },
          { at: 160, kind: "area", on: "bottom" },
          { at: 160, kind: "say", on: "bottom", say: "7 from the bottom", side: "right" },
          { at: 220, kind: "ring", on: "both", say: "In both", side: "right" },
        ],
      },
    },
  ],
  score: { "Clean picture": "no wrong square filled" },
  master: ["Speed", "Clean picture"],
});
