import { defineGuide, type Look } from "../lib";

const ALL: Look = [0, 12, 390, 780];
/** The lowest rows with the keys. */
const LOW: Look = [0, 346, 390, 446];

/** The clues above the columns, down to where a clue’s sets come up. */
const TOP: Look = [0, 62, 390, 540];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make every run add up", words: "Each run of squares comes to the number beside or above it.", play: { clip: "goal", cam: [{ at: 0, on: LOW }, { at: 2300, on: ALL, ms: 500 }] } },
    { kind: "controls", title: "Tap a square, then a digit", words: "7 and 1 make 8. No digit comes twice in the same run.", play: { clip: "enter", cam: [{ at: 0, on: LOW }, { at: 2300, on: TOP, ms: 500 }] } },
    { kind: "skill", title: "Tap a clue for help", words: "It shows the sets that make the number. Crossed out ones can’t be used.", play: { clip: "sets", cam: [{ at: 0, on: TOP }, { at: 1000, on: [30, 320, 330, 300], ms: 600 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no broken rules are the last 50." },
    {
      kind: "master",
      title: "Watch the rare digits",
      words: "No 4s here, so 11 and 13 both need a 3. The only 3 goes where they cross.",
      play: {
        clip: "supply",
        holds: [[60, 2600]],
        cam: [0, 112, 390, 668],
        marks: [
          { at: 60, kind: "ring", on: "once", say: "Only one", side: "above" },
          { at: 60, kind: "ring", on: "none", say: "None to use", side: "below" },
          { at: 60, kind: "area", on: ["across", "down"] },
        ],
      },
    },
  ],
  score: { Accuracy: "no digit that breaks a rule" },
  master: ["Speed", "Accuracy"],
});
