import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 20, 382, 428];
const LOW: Look = [0, 348, 382, 428];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Crack the safe", words: "Work out the code, set it on the dials and press Try.", play: [{ clip: "Turn the dials to the code", from: 2700, cam: LOW }, { clip: "Press Try to crack it", to: 2500, cam: LOW, marks: [{ at: 900, kind: "ring", on: [10, 490, 362, 171], say: "Open", side: "above" }] }] },
    { kind: "controls", title: "Tap a key to open a clue", words: "You have only a few keys, so choose which clues to open.", play: { clip: "Tap a key to open a clue", to: 2700, holds: [[60, 600]], cam: TOP } },
    {
      kind: "skill",
      title: "The circles are dials",
      words: "This clue says that dial 2 and dial 4 add up to 4.",
      play: {
        clip: "Tap a key to open a clue",
        from: 2700,
        holds: [[2760, 2800]],
        cam: [0, 220, 382, 428],
        marks: [{ at: 2760, kind: "ring", on: [196, 246, 180, 56] }, { at: 2760, kind: "ring", on: [[104, 436, 80, 232], [286, 436, 80, 232]] }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Opening it is worth 150. Speed and no extra keys are the last 50." },
    {
      kind: "master",
      title: "Pair a sum with a gap",
      words: "Ask both about the same two dials, and you know both of their numbers.",
      play: {
        clip: "Open clues until one code is left",
        from: 250,
        holds: [[1500, 1900]],
        cam: TOP,
        marks: [{ at: 1500, kind: "ring", on: [196, 156, 184, 146], say: "4 in all and 4 apart: 4 and 0", side: "below" }],
      },
    },
  ],
  score: { "Clean crack": "only your free keys, and no wrong try" },
  master: ["Speed", "Clean crack"],
});
