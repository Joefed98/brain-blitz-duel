import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Shoot down the fleet", words: "Wave after wave, then the mothership.", play: { ticks: [1488, 1592], cam: [0, 60, 390, 430], marks: [] } },
    { kind: "controls", title: "Drag to move", words: "It fires for you. Keep out of the red, and stand in the gaps.", play: { clip: "Stand in the gap", from: 1300, cam: [0, 362, 390, 430] } },
    {
      kind: "skill",
      title: "Shoot the leader first",
      words: "The gold ship guards the others. Bring it down and its powers go.",
      play: { clip: "Shoot the leader first", holds: [[500, 1100]], cam: [0, 60, 390, 430], marks: [{ at: 500, kind: "ring", on: [250, 118, 54, 46], say: "The leader", side: "below" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every ship you shoot down counts. Miss none and the waves pay 150." },
    {
      kind: "master",
      title: "Hold, then lift",
      words: "Hold until the ring is full. Lifting fires a blast and turns shots back.",
      play: {
        ticks: [985, 1150],
        holds: [[1560, 1300]],
        cam: [{ at: 0, on: [0, 362, 390, 430] }, { at: 1570, on: [0, 190, 390, 430], ms: 520 }],
        marks: [{ at: 1560, kind: "say", on: [70, 690, 90, 80], say: "Ring full: lift now", side: "right" }],
      },
    },
  ],
  score: { Waves: "every ship in the five waves", Gunship: "after the third wave", Mothership: "after the fifth", "Completion speed": "the sooner it falls, the more" },
  master: ["Gunship", "Mothership"],
});
