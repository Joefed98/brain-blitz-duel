import { defineGuide, type Look } from "../lib";

const WORDS: Look = [0, 40, 382, 450];
/** The words and the keys at once. */
const ALL: Look = [0, 130, 382, 650];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Work out every word", words: "Get them all before your strikes run out.", play: { clip: "goal", cam: [{ at: 0, on: ALL }, { at: 1750, on: WORDS, ms: 600 }] } },
    { kind: "controls", title: "Tap a word, then a letter", words: "Every copy of it in that word shows. A wrong letter is a strike.", play: { clip: "control", cam: ALL } },
    {
      kind: "skill",
      title: "Share a letter",
      words: "Once a round, try one letter in every word. A full miss is one strike.",
      play: { clip: "share", cam: [{ at: 0, on: ALL }, { at: 2350, on: WORDS, ms: 600 }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Quick and careful earns the last 50." },
    {
      kind: "master",
      title: "Solve it with gaps left",
      words: "When only one word can fit, name it. It uses none of your vowel dots.",
      play: {
        clip: "solve",
        holds: [[150, 1500]],
        cam: [{ at: 0, on: WORDS }, { at: 200, on: ALL, ms: 550 }, { at: 3200, on: WORDS, ms: 600 }],
        marks: [{ at: 150, kind: "ring", on: "row.1", say: "Only DAMAGING fits", side: "below" }],
      },
    },
  ],
  score: { Accuracy: "no wrong letters or words" },
  master: ["Speed", "Accuracy"],
});
