import { defineGuide, type Look } from "../lib";

/** The lower bridge with the tiles round it. */
const LOWER: Look = [0, 250, 390, 436];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Clear the whole table", words: "Take the tiles away in matching pairs until there are none left.", play: { clip: "goal", cam: [0, 20, 390, 640] } },
    { kind: "controls", title: "Tap two that match", words: "Both must be free: nothing on top, and the left or right side open.", play: { clip: "Tap two matching free tiles", from: 300, cam: [0, 30, 390, 650], tail: 300 } },
    {
      kind: "skill",
      title: "Lift the gold bridges",
      words: "Take its two gold-capped tiles and a bridge frees everything under it.",
      play: { clip: "Tap under a bridge to see its pair", holds: [[1000, 1500]], cam: [0, 130, 390, 560], marks: [{ at: 1000, kind: "ring", on: [[4, 158, 72, 96], [224, 582, 72, 96]], say: "Its two gold caps", side: "right" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every pair you take away pays. An empty table pays for speed too." },
    {
      kind: "master",
      title: "Pick which bridge first",
      words: "Look under it. If those tiles have partners in the open, lift that one.",
      play: {
        clip: "Lift the one whose tiles match",
        to: 4500,
        holds: [[60, 2000]],
        cam: [{ at: 0, on: [0, 140, 390, 550] }, { at: 1700, on: LOWER, ms: 600 }],
        marks: [
          { at: 60, kind: "ring", on: [[83, 408, 212, 96], [303, 158, 72, 96], [6, 368, 72, 96], [117, 574, 70, 96]] },
          { at: 60, kind: "say", on: [83, 408, 212, 96], say: "All three have a partner", side: "above" },
        ],
      },
    },
  ],
  score: { Pairs: "the same for every pair you take away", Speed: "a cleared table, the sooner the more" },
  master: "Speed",
});
