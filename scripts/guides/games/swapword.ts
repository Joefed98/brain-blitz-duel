import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make every word read", words: "Across and down, until every tile is gold.", play: { clip: "goal", cam: "board" } },
    { kind: "controls", title: "Drag to swap two tiles", words: "Drop one on another and they change places. Gold is home.", play: { clip: "control", cam: "board" } },
    {
      kind: "skill",
      title: "Read the colours",
      words: "Gold is home. Mint is in this word, in another square. Cream is not.",
      play: {
        clip: "colours",
        holds: [[100, 1700], [150, 1700], [200, 1700]],
        cam: "board",
        marks: [
          { at: 100, kind: "ring", on: "tile.1", say: "Gold: home", side: "right" },
          { at: 150, kind: "ring", on: "tile.0", say: "Mint: in SWAN, but not here", side: "below" },
          { at: 200, kind: "ring", on: "tile.4", say: "Cream: not in this word", side: "right" },
        ],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. The last 50 are for speed and wasting no swaps." },
    {
      kind: "master",
      title: "One swap, two golds",
      words: "Find two tiles that want each other’s squares. One swap sends both home.",
      play: { clip: "pair", holds: [[60, 1700]], cam: "board", marks: [{ at: 60, kind: "ring", on: ["tile.2", "tile.13"] }, { at: 60, kind: "say", on: "tile.13", say: "Each wants the other’s square" }] },
    },
  ],
  score: { Swaps: "no swap wasted" },
  master: "Swaps",
});
