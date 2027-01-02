import { defineGuide, type Look } from "../lib";

const LINE: Look = [0, 362, 390, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Hit every note in time", words: "Tap each one just as it reaches the line.", play: { clip: "Tap as the note meets the line", from: 300, cam: LINE } },
    { kind: "controls", title: "Flick the arrow notes", words: "Flick the way the arrow points. A plain tap will not hit it.", play: { clip: "Flick the way the arrow points", cam: LINE } },
    {
      kind: "skill",
      title: "Let go on time too",
      words: "Hold a long note until its end reaches the line. Too early is a miss.",
      play: { clip: "Hold a long note to its end", cam: LINE, marks: [{ at: 1220, ms: 620, kind: "say", on: [204, 640, 80, 40], say: "Hold", side: "left" }, { at: 1850, ms: 800, kind: "say", on: [204, 640, 80, 40], say: "Let go", side: "left" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Closer is better: only a Perfect pays all of a note." },
    {
      kind: "master",
      title: "Take the gold side",
      words: "Good timing on gold pays more than perfect timing on blue.",
      play: {
        clip: "Right half: harder, pays more",
        from: 300,
        to: 5000,
        holds: [[600, 1300]],
        cam: [{ at: 300, on: [0, 0, 390, 430] }, { at: 620, on: LINE, ms: 600 }],
        marks: [{ at: 600, kind: "ring", on: [200, 0, 186, 46], say: "Harder, and pays more", side: "below" }, { at: 1300, ms: 800, kind: "say", on: [250, 640, 90, 60], say: "Tap the right half", side: "above" }],
      },
    },
  ],
  score: { "Shared notes": "every note outside the choices, by its timing", Choices: "five choices, up to 6 each on blue or 10 on gold" },
  master: "Choices",
});
