import { defineGuide, type Look } from "../lib";

/** The covered field's edge, where the play starts. */
const EDGE: Look = [0, 150, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Open every safe square", words: "Keep off the mines. Each number counts the mines touching it.", play: { clip: "goal", cam: [0, 346, 390, 430] } },
    {
      kind: "controls",
      title: "Hold to flag, tap to open",
      words: "This 1 touches just one covered square, so the mine must be there.",
      play: { clip: "flag", holds: [[250, 1000]], cam: EDGE, marks: [{ at: 250, kind: "ring", on: "one" }, { at: 250, kind: "area", on: "mine" }] },
    },
    { kind: "skill", title: "Tap a number to open more", words: "When its mines are flagged, one tap opens the rest of the squares round it.", play: { clip: "round", holds: [[250, 500]], cam: EDGE, marks: [{ at: 250, kind: "ring", on: "number" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is safe squares. Each mine you hit costs some accuracy." },
    {
      kind: "master",
      title: "Compare two numbers",
      words: "Both 1s touch the same two squares, so their mine is there, not in a third.",
      play: {
        clip: "compare",
        holds: [[150, 1900], [300, 1900]],
        cam: [0, 90, 390, 400],
        marks: [
          { at: 150, kind: "ring", on: "edge" },
          { at: 150, kind: "area", on: "pair" },
          { at: 150, kind: "say", on: "pair", say: "One mine in these two", side: "above" },
          { at: 300, kind: "ring", on: "beside" },
          { at: 300, kind: "area", on: "third" },
          { at: 300, kind: "say", on: "third", say: "So this one is safe", side: "above" },
        ],
      },
    },
  ],
  score: { "Safe squares": "all of it once the field is clear", Accuracy: "5 less for each mine you hit", Speed: "the sooner it is clear, the more" },
  master: ["Accuracy", "Speed"],
});
