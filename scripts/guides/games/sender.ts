import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Send their missiles back", words: "Sink every ship with its own shot, before it hits the city.", play: { ticks: [1448, 1600], run: 1, cam: [{ at: 0, on: [0, 140, 390, 430] }, { at: 350, on: [0, 56, 390, 430], ms: 700 }] } },
    { kind: "controls", title: "Hold to catch them", words: "A well opens above your thumb. What falls in swings round it.", play: { clip: "Hold, and the swing catches them", cam: [0, 170, 390, 430] } },
    { kind: "skill", title: "Blink to throw one", words: "Thumb off and straight back on. The front one goes and the rest stay.", play: { clip: "Blink: the front one goes back", to: 2850, cam: [{ at: 0, on: [0, 170, 390, 430] }, { at: 900, on: [0, 56, 390, 430], ms: 800 }] } },
    { kind: "score", title: "Where the 200 points are", words: "A ship pays most when its own missile sinks it." },
    {
      kind: "master",
      title: "Match every colour",
      words: "Wait for the line to swing round to the ship of that colour, then throw.",
      play: {
        clip: "All of one volley: a full house",
        from: 1900,
        holds: [[3060, 1600]],
        cam: [0, 60, 390, 520],
        marks: [{ at: 3060, kind: "ring", round: true, on: [[106, 402, 60, 60], [314, 64, 64, 64]] }, { at: 3060, kind: "say", on: [250, 64, 128, 64], say: "Blue goes to blue", side: "below" }],
      },
    },
  ],
  score: { "To sender": "ships sunk by their own missile", Ships: "every ship you sink, whoever’s missile did it", "Full house": "a whole volley sent home from one hold", City: "no dome cracked when the last wave is cleared" },
  master: ["To sender", "Full house"],
});
