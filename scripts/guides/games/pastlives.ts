import { defineGuide, type Look } from "../lib";

const MID: Look = [0, 220, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Collect every power cell", words: "Each life has its own cells. Take the last one and your next life begins.", play: { clip: "Take the last one to end this life", cam: MID, tail: 900 } },
    { kind: "controls", title: "Drag anywhere to run", words: "The Captain follows your finger from a distance.", play: { clip: "Drag anywhere to run to a cell", cam: MID } },
    {
      kind: "skill",
      title: "Dodge your own past",
      words: "Every life runs again as a ghost. The dots show where it is about to go.",
      play: { clip: "Now dodge the life you just lived", from: 2000, to: 4500, holds: [[2900, 1000]], cam: [0, 180, 390, 430], marks: [{ at: 2900, kind: "say", on: [180, 270, 60, 60], say: "You, one life ago", side: "above" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Cells are 150 of it. Keeping your shields and being quick are the rest." },
    {
      kind: "master",
      title: "Finish by the hollow ring",
      words: "Your next life’s first cell lights up there. Take the far cells first.",
      play: {
        clip: "End each life by the hollow ring",
        holds: [[900, 1900]],
        cam: [0, 125, 390, 530],
        marks: [
          { at: 900, kind: "ring", round: true, on: [244, 142, 46, 46], say: "Far one first", side: "below" },
          { at: 900, kind: "ring", round: true, on: [76, 432, 46, 46], say: "End over here", side: "below" },
        ],
      },
    },
  ],
  score: { Cells: "a share for every cell of every life", Shields: "a share for each one you still have at the end", Speed: "finish the last life sooner for more" },
  master: "Speed",
});
