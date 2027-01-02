import { defineGuide, type Look } from "../lib";

const BOARD: Look = [0, 24, 382, 424];
const LOW: Look = [0, 200, 382, 424];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill every free square", words: "Fit all the pieces in round the gold pegs.", play: { clip: "Fill every square", to: 3900, cam: [{ at: 0, on: LOW }, { at: 700, on: BOARD, ms: 800 }] } },
    { kind: "controls", title: "Tap to turn, drag to place", words: "Double-tap a piece to flip it over.", play: { clip: "Tap to turn, double-tap to flip", cam: [{ at: 0, on: [0, 340, 382, 424] }, { at: 600, on: [0, 60, 382, 424], ms: 800 }] } },
    {
      kind: "skill",
      title: "Match stud to socket",
      words: "A stud only goes into a socket of the same shape.",
      play: {
        clip: "Match stud to socket",
        holds: [[80, 1500]],
        cam: [{ at: 0, on: [0, 246, 382, 424] }, { at: 400, on: [0, 60, 382, 424], ms: 800 }],
        marks: [
          { at: 80, kind: "ring", round: true, on: [121, 573, 36, 36], say: "Stud", side: "right" },
          { at: 80, kind: "ring", round: true, on: [84, 320, 36, 36], say: "Socket", side: "right" },
        ],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no clashes are the last 50." },
    {
      kind: "master",
      title: "Place the big piece first",
      words: "The widest shape fits in very few places. Small ones fit almost anywhere.",
      play: {
        clip: "first",
        holds: [[60, 1300], [120, 1500]],
        cam: [{ at: 0, on: [0, 170, 382, 424] }, { at: 700, on: BOARD, ms: 800 }],
        marks: [
          { at: 60, kind: "ring", on: "big" },
          { at: 120, kind: "ring", on: ["home.0", "home.1", "home.2"] },
          { at: 120, kind: "say", on: "home.2", say: "Its middle can only go here", side: "below" },
        ],
      },
    },
  ],
  score: { "Clean fit": "no piece dropped where it clashes" },
  master: "Speed",
});
