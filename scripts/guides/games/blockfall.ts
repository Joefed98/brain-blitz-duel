import { defineGuide, type Look } from "../lib";

/** The foot of the well, where the rows are. */
const FLOOR: Look = [0, 346, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Fill rows to clear them", words: "No gaps from wall to wall, and the whole row goes.", play: { clip: "goal", rate: [[1450, 0.6]], cam: FLOOR } },
    { kind: "controls", title: "Drag, tap, flick", words: "Drag to move it, tap to turn it, flick down to drop it.", play: { clip: "control", cam: [{ at: 0, on: [0, 0, 390, 430] }, { at: 2450, on: FLOOR, ms: 500 }] } },
    {
      kind: "skill",
      title: "Clear under loose blocks",
      words: "With nothing to hold them up they drop, and can fill more rows.",
      play: { clip: "cascade", rate: [[1900, 0.6]], cam: FLOOR },
    },
    { kind: "score", title: "Where the 200 points are", words: "All of it is rows. More at once pays far more than one at a time." },
    {
      kind: "master",
      title: "Save a gap for the bar",
      words: "Keep one column open. A long bar clears four rows, worth six single ones.",
      play: { clip: "four", holds: [[250, 1300]], cam: FLOOR, marks: [{ at: 250, kind: "ring", on: "gap", say: "Kept open", side: "left" }] },
    },
  ],
  score: { Rows: "3 for one, 7 for two, 12 for three, 18 for four at once" },
  master: "Rows",
});
