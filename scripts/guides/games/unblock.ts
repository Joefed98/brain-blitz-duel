import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Get every glowing car home", words: "Each has a gate in its own colour. They must all be there at once.", play: { clip: "finish", cam: [0, 248, 390, 476] } },
    { kind: "controls", title: "Drag a car along its line", words: "It only goes forwards and back. One slide is one move, however far.", play: { clip: "Drag a car along its line", from: 500, to: 4100, cam: [0, 50, 390, 430] } },
    { kind: "skill", title: "Home can be in the way", words: "A car at its gate may block the next one. Pull it back and let it past.", play: { clip: "home", cam: [0, 40, 390, 430] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few moves are the last 50." },
    {
      kind: "master",
      title: "What blocks the blocker",
      words: "Work back from the gate until you find a car that can move. Start there.",
      play: {
        clip: "chain",
        holds: [[60, 800], [120, 800], [180, 900]],
        cam: [0, 44, 390, 572],
        marks: [
          { at: 60, kind: "ring", on: "red", say: "Blocks gold", side: "right" },
          { at: 120, kind: "ring", on: "long", say: "Blocks red", side: "above" },
          { at: 180, kind: "ring", on: "sky", say: "Move this first", side: "above" },
        ],
      },
    },
  ],
  score: { Moves: "the fewest slides, shown as par" },
  master: ["Speed", "Moves"],
});
