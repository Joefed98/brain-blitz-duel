import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill the grid with regions", words: "Every number is the size of its own region: a 4 fills four squares.", play: { clip: "goal", cam: "board" } },
    { kind: "controls", title: "Pick a number, then drag", words: "Choose it below the grid and sweep through squares. A 3 needs three.", play: { clip: "three", cam: [{ at: 0, on: [0, 346, 382, 430] }, { at: 640, on: [0, 34, 382, 416], ms: 500 }] } },
    {
      kind: "skill",
      title: "Same badge, same number",
      words: "Squares with the same badge match, so one you know gives you the other.",
      play: { clip: "badge", holds: [[100, 1500]], cam: "board", marks: [{ at: 100, kind: "ring", on: ["blank", "given"] }, { at: 100, kind: "say", on: "blank", say: "Same badge as the 6", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and never turning red are the last 50." },
    {
      kind: "master",
      title: "Find the only way out",
      words: "A number closed in on all sides but one can only grow through the gap.",
      play: {
        clip: "one way",
        holds: [[100, 1400], [160, 1400]],
        cam: [0, 20, 382, 400],
        marks: [
          { at: 100, kind: "ring", on: "two", say: "This 2 needs one more", side: "below" },
          { at: 160, kind: "area", on: "out" },
          { at: 160, kind: "say", on: "out", say: "Only here", side: "below" },
        ],
      },
    },
  ],
  score: { "Clean fill": "no stroke that turns a square red" },
  master: ["Speed", "Clean fill"],
});
