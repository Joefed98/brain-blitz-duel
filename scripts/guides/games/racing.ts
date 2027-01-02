import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Race home in two laps",
      words: "Cross the line before time runs out, as fast as you can.",
      play: { ticks: [5345, 5500], cam: [{ at: 0, on: [0, 40, 390, 430] }, { at: 1250, on: [0, 346, 390, 430], ms: 600 }] },
    },
    {
      kind: "controls",
      title: "Push up to go",
      words: "Press low down for a stick. Lean it to steer, and pull it down to brake.",
      play: [{ ticks: [322, 400], cam: [0, 300, 390, 430] }, { ticks: [578, 705], cam: [0, 300, 390, 430] }],
    },
    {
      kind: "skill",
      title: "Tap it when it turns blue",
      words: "The push button gives one burst of speed a race, on the straight.",
      play: { ticks: [2782, 2950], holds: [[880, 1100]], cam: [0, 346, 390, 430], marks: [{ at: 880, kind: "ring", round: true, on: [325, 721, 54, 54], say: "Blue: tap it", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finish both laps for 150. The last 50 are for your time." },
    {
      kind: "master",
      title: "Take the shorter lane",
      words: "A bend has a side lane. Get over early: miss the way in and you lose time.",
      play: { ticks: [3890, 4115], holds: [[1420, 1300]], cam: [0, 130, 390, 430], marks: [{ at: 1420, kind: "ring", on: [256, 146, 74, 74], say: "The way in", side: "left" }] },
    },
  ],
  score: { Race: "all of it for finishing both laps", "Finish time": "full at this circuit’s target time" },
  master: "Finish time",
});
