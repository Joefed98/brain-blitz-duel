import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Your best in five events", words: "A sprint, a throw, two jumps and a vault. Your best try in each one counts.", play: { ticks: [668, 800], cam: [0, 326, 390, 434] } },
    {
      kind: "controls",
      title: "Do what the sign says",
      words: "Each event has its own move: tap, slide, circle, hold or pull.",
      play: { clip: "High jump: slide with the light", holds: [[80, 800]], to: 3400, cam: [{ at: 80, on: [0, 336, 390, 434] }, { at: 1500, on: [0, 236, 390, 434], ms: 900 }], marks: [{ at: 80, ms: 1100, kind: "ring", on: [138, 712, 114, 42], say: "The sign", side: "above" }] },
    },
    {
      kind: "skill",
      title: "Let go in the gold",
      words: "Circle just ahead of the hammer. Let go as it crosses the gold.",
      play: { clip: "Hammer: circle, let go in the gold", from: 400, cam: [{ at: 400, on: [0, 346, 390, 430] }, { at: 2250, on: [0, 130, 390, 430], ms: 500 }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every event pays the same, so there is no weak one to skip." },
    {
      kind: "master",
      title: "Jump at the blue notch",
      words: "Your last hold fills the ring. Time it to reach the notch at the red line.",
      play: { clip: "Long jump: let go on the red line", from: 1500, holds: [[2530, 1500]], cam: [0, 346, 390, 430], marks: [{ at: 2530, kind: "ring", round: true, on: [180, 662, 42, 42], say: "At the notch", side: "right" }] },
    },
  ],
  score: { Sprint: "full for 10.00 s over 100 m", "Long jump": "the better of two, full for 8.40 m", "High jump": "the best bar of three, full for 2.40 m", Hammer: "the better of two, full for 84 m" },
  rows: [{ name: "Pole vault", points: 40, how: "the best bar of three, full for 6.00 m" }],
  master: "Long jump",
});
