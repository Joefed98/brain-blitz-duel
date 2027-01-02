import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Outlast the storms", words: "Dodge everything red until time runs out, and grab the gold.", play: { ticks: [5240, 5430], cam: [0, 300, 390, 430] } },
    {
      kind: "controls",
      title: "Drag anywhere to move",
      words: "The spark follows your thumb from a distance, so you can always see it.",
      play: { clip: "Drag anywhere to move", rate: [[0, 0.7]], cam: [0, 310, 390, 430] },
    },
    {
      kind: "skill",
      title: "Blue corners mark the gap",
      words: "Red stripes show where lightning is about to strike. Keep off them.",
      play: { clip: "Red strikes, blue is safe", holds: [[1000, 1000]], cam: [{ at: 0, on: [0, 262, 390, 430] }, { at: 1500, on: [0, 180, 390, 430], ms: 500 }], marks: [{ at: 1000, kind: "ring", on: [22, 332, 130, 62], say: "Safe here" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Gold pays as much as lasting, 90 each. Never being hit adds 20." },
    {
      kind: "master",
      title: "Grab gold, then get out",
      words: "Most gold lies where a strike is about to land. Dart in, then straight out.",
      play: { src: "demo", ticks: [945, 1070], holds: [[450, 1300], [1400, 600]], rate: [[460, 0.6], [1100, 1]], cam: [0, 52, 390, 430], marks: [{ at: 450, kind: "ring", on: [76, 158, 76, 46], say: "Gold, in the strike’s way" }] },
    },
  ],
  score: { Survived: "every second you last counts the same", "Gold cells": "the same for each cell", Untouched: "last all three storms without a single hit" },
  master: "Gold cells",
});
