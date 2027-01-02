import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Meet goals, drop chests",
      words: "Clear the colours under the board, and bring each chest to the bottom.",
      play: { clip: "Clear below a chest", to: 3000, holds: [[300, 1000]], cam: [0, 346, 390, 430], marks: [{ at: 300, ms: 1700, kind: "ring", on: [336, 576, 46, 46], say: "Clear below it", side: "left" }, { at: 300, ms: 1700, kind: "ring", on: [14, 712, 236, 56] }] },
    },
    { kind: "controls", title: "Swap two neighbours", words: "Drag one gem onto the next to line up three of a colour.", play: { clip: "Line up three of a colour", from: 700, to: 3300, cam: [0, 190, 390, 430] } },
    { kind: "skill", title: "Line up four for a bomb", words: "Swap it or match it, and it clears everything around it.", play: { clip: "Four in a line makes a bomb", from: 600, to: 4700, cam: [0, 20, 390, 430] } },
    { kind: "score", title: "Where the 200 points are", words: "Goals and chests are most of it. Gems alone are only 40." },
    {
      kind: "master",
      title: "Use the gems above",
      words: "They fall in next. Plan a swap so they land in lines of their own.",
      play: { clip: "These gems fall in next", from: 1500, holds: [[1900, 1500]], cam: [0, 0, 390, 430], marks: [{ at: 1900, kind: "ring", on: [112, 64, 154, 38], say: "These three are about to drop", side: "below" }] },
    },
  ],
  score: { Gems: "every gem you clear", Goals: "a share for each colour goal met", Treasure: "a share for each chest brought down", Refills: "gems from above that fall into lines" },
  master: "Refills",
});
