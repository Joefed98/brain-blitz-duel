import { defineGuide, type Look } from "../lib";

/** The words you have with the count over them, and the loose letters with what is being spelt. */
const BANK: Look = [0, 0, 382, 430];
const LOOSE: Look = [0, 350, 382, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make words to the goal", words: "Letters keep arriving. Tap them into a word, then press Enter.", play: { clip: "old", cam: [{ at: 0, on: LOOSE }, { at: 3200, on: BANK, ms: 600 }] } },
    {
      kind: "controls",
      title: "Grow a word you have",
      words: "Tap OLD, add the new A and spell LOAD. It takes OLD’s place for more.",
      play: { clip: "load", cam: [{ at: 0, on: BANK }, { at: 1750, on: LOOSE, ms: 600 }, { at: 4250, on: BANK, ms: 600 }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reaching the goal is worth 150. Speed and extra points are the last 50." },
    {
      kind: "master",
      title: "Build on the front",
      words: "Adding only to the end is refused. In front counts: LOAD, RELOAD.",
      play: { clip: "reload", cam: [{ at: 0, on: BANK }, { at: 900, on: LOOSE, ms: 600 }, { at: 5750, on: BANK, ms: 600 }] },
    },
  ],
  score: { "Extra points": "words you make beyond the goal" },
  master: ["Speed", "Extra points"],
});
