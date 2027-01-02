import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Ski to the finish line",
      words: "Go through every gate on the way. Each one you miss adds two seconds.",
      play: { ticks: [3998, 4160], cam: [{ at: 0, on: [0, 60, 390, 560] }, { at: 800, on: [0, 245, 390, 430], ms: 700 }] },
    },
    {
      kind: "controls",
      title: "Swipe down to push off",
      words: "Swipe down and lift, again and again. Once you move, drag sideways to lean.",
      play: [{ src: "demo", ticks: [62, 172], cam: [0, 330, 390, 430] }, { src: "demo", ticks: [1318, 1428], cam: [0, 240, 390, 430] }],
    },
    {
      kind: "skill",
      title: "Drag down to tuck",
      words: "Keep holding it. You go faster on the straights, but you turn wider.",
      play: { ticks: [3905, 4050], holds: [[1400, 900]], cam: [0, 240, 390, 430], marks: [{ at: 1400, kind: "say", on: [140, 490, 100, 160], say: "Tucked" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "The finish is worth 150. The last 50 are for your time." },
    {
      kind: "master",
      title: "Knock the pole flat",
      words: "Turn so close that you lean right over it. It falls, and you speed up.",
      play: {
        ticks: [838, 965],
        holds: [[1370, 1300]],
        rate: [[1050, 0.5], [1480, 1]],
        cam: [0, 220, 390, 430],
        marks: [{ at: 1370, kind: "say", on: [215, 440, 130, 130], say: "Over the pole" }],
      },
    },
  ],
  score: { Course: "how far you get, all of it at the finish", Time: "the sooner you finish, the more" },
  master: "Time",
});
