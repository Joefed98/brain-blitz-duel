import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Be first over the line", words: "Three laps, six riders. Yours wears the gold cape.", play: { clip: "Past the mark, sprint home", from: 1700, to: 4300, cam: [0, 250, 390, 430] } },
    {
      kind: "controls",
      title: "Hold low to sprint",
      words: "Press and hold the lower half. Swipe left or right to change lane.",
      play: { clip: "Swipe out, hold to sprint", cam: [0, 346, 390, 430], marks: [{ at: 1000, ms: 1900, kind: "ring", on: [10, 752, 370, 18], say: "Your energy drains" }] },
    },
    {
      kind: "skill",
      title: "Hide behind a rider",
      words: "Ride close behind in their lane. It saves your energy and fills it up.",
      play: { clip: "Ride close behind to refill", cam: [0, 346, 390, 430], marks: [{ at: 700, ms: 2300, kind: "ring", on: [10, 752, 370, 18], say: "Filling up" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finish for 150. Beat every rival to the line for the other 50." },
    {
      kind: "master",
      title: "Climb, then dive",
      words: "Swipe up in a bend to climb. Swipe down at the gold arrows to fly past.",
      play: {
        clip: "Up to climb, down to dive",
        holds: [[1700, 1100]],
        cam: [0, 330, 390, 440],
        marks: [
          { at: 380, ms: 900, kind: "say", on: [200, 560, 80, 60], say: "Swipe up", side: "below" },
          { at: 1700, kind: "say", on: [200, 560, 80, 60], say: "Gold arrows: swipe down", side: "below" },
        ],
      },
    },
  ],
  score: { Race: "all of it for finishing the three laps", "Finish time": "full if you beat every rival" },
  master: "Finish time",
});
