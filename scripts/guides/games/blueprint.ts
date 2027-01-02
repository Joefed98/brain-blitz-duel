import { defineGuide, type Look } from "../lib";

/** The shadow cards and the platform under them; the platform alone. */
const BOTH: Look = [0, 30, 382, 640];
const PLATFORM: Look = [0, 310, 382, 400];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Match every shadow", words: "Stack cubes until each shadow at the top turns gold.", play: { clip: "Every shadow matched: it is kept", cam: BOTH } },
    { kind: "controls", title: "Tap to stack a cube", words: "Tap again to go higher. Flick a stack down to take one off.", play: { clip: "Tap a square to add a cube", from: 500, cam: PLATFORM } },
    { kind: "skill", title: "Swipe to turn it round", words: "A tall stack hides the squares behind it. Turn the platform to reach them.", play: { clip: "Swipe to see the other sides", cam: PLATFORM } },
    { kind: "score", title: "Where the 200 points are", words: "Matching once is worth 150. Speed and few cubes are the last 50." },
    {
      kind: "master",
      title: "One stack, two shadows",
      words: "One tall stack can fill the front and the side. The rest can be low.",
      play: {
        clip: "Flick cubes off, down to par",
        to: 3700,
        holds: [[150, 2200]],
        cam: BOTH,
        marks: [
          { at: 150, kind: "ring", on: [[3, 84, 28, 160], [131, 84, 28, 160]] },
          { at: 150, kind: "ring", on: [144, 395, 92, 255], say: "This stack fills both", side: "below" },
        ],
      },
    },
  ],
  score: { Cubes: "full if your match uses no more cubes than par" },
  master: "Cubes",
});
