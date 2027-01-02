import { defineGuide, type Look } from "../lib";

const BOARD: Look = [0, 166, 382, 424];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Place every crown", words: "Every row, every column and every coloured region needs its crowns.", play: { clip: "One each: row, column, region", from: 400, cam: BOARD } },
    { kind: "controls", title: "Tap twice for a crown", words: "One tap leaves a ✕, your own note that no crown goes there.", play: { clip: "control", cam: BOARD } },
    {
      kind: "skill",
      title: "Crowns never touch",
      words: "Not even corner to corner. Two that break a rule turn red.",
      play: { clip: "touch", holds: [[1500, 1000]], cam: BOARD, marks: [{ at: 1500, kind: "ring", on: "pair" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no clashes are the last 50." },
    {
      kind: "master",
      title: "Let a region claim a line",
      words: "All of red is in one column, so red takes it. No other region can.",
      play: {
        clip: "claim",
        holds: [[60, 1700], [120, 1500]],
        cam: BOARD,
        marks: [
          { at: 60, ms: 3200, kind: "area", on: "column" },
          { at: 60, kind: "ring", on: "red", say: "Red’s crown is in here", side: "right" },
          { at: 120, kind: "ring", on: "pink", say: "So pink’s goes here", side: "right" },
        ],
      },
    },
  ],
  score: { "Clean board": "no crown placed where it clashes" },
  master: "Speed",
});
