import { defineGuide, type Look } from "../lib";

/** The wheel with the word under it. */
const WHEEL: Look = [0, 98, 382, 606];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make words to the target", words: "Each word takes its worth off the number at the top.", play: { clip: "goal", to: 4300, cam: [{ at: 0, on: WHEEL }, { at: 1750, on: [0, 0, 382, 430], ms: 600 }] } },
    {
      kind: "controls",
      title: "Use the middle letter",
      words: "Tap letters, then Enter. Every word needs the gold one in the middle.",
      play: { clip: "control", cam: [0, 98, 382, 682] },
    },
    {
      kind: "skill",
      title: "Long words pay best",
      words: "Each letter has 3 uses, its beads. A long word earns far more from each.",
      play: {
        clip: "long",
        holds: [[2650, 1300]],
        cam: WHEEL,
        marks: [{ at: 2650, kind: "ring", on: [262, 650, 62, 36], say: "7 for one word. NIGHT made 2", side: "above" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reaching the target is worth 150. Speed and few letters used do the rest." },
    {
      kind: "master",
      title: "Find the every-tile word",
      words: "Spot an ending like ING, then find its front. The word costs no uses.",
      play: {
        clip: "every",
        holds: [[150, 1600]],
        cam: [{ at: 0, on: WHEEL }, { at: 3250, on: [0, 0, 382, 430], ms: 600 }],
        marks: [
          { at: 150, kind: "ring", round: true, on: ["tile.I", "tile.N", "tile.G"] },
          { at: 150, kind: "say", on: "tile.N", say: "ING. What goes in front?", side: "below" },
        ],
      },
    },
  ],
  score: { "Letter uses": "reach the target on few letter uses" },
  master: ["Letter uses", "Speed"],
});
