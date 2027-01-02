import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Hold the wall", words: "Wreck every tank before it gets to you.", play: { ticks: [835, 985], cam: [20, 180, 350, 386] } },
    { kind: "controls", title: "Drag to aim, lift to fire", words: "The word by the crosshair is the part you will hit.", play: { clip: "Cannon: stop it firing", from: 100, holds: [[1230, 700]], cam: [30, 180, 300, 331] } },
    {
      kind: "skill",
      title: "Reload in the green",
      words: "Swipe down to reload. Tap in the green and it takes half the time.",
      play: { clip: "Swipe down, tap in the green", from: 250, holds: [[1540, 1000]], cam: [60, 215, 300, 331], marks: [{ at: 1540, kind: "ring", round: true, on: [194, 276, 44, 44], say: "Tap now", side: "right" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is the armour you shoot off. Keep the base standing for the rest." },
    {
      kind: "master",
      title: "Fire through the gap",
      words: "Cut the tracks and it stops. Every shell through the gap counts double.",
      play: { ticks: [515, 795], holds: [[1250, 1100]], rate: [[1260, 1.5], [3000, 1]], cam: [55, 200, 280, 309], marks: [{ at: 1250, kind: "ring", on: [146, 340, 90, 30], say: "The gap glows", side: "above" }] },
    },
  ],
  score: { Armour: "a share for every point of tank armour destroyed", "Base health": "what the base has left, if it lasts all five waves" },
  master: "Armour",
});
