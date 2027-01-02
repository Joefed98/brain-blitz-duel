import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 0, 390, 430];
const ALL: Look = [0, 0, 390, 792];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find every pair", words: "Two cards that match stay face up. Get them all up.", play: { clip: "goal", cam: [{ at: 0, on: TOP }, { at: 1500, on: ALL, ms: 700 }] } },
    { kind: "controls", title: "Look first, then tap two", words: "The cards start face up. Learn all you can before they turn over.", play: { clip: "learn", cam: [0, 0, 390, 522] } },
    { kind: "skill", title: "Remember what you turn", words: "Two that differ turn back. You will want them again soon.", play: { clip: "differ", cam: TOP, marks: [{ at: 1650, ms: 1500, kind: "ring", on: "card.13", say: "Mushroom here", side: "below" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Finishing is worth 150. The last 50 are for speed and a good memory." },
    {
      kind: "master",
      title: "Turn a new card first",
      words: "If you have seen its match, that’s a pair. If not, it is no mistake.",
      play: {
        clip: "new",
        holds: [[1250, 1900]],
        cam: TOP,
        marks: [{ at: 1250, kind: "ring", on: "card.2", say: "New card", side: "left" }, { at: 1250, kind: "ring", on: "card.13", say: "You saw its match here", side: "below" }],
      },
    },
  ],
  score: { Memory: "pair a card whose match you have turned over" },
  master: ["Speed", "Memory"],
});
