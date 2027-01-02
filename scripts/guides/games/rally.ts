import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Score finishes with gold",
      words: "Send the lit gold ball into a blue or yellow panel.",
      play: { ticks: [700, 846], holds: [[1950, 900]], cam: [{ at: 0, on: [0, 362, 390, 430] }, { at: 250, on: [0, 0, 390, 430], ms: 900 }] },
    },
    {
      kind: "controls",
      title: "Drag to slide the paddle",
      words: "Hit both balls back. Miss the blue one and you lose a life.",
      play: { ticks: [385, 515], cam: [0, 362, 390, 430] },
    },
    {
      kind: "skill",
      title: "Gold onto pink lights it",
      words: "A white ring means it is lit. Your next hit can be a finish.",
      play: { ticks: [525, 620], holds: [[750, 1300]], cam: [0, 0, 390, 430], marks: [{ at: 750, kind: "ring", round: true, on: [197, 86, 40, 40], say: "Lit", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishes pay the most. Every ball you hit back adds a little." },
    {
      kind: "master",
      title: "Aim with the paddle",
      words: "Off centre, the ball slants that way. Nearer the edge, it slants more.",
      play: {
        ticks: [1126, 1300],
        holds: [[917, 1500], [2717, 900]],
        cam: [{ at: 0, on: [0, 362, 390, 430] }, { at: 1000, on: [0, 0, 390, 430], ms: 900 }],
        marks: [{ at: 917, kind: "ring", on: [118, 660, 86, 66], say: "Left of centre: it goes left" }],
      },
    },
  ],
  score: { Finishes: "the lit gold ball into a panel, the narrow one pays more", "Gold returns": "each time you hit gold back", Setups: "each time you hit gold onto pink", "Blue returns": "each time you hit blue back" },
  master: ["Finishes", "Setups"],
});
