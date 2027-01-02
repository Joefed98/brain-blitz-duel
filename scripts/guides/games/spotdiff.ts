import { defineGuide, type Look } from "../lib";

const BOTH: Look = [0, 16, 390, 712];
/** One strip of the scene, in the top picture and in the one under it. */
const strip = (y: number, h: number): [number, number, number, number][] => [[2, y, 386, h], [2, y + 352, 386, h]];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find what is different", words: "Two pictures, almost the same. Find every change to get the next pair.", play: { clip: "Find all six for the next picture", to: 3600, cam: BOTH } },
    { kind: "controls", title: "Tap what changed", words: "Tap it in either picture. It is ringed in both.", play: { clip: "Tap what changed, in either panel", cam: BOTH } },
    { kind: "skill", title: "Look before you tap", words: "A tap where nothing changed costs points.", play: { clip: "Wrong taps cost points", cam: BOTH } },
    { kind: "score", title: "Where the 200 points are", words: "Finding every difference is worth 150. Speed and no wrong taps add 50." },
    {
      kind: "master",
      title: "Search in strips",
      words: "Check one strip against its twin, then move down. You never look twice.",
      play: {
        clip: "Compare the two panels",
        cam: BOTH,
        holds: [[3600, 1800]],
        marks: [
          { at: 150, ms: 1200, kind: "ring", on: strip(30, 84) },
          { at: 1400, ms: 1200, kind: "ring", on: strip(116, 84) },
          { at: 2650, ms: 2750, kind: "ring", on: strip(202, 84) },
          { at: 3600, kind: "ring", on: [[88, 242, 42, 42], [88, 594, 42, 42]], round: true },
          { at: 3600, kind: "say", on: [88, 594, 42, 42], say: "Red, but green here", side: "below" },
        ],
      },
    },
  ],
  score: { Accuracy: "no taps where nothing changed" },
  master: "Speed",
});
