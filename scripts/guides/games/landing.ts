import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Land every plane", words: "Bring each one down on its own colour, and never let two touch.", play: { ticks: [1905, 2105], run: 3, cam: [0, 262, 390, 430] } },
    { kind: "controls", title: "Drag to draw its path", words: "Start on the plane and finish at the arrows on its runway.", play: { ticks: [500, 680], cam: [0, 120, 390, 430] } },
    {
      kind: "skill",
      title: "Red rings: steer one off",
      words: "Red means they are too close. Draw one of them a way round.",
      play: { clip: "Red rings: steer one away", from: 500, to: 3700, holds: [[1000, 900]], cam: [0, 110, 390, 430], marks: [] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is for planes you land. One touch ends the round." },
    {
      kind: "master",
      title: "Send one the long way",
      words: "Two for one runway? Draw the second a longer path, and the first lands.",
      play: {
        clip: "Amber ring: land it first",
        to: 7000,
        holds: [[200, 1400]],
        rate: [[1700, 1.5]],
        cam: [0, 262, 390, 430],
        marks: [{ at: 200, kind: "ring", round: true, on: [[272, 312, 44, 44], [338, 456, 44, 44]] }, { at: 200, kind: "say", on: [272, 312, 44, 44], say: "Both for this runway", side: "above" }],
      },
    },
  ],
  score: { Landings: "every plane you land, until you reach the goal", Survive: "how long you go without a touch", Clean: "no long close calls and no plane out of fuel" },
  master: ["Landings", "Clean"],
});
