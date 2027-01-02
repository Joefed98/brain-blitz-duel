import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Reach the finish line", words: "Fly the whole course before time runs out.", play: { clip: "finish", cam: [0, 300, 390, 430] } },
    {
      kind: "controls",
      title: "One thumb each side",
      words: "Hold both sides to climb. Let go to fall.",
      play: {
        clip: "control",
        holds: [[540, 850], [1200, 850]],
        cam: [0, 90, 390, 560],
        marks: [
          { at: 540, kind: "say", on: [165, 586, 60, 52], say: "Both down: climb" },
          { at: 1200, kind: "say", on: [165, 586, 60, 52], say: "Both off: fall" },
        ],
      },
    },
    {
      kind: "skill",
      title: "Skip off the lit ledges",
      words: "Come down flat and let it bounce. Each touch makes you faster.",
      play: { clip: "skip", holds: [[735, 1100]], cam: [0, 340, 390, 430], marks: [{ at: 735, kind: "say", on: [60, 620, 60, 50], say: "Flat on top: it skips", side: "right" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. The rest is how fast you get there." },
    {
      kind: "master",
      title: "Roll in clear air",
      words: "Hold one side until you turn right over. Skips and rolls in a row add up.",
      play: {
        clip: "roll",
        holds: [[330, 1100]],
        rate: [[250, 0.6], [1900, 1]],
        cam: [{ at: 0, on: [0, 262, 390, 430] }, { at: 1150, on: [0, 346, 390, 430] }],
        marks: [{ at: 330, kind: "ring", round: true, on: [282, 586, 52, 52], say: "Hold this side only" }],
      },
    },
  ],
  score: { Distance: "all of it at the finish line", Speed: "full at this course’s best time" },
  master: "Speed",
});
