import { defineGuide, type Look } from "../lib";

/** The lower half of the table with the dial under it. */
const DIAL: Look = [0, 258, 390, 480];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Roll each marble home", words: "Every marble into the cup of its own colour, maze after maze.", play: { clip: "Each marble to its own cup", from: 2100, cam: [0, 60, 390, 430] } },
    { kind: "controls", title: "Drag the dial to lean", words: "The table tips that way. Drag further and it tips more.", play: { clip: "Drag the dial to lean the table", cam: DIAL } },
    { kind: "skill", title: "Roll over the key", words: "It opens the gate of its own colour. No key, no way through.", play: { clip: "A key opens its gate", from: 700, to: 3900, cam: DIAL, marks: [{ at: 2700, ms: 1200, kind: "ring", on: [44, 326, 44, 40], say: "Open", side: "right" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Bringing marbles home is most of it. Beating each maze’s time is the rest." },
    {
      kind: "master",
      title: "Lean back to stop it",
      words: "A marble keeps rolling on its own. Tip the other way and it stops.",
      play: {
        ticks: [1246, 1320],
        rate: [[0, 0.6]],
        tail: 400,
        holds: [[800, 1900]],
        cam: DIAL,
        marks: [
          { at: 800, kind: "say", on: [170, 315, 30, 30], say: "Rolling left", side: "left" },
          { at: 800, kind: "say", on: [150, 640, 90, 90], say: "Leaning right", side: "right" },
        ],
      },
    },
  ],
  score: { Mazes: "a share for each maze with every marble home", "Par times": "a share for each maze done inside its own time" },
  master: ["Mazes", "Par times"],
});
