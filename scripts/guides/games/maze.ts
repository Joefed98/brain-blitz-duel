import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Reach the flag", words: "Lead the marble through the maze before time runs out.", play: { clip: "Reach the flag", from: 1700, cam: [180, 560, 210, 235] } },
    { kind: "controls", title: "Drag along the path", words: "The marble follows your finger. Let go and it stops.", play: { clip: "Drag along the path", from: 500, cam: [0, 0, 260, 291] } },
    { kind: "skill", title: "Hold at a shut gate", words: "Keep your finger past it. The marble goes in as soon as it opens.", play: { clip: "Hold, and it goes when open", from: 300, cam: [60, 80, 220, 246] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and a short route are the last 50." },
    {
      kind: "master",
      title: "The gates mark the way",
      words: "The shortest way out runs through every gate. Plan from gate to gate.",
      play: {
        clip: "gates",
        holds: [[60, 2000]],
        cam: [{ at: 0, on: [0, 362, 390, 430] }, { at: 500, on: [60, 420, 300, 336], ms: 700 }],
        marks: [
          { at: 60, kind: "way", on: "way" },
          { at: 60, kind: "ring", round: true, on: ["gate2", "gate3", "flag"] },
        ],
      },
    },
  ],
  score: { Steps: "no more steps than the fastest way out" },
  master: ["Speed", "Steps"],
});
