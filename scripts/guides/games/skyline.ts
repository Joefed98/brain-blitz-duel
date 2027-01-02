import { defineGuide, type Look } from "../lib";

/** The tower with the crane's load over it. */
const TOWER: Look = [0, 310, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Build as tall as you can", words: "Every floor that is standing adds to your height.", play: { ticks: [596, 700], cam: TOWER, tail: 900 } },
    {
      kind: "controls",
      title: "Tap to let it go",
      words: "The floor flies on the way it was swinging, so let go early.",
      play: { clip: "Tap to let the floor go", from: 500, to: 3200, holds: [[1690, 1000]], cam: TOWER, marks: [{ at: 1690, kind: "say", on: [215, 470, 150, 50], say: "Let go here", side: "below" }] },
    },
    { kind: "skill", title: "Hang one over, it tips", words: "A floor over the edge tips the tower. Leave it too long and it snaps off.", play: { clip: "Hang one over: the tower tips", from: 500, cam: TOWER, tail: 900 } },
    { kind: "score", title: "Where the 200 points are", words: "Height is most of it. Floors that sit level or balance pay extra." },
    {
      kind: "master",
      title: "Balance it with the next",
      words: "Hang the next floor over the other edge. Both stay, and the roof is wider.",
      play: {
        clip: "Hang the next the other way",
        from: 1000,
        holds: [[1400, 1500]],
        cam: TOWER,
        marks: [
          { at: 1400, kind: "ring", on: [176, 598, 150, 40] },
          { at: 1400, kind: "say", on: [176, 598, 150, 40], say: "Hangs right, so go left", side: "above" },
        ],
      },
    },
  ],
  score: { Height: "a share for every floor that stands", "Level floors": "for floors that sit evenly, or balance as a pair" },
  master: ["Height", "Level floors"],
});
