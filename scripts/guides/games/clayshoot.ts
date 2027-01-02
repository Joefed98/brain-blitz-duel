import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Shoot every clay", words: "Every orange clay you can, and never a white bird.", play: { src: "demo", ticks: [572, 728], cam: [0, 90, 390, 430] } },
    { kind: "controls", title: "Tap a clay to shoot it", words: "The shot goes exactly where you tap.", play: { clip: "Tap a clay to shoot it", to: 1500, rate: [[0, 0.45], [800, 1]], cam: [0, 70, 390, 430] } },
    { kind: "skill", title: "Swipe down to reload", words: "The gun holds two shells. Top it up when one is gone, or both.", play: { clip: "Swipe down to reload", from: 200, to: 2200, cam: [0, 362, 390, 430] } },
    { kind: "score", title: "Where the 200 points are", words: "Hitting the clays is most of it. The rest is quick, clean shooting." },
    {
      kind: "master",
      title: "Two marks, so reload now",
      words: "Two marks mean a pair is next. Go into it with both shells.",
      play: {
        clip: "plan",
        to: 6600,
        holds: [[1250, 1200]],
        rate: [[0, 1.3], [1200, 1], [2400, 2], [4700, 1]],
        cam: [{ at: 0, on: [0, 290, 390, 430] }, { at: 700, on: [0, 336, 390, 454], ms: 500 }, { at: 2500, on: [0, 50, 390, 430], ms: 900 }],
        marks: [{ at: 1250, kind: "ring", on: [338, 352, 50, 70], say: "A pair is next", side: "left" }],
      },
    },
  ],
  score: { Clays: "a share for every clay you hit", "Quick hits": "how soon after its launch you hit each one", Accuracy: "no wasted shots and no birds" },
  master: ["Clays", "Quick hits"],
});
