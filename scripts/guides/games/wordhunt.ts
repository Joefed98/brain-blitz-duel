import { defineGuide, type Look } from "../lib";

/** The squares a word is traced on, with the word and its worth under them. */
const LOW: Look = [0, 168, 382, 566];
const TOP: Look = [0, 12, 382, 442];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill the bar with words", words: "Every word you find adds its worth. Reach the target at the top.", play: { clip: "goal", cam: TOP } },
    { kind: "controls", title: "Drag through the letters", words: "Each must touch the last, slants too. Let go to enter the word.", play: { clip: "control", cam: LOW } },
    {
      kind: "skill",
      title: "Use the gold tile",
      words: "Any word that goes through it is worth double.",
      play: { clip: "gold", holds: [[150, 900]], cam: LOW, marks: [{ at: 150, kind: "ring", on: "gold" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reaching the target is worth 150. Then light more tiles for the rest." },
    {
      kind: "master",
      title: "One path, paid twice",
      words: "ORANGE pays. Add the S next to it and ORANGES pays again.",
      play: {
        clip: "orange",
        holds: [[2500, 1400]],
        cam: [0, 268, 382, 470],
        marks: [{ at: 2500, kind: "ring", on: "ess", say: "An S at the end makes a new word", side: "right" }],
      },
    },
  ],
  score: { Coverage: "how many tiles your words light" },
  master: "Speed",
});
