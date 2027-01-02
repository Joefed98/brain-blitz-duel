import { defineGuide, type Look } from "../lib";

const FACE: Look = [0, 130, 390, 436];
const GOLD: Look = [70, 250, 180, 201];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Put the dot on the gold", words: "Press and drag to aim. Lift and the arrow flies to the dot.", play: { ticks: [79, 217], cam: FACE } },
    { kind: "controls", title: "Hold still for green", words: "The ring closes while you hold still. Too long and it shakes open again.", play: { ticks: [480, 830], cam: FACE } },
    { kind: "skill", title: "Lean against the wind", words: "It pushes the dot the way the flags fly. Drag it back to the gold.", play: { ticks: [860, 1059], cam: [0, 60, 390, 436] } },
    { kind: "score", title: "Where the 200 points are", words: "The rings your arrows hit are worth 180. The middle of the gold adds 20." },
    {
      kind: "master",
      title: "Lift as it crosses the X",
      words: "Even in the green the dot drifts. Lift just as it passes the middle.",
      play: {
        ticks: [240, 451],
        rate: [[1700, 0.45], [2650, 1]],
        tail: 900,
        cam: [{ at: 0, on: FACE }, { at: 1000, on: GOLD, ms: 700 }, { at: 2700, on: FACE, ms: 500 }],
      },
    },
  ],
  score: { "Arrow total": "the nearer the middle, the more", "Inner tens": "arrows in the X, the small ring in the gold" },
  master: "Inner tens",
});
