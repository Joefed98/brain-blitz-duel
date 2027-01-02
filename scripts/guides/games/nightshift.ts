import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Take the gold, get out", words: "Three floors, each with gold and an exit. Then it is the van.", play: { clip: "Then get to the exit", to: 3150, cam: [0, 10, 390, 430] } },
    { kind: "controls", title: "Tap where to go", words: "He finds the way round walls and crates. Tap him to stop.", play: { clip: "Tap a tile to walk there", cam: [0, 250, 390, 430] } },
    {
      kind: "skill",
      title: "Let the light pass",
      words: "Lights follow a pattern. Wait for the gap, then go, or you start again.",
      play: { clip: "Keep out of the light", from: 300, to: 2500, holds: [[1000, 1300]], cam: [0, 60, 390, 430], marks: [{ at: 1000, kind: "say", on: [318, 370, 50, 60], say: "Wait here", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Gold and escapes are 90. Being quick is 60, and never being seen is 50." },
    {
      kind: "master",
      title: "Plan the way out first",
      words: "Taking the gold turns lights on. The hatched floor shows where they fall.",
      play: {
        ticks: [612, 830],
        holds: [[120, 1700]],
        cam: [0, 90, 390, 430],
        marks: [
          { at: 120, kind: "ring", on: [165, 180, 62, 178] },
          { at: 120, kind: "say", on: [165, 180, 62, 178], say: "Light falls here next", side: "right" },
        ],
      },
    },
  ],
  score: { "Gold and escapes": "for each gold bar, and each floor left with it", Speed: "all three floors, the sooner the more", Unseen: "for each floor left without being spotted" },
  master: ["Speed", "Unseen"],
});
