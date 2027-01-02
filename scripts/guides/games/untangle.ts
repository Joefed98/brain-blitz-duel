import { defineGuide, type Look } from "../lib";

/** All the beads. */
const BOARD: Look = [0, 78, 390, 604];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Untangle every thread", words: "Red threads cross. Move the beads until none do.", play: { clip: "shared", from: 400, to: 3700, cam: BOARD } },
    { kind: "controls", title: "Drag a bead", words: "Its threads come with it. Steel beads are fixed and never move.", play: { clip: "control", cam: BOARD } },
    {
      kind: "skill",
      title: "Take it right outside",
      words: "There is room round the edge. A bead out there crosses fewer threads.",
      play: { clip: "outside", holds: [[200, 1300]], cam: BOARD, marks: [{ at: 200, kind: "ring", round: true, on: "across", say: "Its threads cut right across", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Untangling is worth 150. Speed and few drags are the last 50." },
    {
      kind: "master",
      title: "Find the bead they share",
      words: "Every crossing left is on one bead’s threads. Move it and they all go.",
      play: {
        clip: "shared",
        holds: [[200, 2100]],
        cam: BOARD,
        marks: [
          { at: 200, kind: "way", on: "threadA" },
          { at: 200, kind: "way", on: "threadB" },
          { at: 200, kind: "ring", round: true, on: "shared", say: "All of them cross its threads", side: "below" },
        ],
      },
    },
  ],
  score: { Moves: "full if you use no more drags than par" },
  master: "Moves",
});
