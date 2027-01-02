import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Score past the keeper",
      words: "Every goal lights a lamp. Light them all before time runs out.",
      play: { ticks: [186, 290], rate: [[850, 0.5], [1190, 1]], holds: [[1350, 900]], cam: [0, 120, 390, 430], marks: [{ at: 1350, kind: "ring", round: true, on: [54, 122, 28, 28] }] },
    },
    {
      kind: "controls",
      title: "Slide the stick to hit",
      words: "Hit the puck on its right and it goes left. A faster swing hits harder.",
      play: { ticks: [345, 470], holds: [[1420, 1200]], rate: [[1420, 0.5], [1780, 1]], cam: [0, 170, 390, 430], marks: [{ at: 1420, kind: "ring", round: true, on: [234, 438, 90, 90], say: "On its right side" }] },
    },
    {
      kind: "skill",
      title: "It glows? Hit it again",
      words: "A saved puck comes back to you. Strike it while it is still moving.",
      play: { ticks: [612, 756], holds: [[1140, 1000]], cam: [0, 150, 390, 480], marks: [{ at: 1140, kind: "ring", round: true, on: [158, 400, 56, 56], say: "Yours again" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Goals are worth 150. Shots that go in, and quick goals, pay the rest." },
    {
      kind: "master",
      title: "Bounce it off the side",
      words: "The keeper follows the puck’s path. A bounce changes it too late to stop.",
      play: {
        ticks: [872, 972],
        holds: [[667, 1100], [1120, 800]],
        rate: [[700, 0.4], [1090, 1]],
        cam: [0, 150, 390, 430],
        marks: [{ at: 667, kind: "area", on: [304, 252, 46, 56], say: "Aim at the side", side: "left" }],
      },
    },
  ],
  score: { Goals: "every goal counts the same, all of it when you light them all", Accuracy: "the share of your shots that go in", Speed: "the sooner you light them all, the more" },
  master: ["Goals", "Accuracy"],
});
