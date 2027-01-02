import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Swing to the flag", words: "Cross the jungle from ring to ring before time runs out.", play: { ticks: [4205, 4400], cam: [0, 120, 390, 430] } },
    {
      kind: "controls",
      title: "Hold to catch, lift to fly",
      words: "Hold anywhere and he takes the lit ring. Lift your thumb to let go.",
      play: { clip: "Hold to catch, lift to fly", cam: [0, 225, 390, 430] },
    },
    {
      kind: "skill",
      title: "Drag down to go faster",
      words: "It pulls the rope in. Do it as he swings through the bottom.",
      play: { clip: "Drag down to pull for speed", holds: [[300, 1100]], cam: [0, 220, 390, 430], marks: [{ at: 300, kind: "say", on: [270, 545, 60, 70], say: "Drag down here", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Reach the flag for 150. The last 50 are for your time." },
    {
      kind: "master",
      title: "Lift in the gold",
      words: "Keep pulling to loop a brass wheel. It lights gold: lift, and it throws you.",
      play: { src: "demo", ticks: [850, 1076], holds: [[2467, 1300]], cam: [0, 150, 390, 430], marks: [{ at: 2467, kind: "ring", round: true, on: [20, 300, 136, 136], say: "Gold: lift now", side: "right" }] },
    },
  ],
  score: { Course: "how far you get, all of it at the flag", Time: "the sooner you get there, the more" },
  master: "Time",
});
