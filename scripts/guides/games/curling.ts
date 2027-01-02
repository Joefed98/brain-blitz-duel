import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Stop nearest the middle",
      words: "You have four stones. Beat the reds to the centre of the rings.",
      play: { clip: "rest", to: 1410, holds: [[1380, 1900]], cam: [0, 180, 390, 430], marks: [{ at: 1380, kind: "say", on: [165, 226, 60, 10], say: "Yellow is yours, and nearest" }] },
    },
    { kind: "controls", title: "Drag to aim", words: "The gold ghost shows where you want to stop. Find a clear way past the reds.", play: { clip: "aim", holds: [[0, 400]], cam: [0, 130, 390, 420] } },
    {
      kind: "skill",
      title: "Push to the white mark",
      words: "Push up from your stone. Let go when you reach the mark.",
      play: { clip: "push", to: 2100, holds: [[1290, 1200]], cam: [0, 380, 390, 396], marks: [{ at: 1290, kind: "say", on: [345, 480, 30, 24], say: "Let go", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every stone counts, and pays again if it is still there at the end." },
    {
      kind: "master",
      title: "Sweep the frost",
      words: "Frost stops a stone short. Hold to sweep, and let go when the rings meet.",
      play: [
        {
          clip: "sweep",
          holds: [[570, 900], [1425, 1000]],
          cam: [0, 120, 390, 430],
          marks: [
            { at: 570, kind: "say", on: [165, 470, 60, 60], say: "Frost ahead: hold" },
            { at: 1425, kind: "say", on: [165, 470, 60, 60], say: "The rings meet: let go" },
          ],
        },
        { clip: "rest", to: 1560, cam: [0, 180, 390, 430] },
      ],
    },
  ],
  score: { Stones: "up to 30 each, full in the middle", "Final house": "20 for each stone left in the rings" },
  master: "Stones",
});
