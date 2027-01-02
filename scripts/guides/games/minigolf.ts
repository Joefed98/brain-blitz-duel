import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Get the ball in the hole", words: "Five holes, each in as few strokes as you can.", play: { clip: "Pull back, let go to putt", from: 400, to: 3000, cam: [0, 220, 390, 430] } },
    { kind: "controls", title: "Pull back, then let go", words: "Pull down from the ball. The further you pull, the harder it goes.", play: { clip: "A short pull is a soft shot", from: 250, cam: [0, 290, 390, 430] } },
    { kind: "skill", title: "Tap Chip to fly over", words: "A chip clears water, sand and low walls, then rolls on.", play: { clip: "Tap Chip to fly over water", cam: [{ at: 0, on: [0, 346, 390, 430] }, { at: 2200, on: [0, 220, 390, 430], ms: 800 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Holing out pays 24 a hole. Par or better adds 16 more." },
    {
      kind: "master",
      title: "Let go before the gap",
      words: "The club needs a moment to reach the ball. Lift just before it opens.",
      play: { clip: "Let go just before the gap", from: 500, holds: [[1820, 1200]], cam: [0, 250, 390, 430], marks: [{ at: 1820, kind: "say", on: [170, 300, 50, 60], say: "Still shut: let go", side: "above" }] },
    },
  ],
  score: { Holes: "24 a hole, or part of it for how close you get", Par: "16 a hole at par or better, 4 less for each stroke over" },
  master: "Par",
});
