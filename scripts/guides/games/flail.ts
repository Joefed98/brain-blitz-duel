import { defineGuide } from "../lib";

export default defineGuide({
  steps: [
    { kind: "goal", title: "Smash every wave", words: "Your spiked ball is all you have. Throw it through them.", play: { ticks: [738, 832], rate: [[0, 0.7]], cam: [0, 150, 390, 430] } },
    { kind: "controls", title: "Circle, then let go", words: "Hold and circle to swing it. Let go when the ring has closed.", play: { ticks: [138, 293], cam: [{ at: 0, on: [0, 320, 390, 430] }, { at: 1900, on: [0, 160, 390, 430], ms: 500 }] } },
    { kind: "skill", title: "Touch to call it home", words: "It cuts through whatever is in its way back to you.", play: { ticks: [293, 400], holds: [[280, 1300]], cam: [0, 220, 390, 430], marks: [{ at: 280, kind: "ring", on: [226, 280, 92, 116], say: "In its way", side: "left" }] } },
    { kind: "score", title: "Where the 200 points are", words: "Speed and few throws pay most, so make every throw count." },
    {
      kind: "master",
      title: "Steer it home",
      words: "Its path bends to you. Fly so that it comes back through the thick of them.",
      play: { ticks: [455, 585], holds: [[1050, 1500]], rate: [[0, 0.8]], cam: [0, 180, 390, 430], marks: [{ at: 1050, kind: "ring", on: [66, 264, 176, 106], say: "All on its way home", side: "above" }] },
    },
  ],
  score: { Wrecked: "every ship you wreck", "Big cuts": "throws that wreck five or more", "Few throws": "fewer throws to clear a wave", Speed: "how soon you clear each wave" },
  rows: [{ name: "Shields", points: 20, how: "shields you still have at the end" }],
  master: ["Big cuts", "Few throws"],
});
