import { defineGuide, type Look } from "../lib";

const GRID: Look = [0, 66, 382, 470];
const MESSAGE: Look = [0, 480, 382, 300];
const ALL: Look = [0, 66, 382, 660];
/** A letter of the grid. */
const at = (row: number, col: number): [number, number, number, number] => [7 + col * 54.2, 80 + row * 57.6, 44, 44];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find every hidden word", words: "The letters no word uses spell a message at the bottom.", play: { clip: "It uncovers a word. Find the rest", cam: ALL } },
    { kind: "controls", title: "Drag along a word", words: "Start at either end and slide straight to the other.", play: { clip: "Drag along a word", cam: GRID } },
    {
      kind: "skill",
      title: "Skip the gold letters",
      words: "Each word you find turns some gold. They are only for the message.",
      play: {
        clip: "Each word lights some letters",
        to: 2810,
        holds: [[2350, 1500]],
        cam: GRID,
        marks: [{ at: 2350, kind: "ring", on: [at(0, 1), at(0, 2), at(3, 2), at(6, 2)] }, { at: 2350, kind: "say", on: at(3, 2), say: "In no other word", side: "below" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finding every word is worth 150. Speed and the message are the last 50." },
    {
      kind: "master",
      title: "Read the message early",
      words: "Tap in the missing spaces, then Check. If right, it uncovers a word.",
      play: {
        clip: "Space it early, then Check",
        holds: [[120, 1800]],
        cam: [{ at: 0, on: MESSAGE }, { at: 2640, on: ALL, ms: 600 }],
        marks: [{ at: 120, kind: "say", on: [40, 622, 300, 92], say: "IT TAKES TWO TO DO THIS WELL?", side: "above" }],
      },
    },
  ],
  score: { Message: "spaced right, with no wrong Check" },
  master: ["Message", "Speed"],
});
