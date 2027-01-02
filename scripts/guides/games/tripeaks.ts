import { defineGuide, type Look } from "../lib";

/** The foot of the peaks, and the piles under them. */
const PILES: Look = [0, 346, 390, 446];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Clear the three peaks", words: "Every card off the table. One opens when both cards over it are gone.", play: { clip: "last", cam: [0, 0, 390, 446] } },
    { kind: "controls", title: "Tap one higher or lower", words: "Play on the face-up card at the bottom. Go up or down as you like.", play: { clip: "cards", from: 350, cam: PILES } },
    {
      kind: "skill",
      title: "Turn the stock last",
      words: "It helps when you are stuck, but a new stock card ends your run.",
      play: { clip: "stock", holds: [[900, 900]], cam: PILES, marks: [{ at: 900, kind: "ring", on: [214, 672, 62, 34], say: "Back to nothing" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is cards cleared. A long run is worth 30 more." },
    {
      kind: "master",
      title: "Park the card in the way",
      words: "Once a game, tap the empty slot, then a card. Your run goes on.",
      play: {
        clip: "park",
        holds: [[200, 1200], [1750, 900]],
        cam: [0, 262, 390, 530],
        marks: [
          { at: 200, kind: "ring", on: "two", say: "Stuck, with this in the way", side: "above" },
          { at: 1750, kind: "ring", on: "ace", say: "Now the Ace plays", side: "above" },
        ],
      },
    },
  ],
  score: { "Cards cleared": "the same for each card off the peaks", "Longest run": "cards played in a row, full at ten", "Stock par": "clear the table with few stock cards" },
  master: ["Longest run", "Cards cleared"],
});
