import { defineGuide, type Look } from "../lib";

/** The two rows at the top with the count over them, and the two at the foot. */
const TOP: Look = [0, 0, 390, 430];
const LOW: Look = [0, 346, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find enough trios", words: "Three tiles that go together. Reach the number at the top in time.", play: { clip: "goal", cam: TOP } },
    {
      kind: "controls",
      title: "Tap three to make a trio",
      words: "Each feature must be the same on all three, or different on all three.",
      play: {
        clip: "control",
        holds: [[60, 1500], [120, 1500]],
        cam: LOW,
        marks: [
          { at: 60, ms: 3000, kind: "ring", on: ["tile.8", "tile.9", "tile.10"] },
          { at: 60, kind: "say", on: "tile.10", say: "Same colour, fill and count", side: "above" },
          { at: 120, kind: "say", on: "tile.10", say: "Three different shapes", side: "above" },
        ],
      },
    },
    { kind: "skill", title: "Two and one is no trio", words: "If two match and the third does not, it fails and the table locks.", play: { clip: "wrong", cam: LOW, marks: [{ at: 1440, ms: 1700, kind: "say", on: "tile.7", say: "Two solid, one outlined", side: "below" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finding enough is worth 150. Speed and extra trios are the last 50." },
    {
      kind: "master",
      title: "Pick two, name the third",
      words: "Only one tile can finish any pair. Work out what it is, then look for it.",
      play: {
        clip: "third",
        holds: [[60, 1600], [120, 1500]],
        cam: LOW,
        marks: [
          { at: 60, kind: "ring", on: ["tile.6", "tile.9"] },
          { at: 60, kind: "say", on: "tile.6", say: "One red, two green: needs three purple", side: "below" },
          { at: 120, kind: "ring", on: "tile.10", say: "Here it is", side: "above" },
        ],
      },
    },
  ],
  score: { "Extra trios": "trios you find beyond the goal" },
  master: ["Speed", "Extra trios"],
});
