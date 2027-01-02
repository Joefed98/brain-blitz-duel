import { defineGuide, type Look } from "../lib";

/** The whole grid; its foot with the two cards under it. */
const GRID: Look = [0, 20, 390, 545];
const LOW: Look = [0, 352, 390, 440];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill it with poker hands", words: "Every full row is a hand. Then pick one column to score as well.", play: { clip: "Grid full? Pick a column", from: 2400, to: 4900, cam: GRID, tail: 700 } },
    { kind: "controls", title: "Take one card, place it", words: "Tap one of the two, then any empty square. The other one is gone.", play: { clip: "Take one card, place it", from: 600, cam: LOW } },
    {
      kind: "skill",
      title: "Every square is two hands",
      words: "It sits in a row and in a column. Both light up under your finger.",
      play: { clip: "Each square is in two hands", to: 3700, holds: [[2200, 700]], cam: [{ at: 0, on: LOW }, { at: 900, on: GRID, ms: 700 }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "It is all hands, and rarer ones pay more. A row with a gap pays nothing." },
    {
      kind: "master",
      title: "One card, two hands",
      words: "This 8 makes four in its row and a straight in its column.",
      play: {
        clip: "Only full rows score",
        to: 3500,
        holds: [[300, 1200], [400, 1400]],
        cam: [{ at: 0, on: GRID }, { at: 500, on: LOW, ms: 500 }, { at: 1350, on: GRID, ms: 500 }],
        marks: [
          { at: 300, kind: "ring", on: [80, 31, 230, 100], say: "Three 8s in the row", side: "below" },
          { at: 400, kind: "ring", on: [313, 137, 76, 418], say: "9, 10, J and Q in the column", side: "left" },
        ],
      },
    },
  ],
  score: { "Hand points": "your five rows and the column you pick" },
  master: "Hand points",
});
