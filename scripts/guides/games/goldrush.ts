import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Bring gems to the depot", words: "The number over the digger is what you are carrying home.", play: { ticks: [3372, 3535], cam: [0, 0, 390, 430] } },
    { kind: "controls", title: "Flick and hold to dig", words: "Flick any way to go that way. Keep your finger down to keep going.", play: { clip: "Flick and hold to dig", from: 1000, to: 3650, cam: [0, 176, 390, 480] } },
    {
      kind: "skill",
      title: "Tap TNT, then move away",
      words: "It clears rock you cannot dig. Get out of the red square before it blows.",
      play: { clip: "Tap TNT, then move away", from: 250, to: 4250, rate: [[1500, 1.6], [3500, 1]], cam: [0, 322, 390, 454] },
    },
    { kind: "score", title: "Where the 200 points are", words: "A gem pays only once it is back at the depot. Deep ones pay the most." },
    {
      kind: "master",
      title: "Blast open the vault",
      words: "Deep down, two of the best gems sit walled in by rock. TNT gets you in.",
      play: {
        ticks: [700, 1014],
        holds: [[60, 1300]],
        rate: [[300, 2.2], [2950, 1]],
        cam: [0, 190, 390, 430],
        marks: [{ at: 60, kind: "ring", on: [132, 452, 88, 46], say: "Two of the best", side: "below" }],
      },
    },
  ],
  score: { Banked: "each gem’s worth: 2, 6, 15 or 30, more the deeper it lies" },
  master: "Banked",
});
