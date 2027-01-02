import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Cut every bomb in time", words: "Tap a bomb to cut it. Clear them all with a lamp still lit.", play: { clip: "Orange climbs and blows at 100", from: 150, cam: [0, 326, 390, 430] } },
    {
      kind: "controls",
      title: "Cut what blows next",
      words: "The plate is how far it moves each beat. A big number can still blow first.",
      play: { clip: "Tap the bomb that blows next", from: 200, cam: [0, 40, 390, 430], marks: [{ at: 300, ms: 950, kind: "say", on: [40, 130, 126, 110], say: "5 beats left", side: "below" }, { at: 300, ms: 950, kind: "say", on: [222, 130, 126, 110], say: "8 beats left", side: "below" }] },
    },
    { kind: "skill", title: "Two ringed? Name the first", words: "Tap the one that will blow first. A wrong call puts out a lamp.", play: { clip: "Two ringed? Tap which blows first", cam: [0, 90, 390, 430] } },
    { kind: "score", title: "Where the 200 points are", words: "Clearing the rack is worth 150. The last 50 are for your nerve." },
    { kind: "master", title: "Cut it on the last beat", words: "One beat left pays the most. One beat later and it blows.", play: { clip: "last beat", fresh: true, cam: [0, 40, 390, 430], tail: 500 } },
  ],
  score: { Nerve: "cuts on the last beat, and right calls on the ringed ones" },
  master: "Nerve",
});
