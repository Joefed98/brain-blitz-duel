import { defineGuide, type Look } from "../lib";

const ROW: Look = [0, 0, 390, 436];
const LOW: Look = [0, 356, 390, 436];
const ALL: Look = [0, 0, 390, 792];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Finish the whole chain", words: "Every right charm adds a link. A break starts this row again.", play: { clip: "goal", cam: [{ at: 0, on: ALL }, { at: 2150, on: ROW, ms: 600 }] } },
    { kind: "controls", title: "Match the ringed charm", words: "Tap the same shape in the same colour, before its ring runs out.", play: { clip: "Tap the ringed charm's match", to: 4100, cam: [{ at: 0, on: ROW }, { at: 480, on: ALL, ms: 500 }] } },
    { kind: "skill", title: "Arrow turned? Go back", words: "When the arrow points left, take the row from right to left.", play: { clip: "Arrow turned? Go backwards", to: 5300, cam: [{ at: 0, on: ROW }, { at: 2000, on: ALL, ms: 500 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Making every link is worth 150. Speed and no breaks are the last 50." },
    {
      kind: "master",
      title: "Look one charm ahead",
      words: "While your thumb taps one charm, your eyes already look for the next.",
      play: {
        clip: "ahead",
        from: 900,
        cam: ALL,
        marks: [
          { at: 1300, ms: 1550, kind: "ring", on: "charm.1", round: true },
          { at: 1300, ms: 1400, kind: "say", on: "charm.1", say: "Eyes here already", side: "below" },
          { at: 2850, ms: 850, kind: "ring", on: "charm.2", round: true },
          { at: 3750, ms: 850, kind: "ring", on: "charm.3", round: true },
          { at: 4660, ms: 850, kind: "ring", on: "charm.4", round: true },
        ],
      },
    },
  ],
  score: { Accuracy: "no wrong charm, no ring run out" },
  master: "Speed",
});
