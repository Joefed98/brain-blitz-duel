import { defineGuide, type Look } from "../lib";

const POSTS: Look = [0, 40, 390, 670];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Every ring onto gold", words: "Build the whole stack on the gold post, biggest at the bottom.", play: { clip: "Match Par for full move points", from: 2300, to: 5000, cam: POSTS } },
    { kind: "controls", title: "Tap to lift, tap to drop", words: "Only the top ring of a post comes off.", play: { clip: "Tap to lift, tap to drop", from: 1100, to: 3500, cam: POSTS } },
    { kind: "skill", title: "Never on a smaller ring", words: "A big ring will not go on a small one. Trying it costs nothing.", play: { clip: "Never on a smaller ring", from: 200, to: 3100, cam: POSTS } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and few moves are the last 50." },
    {
      kind: "master",
      title: "Free the biggest ring",
      words: "Move the rest off it and keep gold clear. Then it goes straight home.",
      play: { clip: "The biggest ring goes home first", holds: [[300, 1800]], cam: POSTS, marks: [{ at: 300, kind: "ring", on: [[102, 480, 90, 202], [204, 426, 82, 256]] }, { at: 300, kind: "say", on: [102, 396, 184, 20], say: "The rest", side: "above" }] },
    },
  ],
  score: { Moves: "no more moves than par" },
  master: ["Speed", "Moves"],
});
