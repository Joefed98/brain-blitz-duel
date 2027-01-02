import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 34, 382, 436];
const CUPS: Look = [0, 342, 382, 436];
/** A marble of the queue: the first to drop is the nearest the chute. */
const queue = (n: number): [number, number, number, number] => [160 - (n - 1) * 32 - 15, 60, 30, 30];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Send each marble home", words: "Its cup has its colour. Tap paddles to turn them, then press Go.", play: { clip: "control", cam: [{ at: 0, on: TOP }, { at: 1650, on: CUPS, ms: 600 }] } },
    { kind: "controls", title: "Each marble flips them", words: "A paddle sends one marble its way, then turns to face the other.", play: { clip: "run", cam: [{ at: 0, on: TOP }, { at: 2900, on: CUPS, ms: 800 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Every marble home on one Go is worth 150. Speed and few changes add 50." },
    {
      kind: "master",
      title: "Split the queue in two",
      words: "Every other marble leaves the top paddle the same way. Plan them as a group.",
      play: {
        clip: "plan",
        holds: [[300, 2500]],
        cam: [{ at: 0, on: TOP }, { at: 2050, on: CUPS, ms: 600 }, { at: 3300, on: TOP, ms: 600 }, { at: 5300, on: CUPS, ms: 800 }],
        marks: [{ at: 300, kind: "ring", on: [queue(1), queue(3), queue(5)] }, { at: 300, kind: "say", on: queue(3), say: "1, 3 and 5 all go right", side: "below" }],
      },
    },
  ],
  score: { Changes: "few paddles changed, with no extra Gos" },
  master: "Changes",
});
