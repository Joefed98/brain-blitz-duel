import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Climb to the red bridge", words: "Get to the top of the temple before time runs out.", play: { ticks: [1540, 1710], cam: [{ at: 0, on: [0, 90, 390, 430] }, { at: 900, on: [0, 130, 390, 430], ms: 600 }] } },
    {
      kind: "controls",
      title: "Tap to leap across",
      words: "On the wall he slides and crouches. A deep crouch takes him higher.",
      play: { src: "demo", ticks: [122, 262], cam: [{ at: 0, on: [0, 340, 390, 430] }, { at: 800, on: [0, 290, 390, 430], ms: 500 }] },
    },
    {
      kind: "skill",
      title: "Tap again in the air",
      words: "He flips and climbs higher. You get one flip in every leap.",
      play: { src: "demo", ticks: [292, 430], holds: [[530, 900]], rate: [[400, 0.7], [1000, 1]], cam: [0, 290, 390, 430], marks: [{ at: 530, kind: "say", on: [180, 400, 70, 80], say: "Second tap" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reach the top for 150. The last 50 are for getting there sooner." },
    {
      kind: "master",
      title: "Save the flip for a blade",
      words: "Wait until you can see the blade is in your way. Then flip over it.",
      play: {
        ticks: [1030, 1096],
        holds: [[433, 1900]],
        rate: [[0, 0.5], [860, 0.5]],
        cam: [0, 280, 390, 430],
        marks: [{ at: 433, kind: "ring", on: [270, 436, 84, 40], say: "In his way", side: "below" }],
      },
    },
  ],
  score: { Climb: "how high you get, all of it at the top", Speed: "the sooner you reach the top, the more" },
  master: "Speed",
});
