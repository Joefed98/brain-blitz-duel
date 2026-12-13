import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "islandlink", name: "Island Link", plan: "Sea and wooden bridges: sand islands in a lit sea, bridges laid as plank decks (single or double). Each island shows the bridges it still needs, so its count goes down as you build (0 turns gold with a tick); pips round the rim keep the original number. The board grows with the level (6 × 6 → 8 × 8). Win: gold cars with the Joulz bolt on the roof drive the bridges island to island (no boats)." };
export const SHOTS = [
  today("islandlink"),
  ...levels("islandlink", [
    "Easy, 6 × 6, 8 islands: the smallest sea, centred. Counts show bridges still needed; finished islands gold with a tick.",
    "Normal, 7 × 7, 11 islands: a single and a double plank bridge; filled rim pips are bridges built.",
    "Hard, 8 × 8, 14 islands: the sea grows up and down round the same centre.",
    "Expert, 8 × 8, 20 islands: the most islands; island numbers never under 13 px.",
  ]),
  { game: "islandlink", name: "islandlink-5-win", url: "islandlink.html?s=win", cap: "Win: every island gold, the decks gilded, three gold cars with the Joulz bolt crossing the bridges." },
  { game: "islandlink", name: "islandlink-5-win", url: "islandlink.html?s=win", strip: [0.2, 0.7, 1.2, 2], cap: "Win, frame strip: the cars drive island to island, then “All islands linked”." },
  { game: "islandlink", name: "islandlink-6-loss", url: "islandlink.html?s=loss", cap: "Loss: islands still short ring red with what they still need; the missing bridges dashed red." },
  { game: "islandlink", name: "islandlink-6-loss", url: "islandlink.html?s=loss", strip: [0.1, 0.5, 0.9, 1.3], cap: "Loss, frame strip." },
];
