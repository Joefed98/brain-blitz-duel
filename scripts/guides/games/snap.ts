import { defineGuide, type Look } from "../lib";

const CARDS: Look = [0, 0, 390, 745];
const NEW: [number, number, number, number] = [120, 400, 260, 320];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Tap when two cards match", words: "The bar says what must match. Here it is the number.", play: { clip: "Same number? Tap", cam: CARDS } },
    { kind: "controls", title: "The rule changes", words: "Now only the colour counts. Look at the bar when it pauses.", play: { clip: "New rule: match the colour", cam: CARDS } },
    { kind: "skill", title: "Leave the old rule alone", words: "Two fives, but the rule is colour. Do not tap this one.", play: { clip: "Old rule? Do not tap", cam: CARDS } },
    { kind: "score", title: "Where the 200 points are", words: "Catching nearly every match is worth 150. Quick, clean taps add 50." },
    {
      kind: "master",
      title: "Know the card you want",
      words: "Name it before it lands, and your thumb is ready. After a 2, it is an 8.",
      play: [
        { clip: "Two that make ten? Tap", to: 400, cam: CARDS },
        {
          clip: "Two that make ten? Tap",
          cut: true,
          cam: CARDS,
          marks: [
            { at: 1000, ms: 800, kind: "say", on: NEW, say: "I want 8", side: "above" },
            { at: 2760, ms: 760, kind: "say", on: NEW, say: "I want 3", side: "above" },
            { at: 3620, ms: 760, kind: "say", on: NEW, say: "I want 5", side: "above" },
          ],
        },
      ],
    },
  ],
  score: { Speed: "how soon you tap after a match lands", "Clean taps": "no taps on cards that do not match" },
  master: "Speed",
});
