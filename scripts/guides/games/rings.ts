import { defineGuide, type Look } from "../lib";

/** Every ring, and the arrows beside the one picked. */
const PLATE: Look = [0, 90, 390, 620];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Every jewel on its mark", words: "Turn the rings until each jewel meets the mark of its colour.", play: { clip: "goal", cam: PLATE } },
    { kind: "controls", title: "Tap a ring, hold an arrow", words: "Holding shows where the jewels would land. Let go to turn it.", play: { clip: "turn", cam: PLATE } },
    { kind: "skill", title: "Its neighbours turn back", words: "Rings it touches go the other way, and a small one goes twice as far.", play: { clip: "back", cam: PLATE } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few turns are the last 50." },
    {
      kind: "master",
      title: "Let a finished one move",
      words: "It can be the shortest way. A later turn brings them both back home.",
      play: {
        clip: "home",
        holds: [[60, 1500]],
        cam: PLATE,
        marks: [
          { at: 60, kind: "ring", round: true, on: ["orange", "blue"] },
          { at: 60, kind: "say", on: [40, 150, 130, 30], say: "Home, but both must move", side: "above" },
        ],
      },
    },
  ],
  score: { Par: "the fewest turns" },
  master: ["Speed", "Par"],
});
