import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Link every island", words: "All of them in one network, each with as many bridges as its number.", play: { clip: "Link them all to win", from: 300, cam: "board" } },
    { kind: "controls", title: "Drag from island to island", words: "Once for a bridge, again for a double. Bridges run straight and never cross.", play: { clip: "Drag to build, again to double", from: 400, to: 4600, cam: "board" } },
    { kind: "skill", title: "Count planks on the reef", words: "Its number is how many planks must cross the buoys. A double is two.", play: { clip: "Each plank counts on the reef", from: 400, cam: [-8, 30, 300, 320] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. Speed and no wrong bridges are the last 50." },
    {
      kind: "master",
      title: "Count the most it can take",
      words: "Two planks a crossing, or one by a 1. If that only just makes it, build all.",
      play: {
        clip: "reef",
        holds: [[60, 2200]],
        to: 5400,
        cam: "board",
        marks: [
          { at: 60, kind: "area", on: ["over.0", "over.1", "over.2", "over.3"] },
          { at: 60, kind: "say", on: "over.3", say: "2 and 2 and 2 and 1: just the 7", side: "above" },
        ],
      },
    },
  ],
  score: { "Clean build": "no wrong bridge ever built" },
  master: ["Speed", "Clean build"],
});
