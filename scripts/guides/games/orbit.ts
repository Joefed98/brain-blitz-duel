import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Reach the sun", words: "Hop from planet to planet until you get there.", play: { ticks: [1835, 2000], cam: [0, 180, 390, 430] } },
    {
      kind: "controls",
      title: "Tap to launch",
      words: "The rocket circles by itself. Tap as it faces the next planet.",
      play: { clip: "Tap to launch", from: 200, holds: [[1100, 900]], cam: [0, 346, 390, 430], marks: [{ at: 1100, kind: "ring", round: true, on: [196, 458, 96, 96], say: "Aim for this", side: "left" }] },
    },
    {
      kind: "skill",
      title: "Fly past a small moon",
      words: "Go through its pale ring and it slings you on faster. Don’t touch the moon.",
      play: { src: "demo", ticks: [1085, 1200], rate: [[500, 0.45], [1150, 1]], cam: [0, 346, 390, 430] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reach the sun for 150. The last 50 are for getting there sooner." },
    {
      kind: "master",
      title: "Skip a planet",
      words: "Circle longer and the flame grows. A full charge can fly past one.",
      play: {
        src: "demo",
        ticks: [340, 500],
        holds: [[1050, 1200]],
        rate: [[1060, 0.6], [1900, 1]],
        cam: [0, 346, 390, 430],
        marks: [{ at: 1050, kind: "ring", round: true, on: [196, 398, 88, 62], say: "Two planets on" }],
      },
    },
  ],
  score: { Course: "how far you get, all of it at the sun", Speed: "the sooner you reach the sun, the more" },
  master: "Speed",
});
