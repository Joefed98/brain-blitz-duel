import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Land every plane", words: "Bring each one down on its own colour, and never let two touch.", play: { ticks: [1290, 1470], rate: [[0, 1.15]], cam: [0, 170, 390, 430] } },
    { kind: "controls", title: "Drag to draw its path", words: "Start on the plane and finish at the arrows on its runway.", play: { ticks: [455, 620], cam: [0, 170, 390, 430] } },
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
        clip: "Touch it again to change course",
        from: 250,
        holds: [[600, 1300]],
        rate: [[2000, 1.25]],
        cam: [0, 130, 390, 430],
        marks: [{ at: 600, kind: "ring", round: true, on: [[36, 182, 44, 44], [248, 312, 44, 44]] }, { at: 600, kind: "say", on: [248, 312, 44, 44], say: "Both for this runway", side: "above" }],
      },
    },
  ],
  score: { Landings: "every plane you land, until you reach the goal", Survive: "how long you go without a touch", Clean: "no long close calls and no plane out of fuel" },
  master: ["Landings", "Clean"],
});
