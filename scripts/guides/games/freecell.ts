import { defineGuide, type Look } from "../lib";

/** The free cells, the home piles and the columns under them. */
const TABLE: Look = [0, 0, 390, 436];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Send every card home", words: "Each suit has its own pile at the top right, from the Ace up.", play: { clip: "home", from: 200, cam: TABLE } },
    { kind: "controls", title: "Tap a card to move it", words: "It finds its best spot. Each box at the top left can hold one card.", play: { clip: "tap", from: 300, cam: TABLE } },
    {
      kind: "skill",
      title: "Red on black on red",
      words: "Stack cards down in the columns, one lower each time, colours in turn.",
      play: { clip: "down", cam: [0, 120, 390, 436] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Most of it is cards home. Using few moves is worth more than speed." },
    {
      kind: "master",
      title: "Empty a whole column",
      words: "Start it again with a high card, and a long run can grow there.",
      play: { clip: "column", holds: [[1900, 1100], [6000, 900]], cam: TABLE, marks: [{ at: 1900, kind: "area", on: "column" }, { at: 1900, kind: "say", on: "column", say: "An empty column", side: "below" }, { at: 6000, kind: "area", on: [141, 110, 62, 322] }] },
    },
  ],
  score: { "Cards home": "every card on its home pile", Efficiency: "get them all home in few moves", Speed: "the sooner they are all home, the more" },
  master: ["Cards home", "Efficiency"],
});
