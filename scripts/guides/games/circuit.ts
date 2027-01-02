import { defineGuide, type Look } from "../lib";

/** The top of the board, where the run starts. */
const TOP: Look = [0, 50, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Close loops of wire", words: "Split the pulse in two and bring both halves back together.", play: { clip: "goal", cam: [0, 250, 390, 430] } },
    { kind: "controls", title: "Tap a tile to turn it", words: "Join up the wire ahead of the pulse. Gold frames the tile it runs to next.", play: { clip: "turn", cam: TOP } },
    {
      kind: "skill",
      title: "Tap a crossing to split",
      words: "The pulse goes both ways from there, so wire both sides first.",
      play: { clip: "split", to: 3500, cam: TOP, holds: [[200, 800]], marks: [{ at: 200, kind: "ring", on: "crossing", say: "Tap before it gets here", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Loops pay the most. A pulse that never splits misses them all." },
    {
      kind: "master",
      title: "Wire the long way round",
      words: "A tile shut inside a loop counts twice, so go round some, not past them.",
      play: { clip: "big loop", to: 5200, cam: TOP, rate: [[0, 1.2], [3300, 1]], holds: [[2500, 1500]], marks: [{ at: 2500, kind: "ring", on: "inside", say: "Inside, so it counts twice", side: "below" }] },
    },
  ],
  score: {
    "Fresh wire": "each new tile, more while you hold Overdrive",
    Loops: "every tile on a loop, and twice for each inside",
    "Gold terminals": "run through them, double inside a loop",
    "Sparks left": "lose one each time the pulse burns out",
  },
  master: "Loops",
});
