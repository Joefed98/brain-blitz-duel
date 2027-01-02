import { defineGuide, type Look } from "../lib";

const ALL: Look = [0, 0, 390, 785];
/** The top pyramid with the other one's linked brick; the lower pyramid with the stones. */
const TOP: Look = [0, 2, 390, 432];
const LOW: Look = [0, 312, 390, 462];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill both pyramids", words: "Each brick is the two below it added together. Then press Check.", play: { clip: "goal", cam: [{ at: 0, on: LOW }, { at: 2300, on: ALL, ms: 500 }] } },
    { kind: "controls", title: "Drag a stone to a brick", words: "8 and 9 make 17, so 17 goes on top of them.", play: { clip: "add", cam: [{ at: 0, on: ALL }, { at: 500, on: TOP, ms: 600 }] } },
    { kind: "skill", title: "Take away to go down", words: "Know a brick and one under it? The other is the difference.", play: { clip: "take", holds: [[60, 1500]], cam: [{ at: 0, on: TOP }, { at: 100, on: ALL, ms: 400 }], marks: [{ at: 60, kind: "ring", on: ["five", "under"] }, { at: 60, kind: "say", on: "under", say: "37 take away 19 is 18", side: "below" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and passing Check first time are the rest." },
    {
      kind: "master",
      title: "Jump across the link",
      words: "A linked brick is one stone in both pyramids. Use it to solve the other.",
      play: {
        clip: "link",
        holds: [[60, 1700]],
        cam: [{ at: 0, on: TOP }, { at: 100, on: LOW, ms: 500 }],
        marks: [
          { at: 60, kind: "ring", on: ["linkTop", "linkLow"] },
          { at: 60, kind: "say", on: "linkLow", say: "The same 18", side: "above" },
        ],
      },
    },
  ],
  score: { "Clean Checks": "no failed Check" },
  master: ["Speed", "Clean Checks"],
});
