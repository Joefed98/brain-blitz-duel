import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Wire every robot", words: "Hit them all with one bolt and the whole hall blows.", play: { clip: "Wire them all and the hall blows", from: 700, to: 2500, cam: [0, 72, 390, 430] } },
    { kind: "controls", title: "Draw a line through them", words: "The bolt runs along the line you draw.", play: { clip: "Draw a line: the bolt follows it", from: 400, cam: [0, 262, 390, 430] } },
    {
      kind: "skill",
      title: "Lift to break the glass",
      words: "Let go and it strikes straight on. Only a strike gets through a dome.",
      play: { clip: "Let go to strike through glass", from: 300, holds: [[1850, 1400]], cam: [0, 215, 390, 430], marks: [{ at: 1850, kind: "ring", round: true, on: [172, 314, 64, 64], say: "Glass: let go here", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is for robots. Clearing a hall with its first bolt pays extra." },
    {
      kind: "master",
      title: "Draw ahead of the bolt",
      words: "The further behind it is, the faster it flies. Waiting only drains it.",
      play: {
        clip: "Every robot tops up the charge",
        to: 2500,
        holds: [[780, 1300]],
        rate: [[0, 0.7]],
        cam: [0, 20, 390, 430],
        marks: [{ at: 780, kind: "say", on: [90, 64, 56, 56], say: "Already at the last one", side: "right" }],
      },
    },
  ],
  score: { Robots: "a share for every robot you blow up", "First bolt": "halls cleared without needing a spare", Speed: "how soon you clear every hall" },
  master: ["First bolt", "Speed"],
});
