import { defineGuide, type Look } from "../lib";

const ROOM: Look = [10, 172, 370, 424];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Put a crate on every mark", words: "Any crate on any mark will do. Green means it is home.", play: { clip: "Then bring the gold crate home", from: 900, to: 3700, cam: ROOM } },
    { kind: "controls", title: "Tap to walk, swipe to push", words: "You can push a crate but never pull it, so mind the corners.", play: { clip: "Tap to walk, swipe to push", from: 900, to: 3600, cam: ROOM } },
    {
      kind: "skill",
      title: "Gold opens the shutter",
      words: "Push the gold crate onto its plate. It holds the shutter open.",
      play: { clip: "Gold holds the shutter open", from: 200, to: 3000, cam: ROOM, marks: [{ at: 1900, ms: 1100, kind: "ring", on: [46, 356, 46, 60], say: "Open", side: "right" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few pushes are the last 50." },
    {
      kind: "master",
      title: "Count marks and crates",
      words: "Fewer crates than marks past the shutter? Push the missing ones through.",
      play: {
        clip: "Send crates through first",
        holds: [[60, 2000]],
        cam: ROOM,
        marks: [
          { at: 60, kind: "ring", on: [[178, 416, 36, 50], [52, 532, 36, 50], [262, 532, 36, 50]], say: "3 marks", side: "above" },
          { at: 60, kind: "say", on: [136, 474, 40, 50], say: "but 2 crates", side: "right" },
        ],
      },
    },
  ],
  score: { Moves: "no more pushes than par" },
  master: "Moves",
});
