import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Get every marble home",
      words: "Each drops into the cup of its colour. Then the next tray flips in.",
      play: { clip: "Get them all home", from: 300, cam: "tray" },
      // Under Reduce Motion: nearly all of them home, before the last tilts set the tray rolling and flipping.
      still: [0, 450],
    },
    { kind: "controls", title: "Swipe to tilt the tray", words: "Every marble rolls at once, until something stops it.", play: { clip: "Swipe to roll every marble", from: 300, cam: "tray" } },
    { kind: "skill", title: "One marble turns the wall", words: "The striped wall shows a marble’s colour. Send that one home and it turns.", play: { clip: "This marble turns the wall", from: 700, cam: "tray" } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few tilts are the last 50." },
    {
      kind: "master",
      title: "Park one against another",
      words: "A marble stops behind the one in front. Use that to line it up for its cup.",
      play: {
        clip: "stop",
        holds: [[1500, 1500], [1600, 1400]],
        cam: "tray",
        marks: [
          { at: 1500, kind: "ring", round: true, on: "front" },
          { at: 1500, kind: "ring", round: true, on: "back", say: "Held here by the one in front", side: "left" },
          { at: 1600, kind: "ring", round: true, on: ["back", "cup"] },
          { at: 1600, kind: "say", on: "cup", say: "In line with its cup", side: "left" },
        ],
      },
    },
  ],
  score: { Tilts: "the fewest tilts, shown as par" },
  master: ["Speed", "Tilts"],
});
