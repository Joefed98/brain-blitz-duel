import { defineGuide, type Look } from "../lib";

const ICE: Look = [0, 40, 382, 690];
/** Where the first slides go, and the cracked ice with the rows below it. */
const TOP: Look = [0, 40, 382, 462];
const CRACK: Look = [0, 296, 382, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Slide to the gold exit", words: "The ball never stops by itself, only when something blocks it.", play: { clip: "Reach the gold exit", from: 300, cam: ICE } },
    { kind: "controls", title: "Swipe to slide", words: "Up, down, left or right. It runs until it meets a block or the edge.", play: { clip: "first", cam: TOP } },
    { kind: "skill", title: "Save the cracked ice", words: "It breaks behind you. Any hole sends you back to the start.", play: [{ clip: "Cracked ice breaks once", from: 400, to: 2600, cam: CRACK }, { clip: "A hole sends you to the start", from: 100, to: 2500, cam: [{ at: 0, on: CRACK }, { at: 1100, on: ICE, ms: 400 }] }] },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few slides are the last 50." },
    {
      kind: "master",
      title: "Work back from the exit",
      words: "Find a place to stop that slides you in. Then work out how to stop there.",
      play: {
        clip: "back",
        holds: [[60, 1500], [120, 1700]],
        cam: ICE,
        marks: [
          { at: 60, kind: "ring", round: true, on: [[191, 57, 32, 34], [223, 627, 32, 34]] },
          { at: 60, kind: "say", on: [191, 57, 32, 34], say: "This portal leads out", side: "below" },
          { at: 120, kind: "area", on: [128, 616, 94, 56], say: "So stop on this row", side: "above" },
        ],
      },
    },
  ],
  score: { Slides: "the fewest slides, shown as par" },
  master: ["Speed", "Slides"],
});
