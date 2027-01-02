import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Race from star to star", words: "A star fades as you fly. The sooner you reach it, the more it pays.", play: { ticks: [612, 826], cam: [0, 346, 390, 430] } },
    { kind: "controls", title: "Swipe to turn", words: "One short swipe a turn. Off one edge, you come in at the other.", play: { clip: "Swipe to turn", from: 700, cam: [0, 346, 390, 430] } },
    { kind: "skill", title: "Take the fast lanes", words: "The lit rows and columns with arrows are twice as quick.", play: { clip: "Lanes are twice as fast", cam: [{ at: 0, on: [0, 250, 390, 430] }, { at: 350, on: [0, 0, 390, 430], ms: 1000 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Getting to each star fast is nearly all of it." },
    {
      kind: "master",
      title: "Skim a rock or your tail",
      words: "Pass right beside one without touching. You fly twice as fast for a moment.",
      play: {
        ticks: [752, 902],
        holds: [[620, 1500]],
        cam: [{ at: 0, on: [0, 346, 390, 430] }, { at: 100, on: [120, 480, 270, 296], ms: 500 }, { at: 1000, on: [0, 346, 390, 430], ms: 700 }],
        marks: [{ at: 620, kind: "ring", on: [228, 588, 24, 90], say: "Right beside it", side: "left" }],
      },
    },
  ],
  score: { Stars: "most the moment it appears", "Gold stars": "worth two, but gone in seconds" },
  master: "Stars",
});
