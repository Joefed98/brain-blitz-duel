import { defineGuide, type Look } from "../lib";

/** Round the middle of the cave, where the way ahead is. */
const CAVE: Look = [0, 172, 390, 436];

export default defineGuide({
  poster: true,
  steps: [
    { kind: "goal", title: "Run out of the cave", words: "Reach the end before time runs out. The sooner you are out, the better.", play: { ticks: [4075, 4300], cam: [{ at: 0, on: CAVE }, { at: 2400, on: [0, 70, 390, 560], ms: 400 }] } },
    { kind: "controls", title: "Tap a side to leap to it", words: "Six sides: floor, roof and walls. What glows red is dangerous.", play: { ticks: [2640, 2760], cam: CAVE } },
    {
      kind: "skill",
      title: "Run on blue crystal",
      words: "It is the fastest, and it fills his ring. A full ring smashes cracked rock.",
      play: { ticks: [2330, 2470], holds: [[1150, 1100]], cam: CAVE, marks: [{ at: 1150, kind: "say", on: [90, 440, 100, 100], say: "Cracked rock: leap at it", side: "above" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Getting out is worth 150. The last 50 are for your time." },
    {
      kind: "master",
      title: "Leap at the last moment",
      words: "The closer the danger when you leave, the bigger the kick of speed.",
      play: {
        ticks: [930, 1046],
        holds: [[740, 1600], [870, 700]],
        cam: [0, 130, 390, 470],
        marks: [{ at: 740, kind: "say", on: [40, 340, 200, 90], say: "Spikes nearly here: go now", side: "below" }],
      },
    },
  ],
  score: { Distance: "how far you get, all of it once you are out", Time: "the sooner you are out, the more" },
  master: "Time",
});
