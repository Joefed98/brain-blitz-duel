import { defineGuide, type Look } from "../lib";

/** A card and the row of objects under it. */
const ALL: Look = [0, 60, 390, 700];
const CARD: [number, number, number, number] = [16, 62, 358, 556];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Grab the one right object", words: "Every card has one in the row below. Is a picture in its own colour? Tap it.", play: { clip: "True colour? Tap it", cam: ALL, tail: 400 } },
    { kind: "skill", title: "None in its own colour?", words: "Tap the object whose shape and colour are both missing from the card.", play: { clip: "None? Tap what is missing", cam: ALL, marks: [{ at: 700, ms: 1000, kind: "ring", round: true, on: "token4" }], tail: 300 } },
    { kind: "skill", title: "A wrong grab costs you", words: "You lose the card, and some of the points for accuracy. So look again.", play: { clip: "A wrong tap loses the card", to: 3600, cam: ALL } },
    { kind: "score", title: "Where the 200 points are", words: "Getting enough cards right is worth 150. Speed and no misses are the rest." },
    {
      kind: "master",
      title: "Each picture rules out two",
      words: "Cross off its shape and its colour. Do that for each and one is left.",
      play: {
        clip: "left",
        fresh: true,
        cam: ALL,
        marks: [
          { at: 150, ms: 800, kind: "dim", on: [CARD, "token2", "token3", "token4"] },
          { at: 150, ms: 800, kind: "say", on: "token0", say: "Not the gem, not the boot", side: "above" },
          { at: 950, ms: 1000, kind: "dim", on: [CARD, "token3"] },
          { at: 950, ms: 900, kind: "say", on: "token3", say: "Not the shell, not the key", side: "above" },
          { at: 2250, ms: 700, kind: "dim", on: [CARD, "token1", "token2", "token4"] },
          { at: 2950, ms: 950, kind: "dim", on: [CARD, "token2"] },
        ],
      },
    },
  ],
  score: { Accuracy: "no wrong grabs, and no card left to run out" },
  master: "Speed",
});
