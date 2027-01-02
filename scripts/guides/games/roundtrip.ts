import { defineGuide, type Look } from "../lib";

/** The map, and its foot with the buttons. */
const MAP: Look = [0, 40, 382, 690];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Join every town in a loop", words: "Start at S, visit them all and come home. The shorter the better.", play: { clip: "Close the loop, press Finish", from: 500, to: 4300, cam: [0, 40, 382, 736] } },
    { kind: "controls", title: "Drag from town to town", words: "The pen rides above your thumb. Lift it and carry on when you like.", play: { clip: "Drag from S to every town", from: 900, to: 4900, cam: [0, 300, 382, 430] } },
    { kind: "skill", title: "Untangle a crossing", words: "Lines that cross can nearly always be shorter. Undo, and go another way.", play: { clip: "Legs cross? Look again", from: 900, to: 4800, cam: [0, 40, 382, 560] } },
    { kind: "score", title: "Where the 200 points are", words: "Closing the loop is worth 150. Short and quick are 25 each." },
    {
      kind: "master",
      title: "Follow the edge round",
      words: "Take the outside towns in order, and dip in for the rest on the way.",
      play: { clip: "edge", holds: [[200, 1300]], cam: MAP, marks: [{ at: 200, ms: 6000, kind: "ring", round: true, on: ["edge0", "edge1", "edge2", "edge3", "edge4", "edge5"] }, { at: 200, kind: "say", on: "edge1", say: "Take these in order", side: "below" }] },
    },
  ],
  score: { "Loop closed": "every town joined, and back to S", Length: "all of it only for the shortest loop there is", Speed: "the sooner you close it, the more" },
  master: "Length",
});
