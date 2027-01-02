import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 0, 390, 430];
const LOW: Look = [0, 362, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Turn every number gold", words: "Tap them all in order before time runs out.", play: { clip: "goal", to: 3700, cam: LOW } },
    { kind: "controls", title: "Tap the next in order", words: "The arrow shows which way: up for lowest first, down for highest.", play: { clip: "control", cam: [{ at: 0, on: LOW }, { at: 880, on: TOP, ms: 600 }] } },
    {
      kind: "skill",
      title: "Watch the lit rows",
      words: "When the dial runs out, numbers not yet gold slide along the arrows.",
      play: { clip: "slide", cam: TOP, marks: [{ at: 150, ms: 1300, kind: "ring", on: [6, 76, 378, 78], say: "About to slide left", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Quick and careful earns the last 50." },
    {
      kind: "master",
      title: "Look one number ahead",
      words: "While your thumb taps one number, your eyes find the next.",
      play: {
        clip: "ahead",
        cam: [0, 328, 390, 430],
        marks: [
          { at: 250, ms: 1180, kind: "ring", round: true, on: "n.44", say: "Eyes here before you tap 39", side: "above" },
          { at: 1480, ms: 600, kind: "ring", round: true, on: "n.47" },
          { at: 2130, ms: 700, kind: "ring", round: true, on: "n.48" },
        ],
      },
    },
  ],
  score: { Accuracy: "no wrong taps" },
  master: "Speed",
});
