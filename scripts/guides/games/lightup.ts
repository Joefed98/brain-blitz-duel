import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Light every square", words: "A lamp lights its row and column, as far as a wall.", play: { clip: "goal", cam: "board" } },
    { kind: "controls", title: "Tap to place a lamp", words: "A wall’s number is how many lamps touch it. This 2 has just two open sides.", play: { clip: "two", holds: [[100, 1000]], cam: "board", marks: [{ at: 100, kind: "ring", on: "two" }] } },
    { kind: "skill", title: "Lamps must not meet", words: "Two that shine on each other turn red.", play: { clip: "Lamps must not see each other", to: 2700, cam: "board" } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong lamps are the last 50." },
    {
      kind: "master",
      title: "Ask who can light it",
      words: "Pick a dark square and rule lamps out. One place left is where a lamp goes.",
      play: {
        clip: "only",
        holds: [[60, 1500], [120, 1700]],
        cam: "board",
        marks: [
          { at: 60, ms: 3200, kind: "ring", on: "dark" },
          { at: 60, kind: "say", on: "under", say: "What can light this?", side: "below" },
          { at: 120, kind: "ring", on: "only" },
          { at: 120, kind: "area", on: ["zero.0", "zero.1"] },
          { at: 120, kind: "say", on: "under", say: "Only here: 0s and light rule out the rest", side: "below" },
        ],
      },
    },
  ],
  score: { "Clean board": "no lamp left on a wrong square" },
  master: ["Speed", "Clean board"],
});
