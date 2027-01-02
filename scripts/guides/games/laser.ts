import { defineGuide, type Look } from "../lib";

/** The whole grid, and the tray of pieces under it. */
const ALL: Look = [0, 30, 382, 746];
const LOW: Look = [0, 346, 382, 430];
const TOP: Look = [0, 30, 382, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Light every gem at once", words: "One shot has to light them all and miss every bomb.", play: { clip: "Light all six in one shot", from: 2250, to: 5700, cam: ALL } },
    { kind: "controls", title: "Drag a mirror, tap to turn", words: "The beam bounces off it. Move and turn pieces as often as you like.", play: { clip: "Drag a mirror, tap to turn it", from: 500, cam: LOW } },
    { kind: "skill", title: "The splitter makes two", words: "One beam goes on, a copy turns off. A bomb on either one spoils the shot.", play: [{ clip: "The splitter makes two beams", from: 300, to: 2300, cam: LOW }, { clip: "A bomb spoils the shot", from: 300, to: 3000, cam: LOW }] },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few mirrors are the last 50." },
    {
      kind: "master",
      title: "Follow the arrow back",
      words: "An arrow gem lights one way only, so you know how the beam must reach it.",
      play: {
        clip: "arrow",
        holds: [[100, 1900]],
        to: 5200,
        cam: [{ at: 0, on: TOP }, { at: 2300, on: ALL, ms: 500 }],
        marks: [
          { at: 100, kind: "area", on: "line", say: "It must come down here", side: "right" },
          { at: 100, kind: "ring", on: "gem" },
        ],
      },
    },
  ],
  score: { Mirrors: "the fewest mirrors, shown as par" },
  master: ["Speed", "Mirrors"],
});
