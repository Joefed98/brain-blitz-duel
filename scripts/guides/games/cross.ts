import { defineGuide, type Look } from "../lib";

/** The bays and every row down to the first safe deck. */
const FLIGHT: Look = [0, 20, 390, 590];
/** The bays and the bars under their signs, close. */
const BAYS: Look = [76, 10, 236, 264];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Dock the cargo", words: "Five bays, five cargoes. Bring each one to the bay with its symbol.", play: { ticks: [440, 600], holds: [[2620, 700]], cam: [{ at: 0, on: [0, 130, 390, 430] }, { at: 700, on: [0, 20, 390, 430], ms: 900 }] } },
    { kind: "controls", title: "Swipe to hop", words: "Up past the rockets. On a deck with green lights you can rest.", play: { ticks: [24, 146], holds: [[120, 400]], cam: [0, 362, 390, 430] } },
    {
      kind: "skill",
      title: "Ride the bridge",
      words: "An open bay’s bridge is safe, and its own ship hands you the cargo.",
      play: { ticks: [286, 456], holds: [[2000, 900]], cam: [0, 190, 390, 430], marks: [{ at: 2000, kind: "ring", on: [110, 330, 100, 76], say: "Cargo for this bay" }] },
    },
    { kind: "score", title: "Where the 200 points are", words: "Docking while a bay is open is worth the most, and more each time." },
    {
      kind: "master",
      title: "Go where a bar lands next",
      words: "Each bar slides left, and its bay opens as it lands. Get in line early.",
      play: {
        ticks: [146, 346],
        holds: [[200, 1900]],
        cam: [{ at: 0, on: BAYS }, { at: 260, on: FLIGHT, ms: 700 }],
        marks: [{ at: 200, kind: "ring", on: [88, 18, 68, 54], say: "Nearly here: this bay is next", side: "below" }],
      },
    },
  ],
  score: { Deliveries: "a share for each cargo you dock", "Open bays": "docked while open, each worth more than the last", "Safe decks": "a little for each deck you reach", "Completion speed": "for all five, the sooner the more" },
  rows: [{ name: "Damage-free deliveries", points: 15, how: "made without losing a life" }],
  master: "Open bays",
});
