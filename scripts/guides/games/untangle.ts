import { defineGuide, type Look } from "../lib";

/** All the beads. */
const BOARD: Look = [0, 165, 390, 525];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Untangle every thread", words: "Red threads cross. Move the beads until none do.", play: { clip: "shared", from: 400, to: 3700, cam: BOARD } },
    { kind: "controls", title: "Drag a bead", words: "Its threads come with it. Steel beads are fixed and never move.", play: { clip: "control", cam: BOARD } },
    {
      kind: "skill",
      title: "Take it right outside",
      words: "There is room round the edge. A bead out there crosses fewer threads.",
      play: { clip: "outside", holds: [[200, 1300]], cam: BOARD, marks: [{ at: 200, kind: "ring", round: true, on: "deep", say: "Deep in the tangle", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Untangling is worth 150. Speed and few drags are the last 50." },
    {
      kind: "master",
      title: "Find the thread they share",
      words: "Every crossing left is on one thread. Move the bead at its end and all go.",
      play: {
        clip: "shared",
        holds: [[200, 2100]],
        cam: BOARD,
        marks: [
          { at: 200, kind: "way", on: "thread" },
          { at: 200, kind: "ring", round: true, on: "shared", say: "All of them cross this one", side: "below" },
        ],
      },
    },
  ],
  score: { Moves: "full if you use no more drags than par" },
  master: "Moves",
});
