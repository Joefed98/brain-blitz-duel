import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Cut it into rectangles", words: "Fill the grid, one number in each.", play: { clip: "goal", cam: "board" } },
    {
      kind: "controls",
      title: "Drag corner to corner",
      words: "The number is how many squares its rectangle covers.",
      play: { clip: "control", holds: [[2150, 1300]], cam: "board", marks: [{ at: 2150, ms: 1900, kind: "say", on: "twelve", say: "3 by 4 is 12 squares", side: "below" }] },
    },
    {
      kind: "skill",
      title: "Start with the sure ones",
      words: "Look for a number that fits only one way. This 5 has room only here.",
      play: { clip: "sure", holds: [[200, 1700]], cam: "board", marks: [{ at: 0, ms: 1900, kind: "ring", on: "five" }, { at: 200, ms: 1500, kind: "area", on: "sure" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no mistakes are the last 50." },
    {
      kind: "master",
      title: "Ask who can reach it",
      words: "Pick an empty square. If only one number can reach it, you know whose it is.",
      play: {
        clip: "only",
        holds: [[100, 1600], [200, 1900]],
        cam: "board",
        marks: [
          { at: 100, kind: "ring", on: "corner", say: "Who can reach this?", side: "left" },
          { at: 200, kind: "ring", on: "only", say: "Only the 4", side: "left" },
          { at: 200, kind: "area", on: "onlyRect" },
        ],
      },
    },
  ],
  score: { "Clean cuts": "no wrong rectangle drawn" },
  master: ["Speed", "Clean cuts"],
});
