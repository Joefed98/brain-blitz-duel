import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 0, 382, 428];
const LOW: Look = [0, 348, 382, 428];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make it all one colour", words: "Flood the whole board from two corners, before your moves run out.", play: { clip: "Fill it in the fewest moves", to: 3500, cam: [0, 24, 382, 752] } },
    {
      kind: "controls",
      title: "Tap a colour to spread it",
      words: "Row A is for the top corner, row B for the bottom. It takes what it touches.",
      play: { clip: "Touching corners join", to: 2000, holds: [[60, 1500]], cam: TOP, marks: [{ at: 60, kind: "ring", on: [32, 38, 314, 48], say: "Row A", side: "below" }] },
    },
    {
      kind: "skill",
      title: "Bring the corners together",
      words: "When the two floods join, every tap after that paints both at once.",
      play: [{ clip: "Touching corners join", from: 4800, holds: [[4860, 1100]], cam: LOW, marks: [{ at: 4860, kind: "ring", on: [304, 584, 76, 132], say: "Corner B’s flood", side: "left" }] }, { clip: "Fill it in the fewest moves", to: 1300, cam: LOW }],
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few moves are the last 50." },
    {
      kind: "master",
      title: "Reach for the far side",
      words: "Pick the colour that carries you furthest, not just the patch beside you.",
      play: { clip: "Touching corners join", from: 2300, to: 5000, holds: [[2360, 1900]], cam: TOP, marks: [{ at: 2360, kind: "ring", on: [266, 96, 113, 220], say: "Still far from both floods", side: "left" }] },
    },
  ],
  score: { Moves: "par or under for all of it" },
  master: ["Speed", "Moves"],
});
