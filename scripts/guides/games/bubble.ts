import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Cut the coral roots", words: "What hangs from a root falls with it. Drop the treasure chests.", play: { clip: "Big drops and chests fill a seat", from: 2500, to: 4700, cam: [0, 0, 390, 480] } },
    { kind: "controls", title: "Drag to aim, let go", words: "Three of a colour pop when they touch.", play: { clip: "Drag to aim, let go to shoot", to: 3500, cam: [0, 236, 390, 540] } },
    { kind: "skill", title: "Tap a seat for big shots", words: "Good shots fill the three seats. Tap a full one to load it.", play: { clip: "Tap a full seat to load its shot", to: 4500, cam: [0, 236, 390, 540], marks: [{ at: 0, ms: 1200, kind: "ring", on: [84, 620, 62, 150], say: "The seats", side: "above" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is clearing the reef. Six chests are worth 60." },
    {
      kind: "master",
      title: "Cut one, swing the rest",
      words: "On two roots, cut one and the rest swings over. Colours that meet pop too.",
      play: { clip: "Cut one root and the rest swings", from: 1500, to: 5700, cam: [{ at: 0, on: [0, 176, 390, 600] }, { at: 3200, on: [0, 0, 390, 430], ms: 600 }] },
    },
  ],
  score: { "Bubbles cleared": "popped or dropped, your shots not counted", Treasure: "10 for each chest that falls", Shots: "clear the reef in few shots" },
  master: ["Bubbles cleared", "Shots"],
});
