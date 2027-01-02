import { defineGuide, type Look } from "../lib";

/** The flippers, the lanes down to them and the lower ramps. */
const FLIPPERS: Look = [0, 346, 390, 430];
const TOP: Look = [0, 0, 390, 430];

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Light up the whole table",
      words: "Pull down and let go to launch, then hit ramps, letters and targets.",
      play: { clip: "launch", from: 400, rate: [[400, 1.9], [2450, 1]], cam: [{ at: 0, on: [0, 346, 390, 430] }, { at: 2750, on: TOP, ms: 600 }] },
    },
    { kind: "controls", title: "Hold a side to flip", words: "Your left thumb lifts the left flipper, your right thumb the right one.", play: { clip: "flip", from: 200, cam: FLIPPERS } },
    {
      kind: "skill",
      title: "Make the ramp that is lit",
      words: "A green lamp shows which one to shoot for. Then the other lights up.",
      play: {
        clip: "ramp",
        to: 2500,
        holds: [[1350, 800]],
        cam: [{ at: 0, on: FLIPPERS }, { at: 480, on: TOP, ms: 450 }],
        marks: [{ at: 1350, kind: "ring", on: [82, 259, 40, 40], say: "Now this one", side: "below" }],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "No one thing fills it. The two ramps alone are worth 60." },
    {
      kind: "master",
      title: "Catch the ball, then aim",
      words: "Hold the flipper up until it stops. Let go, then flip as it rolls half way.",
      play: {
        clip: "catch",
        from: 350,
        holds: [[3850, 900], [4600, 800]],
        rate: [[1200, 1.7], [3500, 1], [4000, 0.7], [4600, 1]],
        cam: [{ at: 0, on: FLIPPERS }, { at: 4700, on: TOP, ms: 450 }],
        marks: [
          { at: 3850, kind: "ring", on: "ball", round: true, say: "Caught", side: "above" },
          { at: 4600, kind: "ring", on: "half", round: true, say: "Flip now for the far ramp", side: "above" },
        ],
      },
    },
  ],
  score: {
    "General table": "bumpers, slingshots, spins, locks",
    Letters: "light J, O, U, L and Z",
    "Called ramps": "make the ramp that is lit",
    Combinations: "both ramps in time, both ways",
  },
  rows: [{ name: "Targets and multiball", points: 75, how: "and skill shots and jackpots" }],
  master: ["Called ramps", "Combinations"],
});
