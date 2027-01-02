import { defineGuide, type Look } from "../lib";

const ALL: Look = [0, 0, 390, 572];
const BOARD: Look = [0, 170, 390, 410];
/** The count of the region with 1 in it. */
const GREEN: [number, number, number, number] = [164, 7, 56, 26];

export default defineGuide({
  steps: [
    { kind: "goal", title: "One path, every square", words: "Drag from square to square, slants too. Reach each number on its step.", play: { clip: "Drag from 1, slants count too", cam: BOARD } },
    { kind: "controls", title: "Match the counts on top", words: "Each colour wants so many crossings. One crossing counts for both sides.", play: { clip: "A crossing counts for both regions", cam: [{ at: 0, on: BOARD }, { at: 250, on: ALL, ms: 600 }], marks: [{ at: 1050, ms: 1900, kind: "ring", on: GREEN }] } },
    { kind: "skill", title: "Red is one too many", words: "Green wanted one crossing, and going back in made more.", play: { clip: "Red: one crossing too many", cam: ALL, marks: [{ at: 1250, kind: "ring", on: GREEN }] } },
    { kind: "score", title: "Where the 200 points are", words: "Filling it, every count right, is worth 150. Speed and a clean path add 50." },
    {
      kind: "master",
      title: "Crossed once? Fill it all",
      words: "Green may be crossed only once. So leave no square behind when you go.",
      play: {
        clip: "whole",
        to: 7700,
        holds: [[300, 1700]],
        cam: [{ at: 0, on: BOARD }, { at: 6100, on: ALL, ms: 700 }],
        marks: [{ at: 300, kind: "area", on: "region" }, { at: 300, kind: "say", on: "region", say: "Fill all of green first", side: "below" }],
      },
    },
  ],
  score: { "Clean path": "no turning back" },
  master: ["Clean path", "Speed"],
});
