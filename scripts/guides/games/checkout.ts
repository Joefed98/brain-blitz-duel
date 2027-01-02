import { defineGuide, type Look } from "../lib";

const BOARD: Look = [0, 0, 390, 590];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Take each number to zero", words: "Hold and slide to aim, then let go to throw. 30 is double 15.", play: { clip: "Hold, slide, let go to throw", cam: BOARD } },
    { kind: "controls", title: "That number then closes", words: "The one you finish on scores nothing for the rest of the round.", play: { clip: "Your finishing number closes", cam: [{ at: 0, on: BOARD }, { at: 300, on: [150, 380, 240, 240], ms: 700 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Every number at zero is worth 150. Speed and few darts are most of the rest." },
    {
      kind: "master",
      title: "Save what you need later",
      words: "22 needs double 11. So finish 41 with 1 and double 20, and 11 stays open.",
      play: [
        { clip: "save", holds: [[200, 2200]], cam: BOARD, marks: [{ at: 200, kind: "ring", on: "d11", round: true }, { at: 200, kind: "say", on: "d11", say: "22 needs this", side: "above" }] },
        { clip: "last", cam: BOARD },
      ],
    },
  ],
  score: { "Fewest darts": "no dart more than the round needs", "No busts": "never going past a number" },
  master: "Finish",
});
