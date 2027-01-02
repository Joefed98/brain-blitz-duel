import { defineGuide, type Look } from "../lib";

const CARDS: Look = [0, 0, 390, 436];
const WIRES: Look = [0, 356, 390, 436];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Cut in the right order", words: "The cards tell you how to defuse it. Tap one and its wires light up.", play: { clip: "control", cam: [{ at: 0, on: CARDS }, { at: 750, on: WIRES, ms: 600 }] } },
    { kind: "controls", title: "Watch the switch", words: "Cutting 5 moves it, and 2 needs it on the left. So 2 was cut first.", play: { clip: "switch", cam: [{ at: 0, on: CARDS }, { at: 1750, on: [0, 170, 390, 436], ms: 500 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Defusing the bomb is worth 150. Being quick and right first time adds 50." },
    {
      kind: "master",
      title: "Pair first, then order",
      words: "7 then 2 is one piece, 5 then 1 is another. Now you order pieces, not wires.",
      play: {
        clip: "pairs",
        holds: [[250, 2600]],
        cam: [{ at: 0, on: CARDS }, { at: 300, on: WIRES, ms: 600 }],
        marks: [{ at: 250, kind: "ring", on: "card.4" }, { at: 250, kind: "ring", on: "card.2" }, { at: 250, kind: "say", on: "card.4", say: "Two pairs", side: "below" }],
      },
    },
  ],
  score: { "No slips": "no failed tries at Defuse" },
  master: "Speed",
});
