import { defineGuide, type Look } from "../lib";

/** Both plates. */
const CARDS: Look = [0, 22, 390, 742];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find the shared picture", words: "Exactly one is on both cards. Tap it.", play: { clip: "goal", holds: [[80, 1700]], cam: CARDS, marks: [{ at: 80, kind: "ring", round: true, on: ["a0", "b0"] }], tail: 500 } },
    {
      kind: "skill",
      title: "Look for the shape",
      words: "Pick a picture up top, then hunt for it below. It may be turned or resized.",
      play: {
        clip: "shape",
        holds: [[60, 1500], [120, 1500]],
        cam: CARDS,
        marks: [
          { at: 60, ms: 3000, kind: "ring", round: true, on: "a2", say: "This one", side: "left" },
          { at: 120, kind: "ring", round: true, on: "b2", say: "Turned", side: "left" },
        ],
        tail: 500,
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Quick and careful earns the last 50." },
    {
      kind: "master",
      title: "Hunt the new card",
      words: "The bottom card moves up, and you know it already. Only one is new.",
      play: {
        clip: "carry",
        holds: [[1000, 2200]],
        cam: CARDS,
        marks: [
          { at: 1000, kind: "say", on: "top", say: "You read this one below" },
          { at: 1000, kind: "say", on: "bottom", say: "Only this one is new" },
        ],
      },
    },
  ],
  score: { Accuracy: "no wrong taps" },
  master: "Speed",
});
