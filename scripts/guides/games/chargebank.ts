import { defineGuide, type Look } from "../lib";

/** The vault, the lights and the dial; the dial's foot and the two pads; the dial and the pads. */
const DIAL: Look = [0, 92, 390, 436];
const PADS: Look = [0, 322, 390, 436];
const WHOLE: Look = [0, 0, 390, 760];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill the vault", words: "Build up charge on the dial, then bank it. Only banked charge counts.", play: { ticks: [1524, 1586], holds: [[870, 900]], cam: WHOLE, tail: 1100 } },
    { kind: "controls", title: "Tap Charge on the beat", words: "Good beats raise the multiplier. A missed one brings it down.", play: { clip: "Tap Charge on every beat", cam: [0, 300, 390, 456] } },
    {
      kind: "skill",
      title: "Read the arrows",
      words: "Arrows out: a false alarm. Arrows in: it is real, so bank before they meet.",
      play: [
        { clip: "Arrows out: a false alarm", from: 300, to: 1500, cam: DIAL },
        { clip: "Arrows in: bank in time", from: 500, to: 2500, cam: [{ at: 0, on: DIAL }, { at: 1500, on: PADS, ms: 450 }] },
      ],
    },
    { kind: "score", title: "Where the 200 points are", words: "All of it is energy you have banked. Fill the bar on the vault for 200." },
    {
      kind: "master",
      title: "Catch the surge",
      words: "Tap Charge just as the two bolts meet, and the whole dial doubles.",
      play: {
        clip: "Or tap as the bolts meet: doubled",
        from: 1300,
        to: 3950,
        holds: [[2735, 1300]],
        cam: [{ at: 0, on: DIAL }, { at: 2150, on: PADS, ms: 450 }, { at: 2880, on: DIAL, ms: 450 }],
        marks: [{ at: 2735, kind: "ring", on: [165, 480, 62, 62], say: "They meet: tap now", side: "above" }],
      },
    },
  ],
  score: { "Energy secured": "full at the run’s own target" },
  master: "Energy secured",
});
