import { defineGuide, type Look } from "../lib";

const WHEEL: Look = [0, 360, 382, 420];
const BOARD: Look = [0, 10, 382, 452];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill the crossword", words: "Every word is spelt from the letters on one wheel.", play: { clip: "goal", cam: [{ at: 0, on: WHEEL }, { at: 1680, on: BOARD, ms: 600 }] } },
    { kind: "controls", title: "Drag across the letters", words: "Let go at the end of the word. It finds its own place.", play: { clip: "control", cam: [{ at: 0, on: WHEEL }, { at: 1960, on: BOARD, ms: 600 }] } },
    {
      kind: "skill",
      title: "Use the letters you get",
      words: "Each word gives letters to those it crosses. Tap a gap to see them.",
      play: {
        clip: "crossing",
        holds: [[700, 1300]],
        cam: [{ at: 0, on: BOARD }, { at: 900, on: WHEEL, ms: 500 }, { at: 2450, on: BOARD, ms: 550 }],
        marks: [{ at: 700, kind: "ring", on: "gave", say: "An I from GRAIN", side: "left" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Be quick, and enter only real words." },
    {
      kind: "master",
      title: "Find the longest first",
      words: "A long word crosses the most others, and gives each of them a letter.",
      play: {
        clip: "long",
        holds: [[2900, 1600]],
        cam: [{ at: 0, on: WHEEL }, { at: 1900, on: BOARD, ms: 600 }],
        marks: [{ at: 2900, kind: "ring", on: ["cross.0", "cross.1", "cross.2"] }, { at: 2900, kind: "say", on: "cross.1", say: "Three words get a letter", side: "left" }],
      },
    },
  ],
  score: { Accuracy: "no made-up words" },
  master: "Speed",
});
