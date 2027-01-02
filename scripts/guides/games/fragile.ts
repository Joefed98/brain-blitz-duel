import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Gold globes go in the ring", words: "Globes fill with light in the air. Gold means full, so send it through.", play: { clip: "Flick gold ones through the ring", from: 300, to: 2900, cam: [0, 60, 390, 430] } },
    { kind: "controls", title: "Flick a globe up", words: "A quick swipe up sends it high, the way you swipe.", play: { clip: "Flick a globe up off the stand", from: 600, cam: [{ at: 600, on: [0, 346, 390, 430] }, { at: 1250, on: [0, 210, 390, 430], ms: 700 }] } },
    { kind: "skill", title: "Catch it before the spikes", words: "Glass breaks if it lands there. Flick it up again on its way down.", play: { clip: "Flick it again before it lands", from: 100, cam: [{ at: 100, on: [0, 285, 390, 430] }, { at: 1250, on: [0, 80, 390, 430], ms: 700 }] } },
    { kind: "score", title: "Where the 200 points are", words: "Globes through the ring are most of it. Juggling them pays 40 more." },
    { kind: "master", title: "Keep more in the air", words: "Every extra globe makes them all fill faster, so send up the next one early.", play: { clip: "More in the air fill faster", rate: [[0, 1.1]], cam: [{ at: 0, on: [0, 285, 390, 430] }, { at: 1250, on: [0, 150, 390, 480], ms: 900 }], tail: 400 } },
  ],
  score: { Banked: "a share for each globe through the ring", Juggled: "globes filled while enough others were kept up", Unbroken: "no globe broken, once half are through" },
  master: ["Banked", "Juggled"],
});
