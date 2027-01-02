import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 0, 390, 480];
const TARGET: [number, number, number, number] = [152, 8, 76, 50];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Land on the target exactly", words: "Your total is on the left and the target is gold. Make it, then the next.", play: { clip: "goal", cam: TOP, tail: 300 } },
    { kind: "controls", title: "Tap a falling tile", words: "It changes your total. Every target starts again from 0.", play: { clip: "control", from: 400, cam: TOP } },
    { kind: "skill", title: "Hold a tile to look first", words: "You see what it would make. Go over the target and you are back to 0.", play: { clip: "hold", holds: [[1100, 1100]], cam: TOP } },
    { kind: "score", title: "Where the 200 points are", words: "Hitting every target is worth 150. Speed and few tiles are the last 50." },
    {
      kind: "master",
      title: "Work back from the target",
      words: "Choose the tile that will finish, then build exactly what it needs.",
      play: {
        clip: "back",
        holds: [[60, 1500], [2433, 1300]],
        cam: TOP,
        marks: [
          { at: 60, kind: "ring", on: TARGET, say: "44 is 22 and a ×2", side: "below" },
          { at: 2433, kind: "ring", on: "double", say: "22 made: now double it", side: "below" },
        ],
      },
    },
  ],
  score: { Finish: "a share for every target you land on", Speed: "the sooner the last target is done, the more", "Few tiles": "full for the fewest the round needs" },
  master: "Few tiles",
});
