import { defineGuide, type Look } from "../lib";

const TOP: Look = [0, 0, 390, 430];
const LOW: Look = [0, 362, 390, 430];

export default defineGuide({
  steps: [
    {
      kind: "goal",
      title: "Bonk the hat under Now",
      words: "Look up at Now, then tap every gopher in that hat.",
      play: {
        ticks: [96, 216],
        holds: [[150, 1600]],
        cam: [{ at: 0, on: TOP }, { at: 420, on: LOW, ms: 500 }],
        marks: [{ at: 150, kind: "ring", on: [[3, 6, 170, 56], [274, 272, 112, 128]] }, { at: 150, kind: "say", on: [274, 272, 112, 128], say: "Same hat", side: "left" }],
      },
    },
    { kind: "controls", title: "Tap before it ducks", words: "Each one is up for only a moment. Tap anywhere on it.", play: { ticks: [217, 340], rate: [[0, 0.8]], cam: LOW, tail: 300 } },
    {
      kind: "skill",
      title: "Leave all the others",
      words: "A wrong hat or an empty burrow costs points. A hedgehog costs the most.",
      play: {
        ticks: [400, 590],
        holds: [[1050, 1000], [2650, 1000]],
        cam: TOP,
        marks: [
          { at: 1050, kind: "ring", on: [[3, 282, 114, 118], [272, 100, 116, 118]] },
          { at: 2650, kind: "ring", on: [272, 106, 116, 112], say: "Never tap this", side: "left" },
        ],
      },
    },
    { kind: "score", title: "Where the 200 points are", words: "Hitting your gophers is nearly all of it. Each wrong tap takes some off." },
    {
      kind: "master",
      title: "Be ready for Next",
      words: "If its hat is next, wait over it. It counts the moment Now changes.",
      play: {
        ticks: [604, 694],
        holds: [[350, 1900]],
        rate: [[500, 0.5]],
        cam: TOP,
        marks: [{ at: 350, kind: "ring", on: [[176, 6, 212, 56], [272, 100, 116, 118]] }, { at: 350, kind: "say", on: [272, 100, 116, 118], say: "Not yet", side: "left" }],
      },
    },
  ],
  score: { Hits: "the share of your gophers you hit", "Quick hits": "hit each one the moment it counts" },
  master: ["Quick hits", "Hits"],
});
