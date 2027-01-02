import { defineGuide, type Look } from "../lib";

const ALL: Look = [0, 12, 390, 780];
/** The lowest rows with the keys. */
const LOW: Look = [0, 346, 390, 446];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make every run add up", words: "Each run of squares comes to the number beside or above it.", play: { clip: "goal", cam: [{ at: 0, on: LOW }, { at: 2300, on: ALL, ms: 500 }] } },
    { kind: "controls", title: "Tap a square, then a digit", words: "1 and 9 make 10. No digit comes twice in the same run.", play: { clip: "enter", cam: [{ at: 0, on: ALL }, { at: 2200, on: [0, 10, 390, 490], ms: 500 }] } },
    { kind: "skill", title: "Tap a clue for help", words: "It shows the sets that make the number. Crossed out ones can’t be used.", play: { clip: "sets", cam: [{ at: 0, on: [0, 10, 390, 490] }, { at: 1000, on: [70, 10, 250, 280], ms: 600 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no broken rules are the last 50." },
    {
      kind: "master",
      title: "Watch the rare digits",
      words: "No 5s here, so 14 is 6 and 8. That takes the only 8, so 15 is 6 and 9.",
      play: {
        clip: "supply",
        holds: [[60, 2000]],
        cam: LOW,
        marks: [
          { at: 60, kind: "ring", on: "none", say: "None to use", side: "above" },
          { at: 60, kind: "ring", on: "once", say: "Only one", side: "above" },
          { at: 60, kind: "ring", on: "four" },
        ],
      },
    },
  ],
  score: { Accuracy: "no digit that breaks a rule" },
  master: ["Speed", "Accuracy"],
});
