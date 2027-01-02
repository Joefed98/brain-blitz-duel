import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Race to the finish gate", words: "Keep the ball on the road, and keep it quick.", play: { ticks: [2990, 3110], holds: [[1650, 900]], cam: [0, 150, 390, 330], marks: [{ at: 1650, ms: 1200, kind: "ring", on: [160, 168, 60, 50], say: "The gate" }] } },
    { kind: "controls", title: "Slide to steer, tap to hop", words: "The ball is heavy, so lean in early.", play: { clip: "Tap to hop", cam: [0, 360, 390, 330] } },
    { kind: "skill", title: "Spin it in the air", words: "Swipe sideways in a hop to hook round a bend. Swipe down to slow.", play: { clip: "Swipe sideways to hook a bend", cam: [0, 360, 390, 330] } },
    { kind: "score", title: "Where the 200 points are", words: "Reach the gate for 150. The last 50 are for speed." },
    {
      kind: "master",
      title: "Roll under the road",
      words: "With speed, go over a rounded edge. Underneath is a clear, fast way past.",
      play: { clip: "Go over the edge and underneath", holds: [[1250, 900]], cam: [0, 290, 390, 330], marks: [{ at: 1250, kind: "say", on: [100, 450, 100, 90], say: "Over the edge, at speed", side: "above" }] },
    },
  ],
  score: { Course: "how far you get, all of it at the gate", Speed: "full at this course’s target time" },
  master: "Speed",
});
