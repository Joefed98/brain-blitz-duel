import { defineGuide, type Look } from "../lib";

/** The top scale and the tray. */
const TOP: Look = [0, 36, 390, 462];
/** The tray and the scale under it. */
const LOW: Look = [0, 372, 390, 420];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Level every scale", words: "Hang your weights until both sides pull the same.", play: { clip: "goal", cam: [{ at: 0, on: LOW }, { at: 1650, on: TOP, ms: 650 }] } },
    { kind: "controls", title: "Tap a weight, then a hole", words: "All the scales share one tray of weights.", play: { clip: "Tap a weight, then a hole", from: 300, cam: TOP } },
    {
      kind: "skill",
      title: "Further out pulls harder",
      words: "A weight pulls by its own number times the number of its hole.",
      play: { clip: "Further out pulls harder", holds: [[1900, 1300]], cam: TOP, marks: [{ at: 1900, kind: "ring", on: [[302, 106, 32, 30], [294, 220, 48, 60]] }, { at: 1900, kind: "say", on: [294, 220, 48, 60], say: "6 × 3 pulls 18", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Levelling them all is worth 150. Be quick, and waste no hangs." },
    {
      kind: "master",
      title: "Find what is missing",
      words: "See how much each scale still needs, then pick the weight that makes it.",
      play: {
        clip: "Use every weight, all level",
        from: 1400,
        to: 5400,
        holds: [[1500, 2000]],
        cam: [{ at: 0, on: TOP }, { at: 2800, on: LOW, ms: 600 }],
        marks: [
          { at: 1500, kind: "ring", on: [204, 46, 172, 28], say: "12 short", side: "below" },
          { at: 1500, kind: "ring", on: [245, 378, 48, 64], say: "3 on hole 4 makes 12", side: "above" },
        ],
      },
    },
  ],
  score: { "Par hangs": "hang each weight only once" },
  master: ["Speed", "Par hangs"],
});
