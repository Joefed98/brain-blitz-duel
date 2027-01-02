import { defineGuide, type Look } from "../lib";

const TRACK: Look = [0, 240, 382, 430];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Be quick to the line", words: "Tap left, then right, then left. Each tap is one stride.", play: { clip: "Tap left, right to run", cam: TRACK } },
    { kind: "controls", title: "Jump on the gold", words: "Swipe up while he is on the gold strip, and he clears the hurdle.", play: { clip: "Swipe up on gold to jump", cam: TRACK } },
    { kind: "skill", title: "Swap thumbs every time", words: "The same thumb twice and he stumbles, which costs speed and points.", play: { clip: "Same thumb twice, you trip", cam: TRACK } },
    { kind: "score", title: "Where the 200 points are", words: "Crossing the line is worth 150. Your time is most of the last 50." },
    {
      kind: "master",
      title: "Quicken bit by bit",
      words: "Make each beat a touch faster, then hold it even. Mashing is slower.",
      play: [{ clip: "rest", fresh: true, cam: TRACK }, { clip: "beat", cut: true, cam: TRACK }],
    },
  ],
  score: { Speed: "a quicker time over the line", "Clean hurdles": "a share for each one you clear", "No stumbles": "an even beat, and no early dip" },
  master: "Speed",
});
