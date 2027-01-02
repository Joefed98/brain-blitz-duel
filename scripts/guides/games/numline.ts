import { defineGuide, type Look } from "../lib";

const ALL: Look = [0, 0, 390, 792];
const TOP: Look = [0, 0, 390, 430];
const LOW: Look = [0, 380, 390, 412];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Judge where numbers sit", words: "Mark them on the line by eye. The closer you are, the more you score.", play: { clip: "goal", from: 200, to: 3780, cam: [{ at: 0, on: ALL }, { at: 2550, on: TOP, ms: 650 }] } },
    { kind: "controls", title: "Drag, then tap Place", words: "Every line shows you the numbers at its two ends.", play: { clip: "control", from: 200, cam: [{ at: 0, on: [0, 0, 390, 560] }, { at: 2000, on: ALL, ms: 600 }] } },
    {
      kind: "skill",
      title: "Name the marked spot",
      words: "Every other turn, tap the value it stands at. Work from the halfway dash.",
      play: {
        clip: "name",
        holds: [[150, 1700]],
        to: 2100,
        cam: [0, 208, 390, 584],
        marks: [{ at: 150, kind: "ring", on: "half", say: "Halfway: 0.5", side: "below" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "How close you are is most of it. Speed counts only if you are close." },
    {
      kind: "master",
      title: "Measure from a sure mark",
      words: "A mark you named right is exact. Judge the next number from it.",
      play: {
        clip: "sure",
        holds: [[150, 2000]],
        cam: LOW,
        marks: [
          { at: 150, kind: "ring", on: "sure", say: "0.32 is exact", side: "above" },
          { at: 150, kind: "say", on: "tenth", say: "So 0.1 is a third as high", side: "below" },
        ],
      },
    },
  ],
  score: { Accuracy: "how close each mark is, and naming them right", Consistency: "the share of marks that score in full" },
  master: ["Accuracy", "Consistency"],
});
