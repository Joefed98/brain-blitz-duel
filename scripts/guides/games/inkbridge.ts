import { defineGuide, type Look } from "../lib";

const SKY: Look = [0, 20, 390, 436];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Get the coin in the pot", words: "Six drops, each one harder. Pot all six before time runs out.", play: { ticks: [885, 995], cam: SKY } },
    {
      kind: "controls",
      title: "Draw a bridge, then drop",
      words: "Draw a line under the coin, then tap the gold button.",
      play: { ticks: [40, 320], cam: [{ at: 0, on: SKY }, { at: 1700, on: [0, 0, 390, 776], ms: 500 }, { at: 3000, on: [0, 20, 390, 436], ms: 500 }] },
    },
    { kind: "skill", title: "Pull down to throw it", words: "Touch as the coin falls, then pull. A longer pull throws harder.", play: { ticks: [515, 700], cam: [0, 20, 390, 640] } },
    { kind: "score", title: "Where the 200 points are", words: "Potting, saving ink and letting go on time are worth about the same." },
    {
      kind: "master",
      title: "Let go as it lands",
      words: "A ring closes in where the coin will land. Let go when it turns green.",
      play: { ticks: [815, 1000], holds: [[1420, 1300]], cam: [0, 130, 390, 500] },
    },
  ],
  score: { "Coins potted": "a share for every coin in the pot", "Ink saved": "draw short: full with the bar above its gold notch", Plucks: "letting go right on the landing, your best five", Speed: "all six potted, the sooner the more" },
  master: "Plucks",
});
