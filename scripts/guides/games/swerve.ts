import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fly to the gold ring", words: "Get through the rocks to the ring before time runs out.", play: { ticks: [3752, 3925], cam: [0, 180, 390, 430] } },
    {
      kind: "controls",
      title: "Two thumbs fly the ship",
      words: "Hold the right for the engine. Point the nose with the left.",
      play: { clip: "Hold right to fly, left to point", cam: [0, 346, 390, 430], holds: [[500, 1100]], marks: [{ at: 500, kind: "ring", on: [264, 640, 84, 108], say: "Engine on" }] },
    },
    {
      kind: "skill",
      title: "Flick down to boost",
      words: "Fly close past rock to fill the edge of the button, then flick it down.",
      play: { clip: "Fly close, then flick down: boost", from: 850, to: 3300, holds: [[1400, 1100]], cam: [0, 346, 390, 430], marks: [{ at: 1400, kind: "ring", on: [264, 640, 84, 108], say: "Filling up", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reach the ring for 150. The last 50 are for your time." },
    {
      kind: "master",
      title: "Lift, turn, then press",
      words: "Engine off, the nose swings free. Press once the gold line fits the gap.",
      play: { clip: "Lift, swing the gold line, press", holds: [[1200, 1200]], cam: [0, 346, 390, 430] },
    },
  ],
  score: { Course: "how far you get, all of it at the ring", Time: "the sooner you finish, the more" },
  master: "Time",
});
