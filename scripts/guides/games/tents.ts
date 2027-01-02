import { defineGuide, type Look } from "../lib";

/** The camp, its signs and its gate. */
const CAMP: Look = [0, 144, 390, 462];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Pitch a tent by each tree", words: "Each sign counts the tents in its line. Every tent needs a way out.", play: { clip: "Every tent lit and every count met", from: 200, cam: CAMP } },
    { kind: "controls", title: "Tap for a tent", words: "It goes beside its tree, never corner to corner with it.", play: { clip: "One tent beside each tree", from: 900, cam: CAMP } },
    { kind: "skill", title: "Tents never touch", words: "Not even at the corners. Tap again and the tent turns to grass.", play: { clip: "Tents never touch", from: 100, cam: CAMP } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong tents are the last 50." },
    {
      kind: "master",
      title: "No way out, no tent",
      words: "A square shut in by trees can’t have one. So the tree’s tent goes elsewhere.",
      play: {
        clip: "shut in",
        holds: [[60, 1700], [1900, 1300]],
        cam: [140, 142, 250, 280],
        marks: [
          { at: 60, kind: "ring", on: "shut", say: "Trees all round: no way out", side: "below" },
          { at: 1900, kind: "ring", on: [299, 150, 42, 32] },
          { at: 1900, kind: "ring", on: "left", say: "This line is 0, so it goes here", side: "below" },
        ],
      },
    },
  ],
  score: { "Clean camp": "no tent left on a wrong square" },
  master: ["Speed", "Clean camp"],
});
