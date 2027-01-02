import { defineGuide, type Look } from "../lib";

/** The board and the count over it. */
const BOARD: Look = [0, 108, 390, 448];
/** The board and the match at rest. */
const MATCH: Look = [0, 180, 390, 480];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Set off every bomb", words: "One match a board. Light the one bomb that sets off all the rest.", play: { ticks: [190, 360], cam: BOARD, tail: 400 } },
    {
      kind: "controls",
      title: "Drag the match, let go",
      words: "Letting go lights the bomb it is on. Slide off first and you keep it.",
      play: { ticks: [418, 600], cam: MATCH },
    },
    {
      kind: "skill",
      title: "Follow the arms",
      words: "A blast flies the way they point, and sets off the first bomb it meets.",
      play: {
        ticks: [601, 640],
        holds: [[100, 1500], [200, 1800]],
        cam: BOARD,
        marks: [
          { at: 100, kind: "ring", round: true, on: [91, 330, 62, 62], say: "Arms up and down", side: "right" },
          { at: 200, kind: "ring", round: true, on: [[92, 196, 62, 62], [91, 397, 62, 62]] },
          { at: 200, kind: "say", on: [92, 196, 62, 62], say: "So these two go next", side: "below" },
        ],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every bomb you blow counts. The rest is for boards with none left." },
    {
      kind: "master",
      title: "Count on the gaps",
      words: "A bomb that has gone leaves a gap. The next blast flies on through it.",
      play: {
        ticks: [641, 778],
        holds: [[455, 2000]],
        cam: BOARD,
        marks: [
          { at: 455, kind: "ring", on: [96, 332, 54, 120], say: "Two gone: a gap", side: "right" },
          { at: 455, kind: "ring", round: true, on: [91, 468, 62, 62], say: "Now it reaches this one", side: "right" },
        ],
        tail: 500,
      },
    },
  ],
  score: { Blown: "a share for every bomb, over all the boards", "Clean sweeps": "a share for each board with nothing left", "Match left": "on those boards, light it before half has burnt" },
  master: ["Blown", "Clean sweeps"],
});
