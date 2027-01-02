import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Break the whole wall",
      words: "Every brick, before time runs out.",
      play: [{ clip: "half", cam: [0, 10, 390, 430] }, { clip: "last", cam: [0, 10, 390, 430] }],
    },
    {
      kind: "controls",
      title: "Drag, then tap",
      words: "Slide the paddle. Tap to launch the ball.",
      play: { clip: "control", cam: [{ at: 0, on: "low" }, { at: 1500, on: [0, 20, 390, 416], ms: 900 }] },
    },
    {
      kind: "skill",
      title: "Stand still for gold",
      words: "Get under the ball early and wait. It leaves gold and breaks five bricks.",
      play: {
        ticks: [260, 452],
        holds: [[300, 1000], [930, 600]],
        cam: [{ at: 0, on: [0, 330, 390, 446] }, { at: 930, on: [0, 20, 390, 446], ms: 700 }],
        marks: [{ at: 300, ms: 1600, kind: "ring", on: "still.paddle", say: "Already here, not moving" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Gold hits are worth more than clearing the wall and speed together." },
    {
      kind: "master",
      title: "Aim the gold ball",
      words: "Land it off centre and it leaves at a slant. Send it where bricks are thick.",
      play: {
        clip: "aim",
        holds: [[2500, 1700]],
        cam: [{ at: 0, on: [0, 330, 390, 446] }, { at: 2560, on: [0, 20, 390, 446], ms: 700 }],
        marks: [{ at: 2500, kind: "way", on: "aim.way" }, { at: 2500, kind: "say", on: "aim.ball", say: "Left of centre", side: "right" }],
      },
    },
  ],
  score: { Bricks: "the share of the wall you break", "Charged hits": "gold-ball hits, full at half the wall", "Wall cleared": "every brick gone", Speed: "the sooner it is gone, the more" },
  master: "Charged hits",
});
