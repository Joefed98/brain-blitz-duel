import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Pot your balls, then black", words: "Spots or stripes: the tray shows which are yours.", play: { clip: "Pull back, push through", from: 1700, to: 3600, holds: [[3500, 1000]], cam: [0, 366, 390, 410], marks: [{ at: 1750, ms: 3000, kind: "ring", on: [16, 730, 244, 30], say: "Your set" }] } },
    {
      kind: "controls",
      title: "Drag to aim, then push",
      words: "Swing the cue round, pull it back for power, and push it through.",
      play: [{ clip: "Drag to aim", from: 300, to: 2300, cam: [0, 250, 390, 430] }, { clip: "Leave a clear next pot", from: 200, to: 2300, cam: [0, 130, 390, 520] }],
    },
    { kind: "skill", title: "Hit your own balls first", words: "Touch one of theirs first and it costs you points.", play: { clip: "Hit your own balls first", from: 2500, to: 6400, cam: [0, 80, 390, 540] } },
    { kind: "score", title: "Where the 200 points are", words: "Your seven balls are most of it. Position is worth as much as the black." },
    {
      kind: "master",
      title: "Leave the next pot",
      words: "Red dot low, and the white rolls back. Stop it in line for your next ball.",
      play: {
        clip: "Red dot low: it comes back",
        from: 250,
        to: 6000,
        cam: [{ at: 0, on: [150, 540, 240, 236] }, { at: 1300, on: [0, 60, 390, 620], ms: 700 }, { at: 4300, on: [0, 50, 390, 430], ms: 700 }],
        marks: [{ at: 700, ms: 900, kind: "say", on: [338, 736, 40, 36], say: "Red dot low", side: "left" }],
      },
    },
  ],
  score: { "Your balls": "20 for each of your seven", Black: "last, once yours are down", Position: "a pot that leaves a clear next one" },
  master: "Position",
});
