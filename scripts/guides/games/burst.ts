import { defineGuide, type Look } from "../lib";

const LOW: Look = [0, 320, 390, 465];
/** The first two halves to meet. */
const PAIR: [number, number, number, number] = [225, 586, 100, 96];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Clear every atom", words: "Hold an arrow to move, tap higher up to fire. A big atom splits in two.", play: { ticks: [64, 302], src: "demo", cam: [{ at: 0, on: [0, 60, 390, 725] }] } },
    { kind: "controls", title: "Aim at one side", words: "Hit its left and both halves go right. Hit its right, they go left.", play: { ticks: [302, 456], src: "demo", cam: LOW } },
    { kind: "skill", title: "Let the ringed ones join", words: "A ringed atom joins one of its own size, and both are gone.", play: { ticks: [560, 714], src: "demo", cam: LOW } },
    { kind: "score", title: "Where the 200 points are", words: "The atoms you clear in the five waves are worth 150 of it." },
    {
      kind: "master",
      title: "Join them while big",
      words: "Two big atoms that join take every piece inside them too. No shots needed.",
      play: {
        clip: "fuse",
        holds: [[2117, 1900]],
        cam: LOW,
        marks: [{ at: 2117, kind: "ring", on: PAIR, round: true }, { at: 2117, kind: "say", on: PAIR, say: "Same size, one ringed", side: "left" }],
      },
    },
  ],
  score: { Waves: "the share of each wave you clear", "Clear speed": "waves cleared quickly", Accuracy: "few beams that hit nothing" },
  master: ["Clear speed", "Accuracy"],
});
