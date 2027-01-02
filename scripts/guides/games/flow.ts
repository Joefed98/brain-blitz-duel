import { defineGuide } from "../lib";


export default defineGuide({
  steps: [
    { kind: "goal", title: "Join every pair of marbles", words: "The lines must also fill every square on the board.", play: { clip: "goal", cam: "board" } },
    { kind: "controls", title: "Drag marble to marble", words: "Start on a marble and draw to the other one of its colour.", play: { clip: "join", cam: "board" } },
    { kind: "skill", title: "Cross on a bridge", words: "Lines can’t cross, except straight over a bridge.", play: { clip: "bridge", cam: "board", marks: [{ at: 100, ms: 1500, kind: "ring", on: "bridge" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and not breaking lines are the last 50." },
    {
      kind: "master",
      title: "Start in the corners",
      words: "A corner has just two ways in, so a marble beside it has to fill it.",
      play: {
        clip: "corners",
        holds: [[120, 2000]],
        cam: "board",
        marks: [
          { at: 120, kind: "area", on: "corner.green", say: "This square must be filled", side: "below" },
          { at: 120, kind: "ring", round: true, on: "marble.green", say: "Only green can", side: "right" },
        ],
      },
    },
  ],
  score: { "Clean lines": "no finished line broken" },
  master: ["Speed", "Clean lines"],
});
