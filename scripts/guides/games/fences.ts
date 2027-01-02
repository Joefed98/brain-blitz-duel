import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Draw one closed loop", words: "It never branches or crosses, and every number must be right.", play: { clip: "Close one loop to win", cam: "board" } },
    { kind: "controls", title: "Tap an edge for a line", words: "A number is how many of its sides the loop uses. Drag to draw several.", play: [{ clip: "A number counts its lines", from: 500, to: 3600, cam: "board" }, { clip: "Drag to draw several", from: 200, to: 2700, cam: "board" }] },
    { kind: "skill", title: "Twins go together", words: "Two edges with the same tag are both in the loop, or both out of it.", play: { clip: "Same tag: both on or both off", from: 300, cam: "board" } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong strokes are the last 50." },
    {
      kind: "master",
      title: "Look for dead ends",
      words: "A line must be able to go on. Where it can’t, leave that edge out.",
      play: {
        clip: "dead end",
        holds: [[60, 1000], [120, 1700]],
        cam: "around",
        marks: [
          { at: 60, kind: "ring", on: ["zero.0", "zero.1"] },
          { at: 60, kind: "say", on: "zero.1", say: "No lines round a 0", side: "below" },
          { at: 120, kind: "ring", on: "dead", say: "A line here would be stuck", side: "above" },
        ],
      },
    },
  ],
  score: { "Clean strokes": "no stroke that breaks a rule" },
  master: ["Speed", "Clean strokes"],
});
