import { defineGuide, type Look } from "../lib";

/** The ships over the guns; the guns, their hands and the deck. */
const SKY: Look = [0, 40, 390, 430];
const GUNS: Look = [0, 330, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Make 21 to fire", words: "Cards that add up to 21 fire the gun and clear its whole lane.", play: { clip: "Make 21 to clear the whole lane", from: 1400, to: 3900, cam: [{ at: 0, on: GUNS }, { at: 2150, on: SKY, ms: 450 }], marks: [] } },
    { kind: "controls", title: "Flick a card to a gun", words: "Jacks, queens and kings are 10. An ace is 1 or 11, whichever is better.", play: { clip: "Flick each card up to a gun", from: 300, cam: GUNS } },
    {
      kind: "skill",
      title: "Too close? Tap to fire",
      words: "From 12 up you can fire early. The nearer to 21, the harder it hits.",
      play: { clip: "From 12, tap a gun to fire early", holds: [[500, 1100]], cam: [0, 200, 390, 430], marks: [{ at: 500, kind: "ring", on: [300, 462, 86, 136], say: "16 is enough", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Every ship pays. One shot down by a 21 pays twice." },
    {
      kind: "master",
      title: "Keep a ten for an ace",
      words: "An ace on a lone ten fires all four guns at once. Leave a gun ready for it.",
      play: {
        clip: "An ace and a ten fire all four",
        to: 2400,
        holds: [[450, 1700]],
        cam: [{ at: 0, on: GUNS }, { at: 1020, on: SKY, ms: 400 }],
        marks: [
          { at: 450, kind: "ring", on: [202, 462, 84, 136], say: "A ten on its own", side: "above" },
          { at: 450, kind: "ring", on: [160, 612, 70, 102] },
        ],
      },
    },
  ],
  score: { Ships: "an even share for each ship you shoot down", "Twenty-ones": "ships shot down by a 21, up to the goal", Unhurt: "the lives you have left at the end" },
  master: "Twenty-ones",
});
