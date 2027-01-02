import { defineGuide, type Look } from "../lib";

const RACK: Look = [0, 22, 390, 690];
const LOW: Look = [0, 366, 390, 350];

export default defineGuide({
  steps: [
    { kind: "goal", title: "One colour in each flask", words: "Pour until every layer is with its own.", play: { clip: "Fill every flask with one colour", from: 2300, to: 5300, cam: RACK } },
    { kind: "controls", title: "Tap a flask, then another", words: "The top layer pours across. Same colours join up.", play: { clip: "Tap a flask, then where to pour", from: 3400, to: 5900, cam: LOW } },
    { kind: "skill", title: "Only onto its own colour", words: "A colour lands on its own kind, or in an empty flask.", play: { clip: "Only onto the same colour", from: 200, to: 2500, cam: [0, 22, 390, 360] } },
    { kind: "score", title: "Where the 200 points are", words: "Sorting them all is worth 150. Speed and few pours are the last 50." },
    {
      kind: "master",
      title: "Look at the layer below",
      words: "Spend a pour when what it uncovers has somewhere to go straight away.",
      play: {
        clip: "Save the vial: it takes one pour",
        holds: [[300, 1700]],
        cam: RACK,
        marks: [{ at: 300, kind: "ring", on: [94, 184, 52, 62], say: "Orange is under the brown", side: "right" }, { at: 300, kind: "ring", on: [244, 586, 56, 118] }],
      },
    },
  ],
  score: { Pours: "no more pours than par" },
  master: "Pours",
});
