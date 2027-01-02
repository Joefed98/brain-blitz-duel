import { defineGuide, type Look } from "../lib";

/** The small hole’s card, the wall and the crystal. */
const CARD: Look = [0, 20, 390, 600];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fit through the wall", words: "Turn the crystal until its shape matches the hole. A crash costs a shield.", play: { ticks: [135, 283], cam: [0, 205, 390, 436] } },
    { kind: "controls", title: "Swipe to turn, tap to spin", words: "A swipe rolls it that way. A tap on the left or right spins it on the spot.", play: [{ ticks: [52, 130], cam: [0, 205, 390, 500] }, { ticks: [306, 392], cam: [0, 205, 390, 500] }] },
    { kind: "skill", title: "It fits? Hold", words: "Holding brings the wall in faster. You can go on swiping while you hold.", play: { ticks: [404, 614], cam: [0, 205, 390, 530] } },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is for walls. Wasting no turns is worth the next biggest share." },
    {
      kind: "master",
      title: "Plan for the small hole",
      words: "It is the next wall. Fit this one the way that leaves the fewest turns.",
      play: {
        ticks: [640, 950],
        holds: [[250, 1900]],
        cam: CARD,
        marks: [{ at: 250, kind: "ring", on: [143, 32, 106, 114], say: "Same crystal, next hole", side: "below" }],
      },
    },
  ],
  score: { Walls: "a share for every wall you fit through", "No wasted turns": "walls fitted in the fewest turns", Speed: "how fast you finish, if you fit them all" },
  master: "No wasted turns",
});
