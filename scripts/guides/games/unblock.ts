import { defineGuide } from "../lib";

export default defineGuide({
  poster: true,
  steps: [
    { kind: "goal", title: "Get every glowing car home", words: "Each has a gate in its own colour. They must all be there at once.", play: { clip: "finish", cam: [0, 40, 390, 660] } },
    { kind: "controls", title: "Drag a car along its line", words: "It only goes forwards and back. One slide is one move, however far.", play: { clip: "Drag a car along its line", from: 500, to: 4200, cam: [0, 252, 390, 440] } },
    { kind: "skill", title: "Home can be in the way", words: "A car at its gate may block the next one. Pull it back and let it past.", play: { clip: "home", cam: [0, 46, 390, 452] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few moves are the last 50." },
    {
      kind: "master",
      title: "What blocks the blocker",
      words: "Work back from the gate until you find a car that can move. Start there.",
      play: {
        clip: "chain",
        holds: [[60, 1000], [120, 1000], [180, 1000]],
        cam: [0, 40, 390, 660],
        marks: [
          { at: 60, kind: "ring", on: "long", say: "Blocks purple", side: "below" },
          { at: 120, kind: "ring", on: "short", say: "Blocks red", side: "right" },
          { at: 180, kind: "ring", on: "low", say: "Move this first", side: "right" },
        ],
      },
    },
  ],
  score: { Moves: "the fewest slides, shown as par" },
  master: ["Speed", "Moves"],
});
