import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Claim the board", words: "Cut off three quarters of it, and keep the sparks off your wire.", play: { clip: "Claim 75% to win", from: 1000, cam: [0, 250, 390, 526] } },
    { kind: "controls", title: "Swipe out, then get home", words: "You draw a wire as you go. Reach an edge and the part you cut off is yours.", play: { clip: "Swipe out, cut back to an edge", from: 350, cam: "low" } },
    { kind: "skill", title: "Cage a spark", words: "Shut one in a small pocket and it goes out. Now you are charged.", play: { clip: "Shut a spark in to cage it", holds: [[1450, 600]], cam: "low" } },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is cuts. Twice the land pays four times as much." },
    {
      kind: "master",
      title: "Strike the empty side",
      words: "A charged swipe cuts right across. Wait until one side has no sparks.",
      play: {
        clip: "Charged: swipe for lightning",
        cam: "top",
        holds: [[520, 1700]],
        marks: [
          { at: 520, kind: "area", on: [6, 24, 378, 236] },
          { at: 520, kind: "say", on: [6, 24, 378, 236], say: "No sparks up here", side: "below" },
        ],
      },
    },
  ],
  score: {
    Cuts: "one big cut beats many small ones",
    Cages: "10 for each spark, for three of them",
    "Gold beacons": "10 for each of the three you take",
    Time: "claim three quarters sooner for more",
  },
  rows: [{ name: "Lives left", points: 10, how: "5 for each life you never needed" }],
  master: ["Cuts", "Cages"],
});
