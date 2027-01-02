import { defineGuide, type Look } from "../lib";

/** The target, the sum and the first tiles. */
const TOP: Look = [0, 0, 390, 430];
/** The sum, the tiles and the signs. */
const SUM: Look = [0, 172, 390, 545];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make the number on top", words: "Add, take away, times and divide until you hit it exactly.", play: { clip: "goal", cam: [{ at: 0, on: SUM }, { at: 1250, on: TOP, ms: 650 }] } },
    { kind: "controls", title: "Number, sign, number", words: "Tap all three and the answer comes up above the tiles.", play: { clip: "control", cam: SUM } },
    { kind: "skill", title: "Carry on from the answer", words: "Next, tap a sign and a number. Each tile is used once at most.", play: { clip: "carry", cam: SUM } },
    { kind: "score", title: "Where the 200 points are", words: "Hitting it is worth 150. Speed and using few steps are the last 50." },
    {
      kind: "master",
      title: "Work back from the target",
      words: "Split it into an easy times sum. Make that number, then multiply.",
      play: {
        clip: "back",
        to: 5150,
        holds: [[200, 1700], [2350, 800]],
        cam: [{ at: 0, on: TOP }, { at: 300, on: SUM, ms: 600 }, { at: 3650, on: TOP, ms: 650 }],
        marks: [
          { at: 200, kind: "ring", on: "plate", say: "790 is 2 × 395. So make 395", side: "below" },
          { at: 2350, kind: "ring", on: [272, 196, 92, 40], say: "Now double it", side: "below" },
        ],
      },
    },
  ],
  score: { Par: "make it in as few steps as par" },
  master: ["Speed", "Par"],
});
