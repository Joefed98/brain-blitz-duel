import { defineGuide } from "../lib";

export default defineGuide({
  poster: true,
  steps: [
    { kind: "goal", title: "Keep them off the base", words: "Wave after wave comes down the road. Your towers stop them.", play: { ticks: [690, 862], cam: [30, 170, 360, 397] } },
    { kind: "controls", title: "Tap a spot, then a tower", words: "Build by the coloured line. It is the way they will come.", play: { clip: "Tap a spot, then a tower", from: 400, to: 3150, cam: [0, 264, 390, 458] } },
    {
      kind: "skill",
      title: "Raise the bridge",
      words: "Troops and bikes turn back and take the long way round.",
      play: { clip: "Raise the bridge: they go round", to: 4200, holds: [[390, 700]], rate: [[1200, 1.25]], cam: [{ at: 0, on: [0, 346, 390, 430] }, { at: 620, on: [0, 40, 390, 430], ms: 600 }], marks: [{ at: 390, ms: 800, kind: "ring", on: [96, 730, 286, 40] }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Half of it is the health your base has left." },
    {
      kind: "master",
      title: "Wait until they are on it",
      words: "Raise it under tanks and they tip into the river, hurt and sent back.",
      play: {
        clip: "Raise it under tanks to tip them",
        holds: [[140, 1500]],
        rate: [[300, 0.55], [800, 1]],
        cam: [0, 90, 340, 375],
        marks: [{ at: 140, kind: "ring", on: [48, 228, 60, 76], say: "On the bridge: raise it now", side: "right" }],
      },
    },
  ],
  score: { "Base health": "a point for each health the base has left", "Enemies stopped": "every one you stop, and big ones count more", "Coins left": "coins not spent when the last wave is held", "Sent early": "waves you start early that then hurt nobody" },
  master: ["Base health", "Enemies stopped"],
});
