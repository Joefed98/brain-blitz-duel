import { defineGuide, type Look } from "../lib";

const BOARD: Look = [0, 168, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill every pipe", words: "Join them all to the red valve, with no end left open.", play: { clip: "Fill every pipe to finish", to: 4300, cam: BOARD } },
    { kind: "controls", title: "Tap a pipe to turn it", words: "Its right half turns it to the right, its left half to the left.", play: { clip: "control", holds: [[80, 800]], cam: [0, 168, 300, 331] } },
    {
      kind: "skill",
      title: "Start at the edges",
      words: "No pipe may point off the board, so there are few ways to turn these.",
      play: { clip: "edge", holds: [[60, 1500]], cam: [0, 168, 300, 331], marks: [{ at: 60, kind: "ring", on: "edge", say: "Each has only one way to face" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and wasting no turns are the last 50." },
    {
      kind: "master",
      title: "Open the valve early",
      words: "Left alone it opens late. Tap it yourself, then stay ahead of the water.",
      play: [
        { clip: "Tap the red valve for water", to: 2600, holds: [[80, 1000]], cam: BOARD, marks: [{ at: 80, kind: "ring", round: true, on: [196, 192, 62, 62] }] },
        { clip: "Stay ahead of the water", to: 3400, cam: BOARD },
      ],
    },
  ],
  score: { Turns: "no quarter turn wasted, and no spill" },
  master: "Speed",
});
