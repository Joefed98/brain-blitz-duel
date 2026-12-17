import { levels, today } from "../shotkit.mjs";
export const GAME = { stamp: true, id: "flood", name: "Colour Flood", plan: "Liquid look: every patch of one colour is a glossy pool of paint with rounded outer corners and a bright lip, your flood one connected pool with a white rim, the colours as paint droplets. Cells never drop under 34 px: the board is 10 wide at every level and grows taller (10 × 10, 10 × 14, 10 × 17, 10 × 24); where the rows don’t fit, the board becomes a window that follows the flood’s edge. Needs a new stamp (the deal’s shape changes: today Normal is 14 × 14, Hard 12 × 17, Expert 14 × 24)." };
export const SHOTS = [
  today("flood"),
  ...levels("flood", [
    "Easy, 10 × 10 in four paints: centred, 36 px cells. Five moves in; the pool (white rim) has spread from the top-left.",
    "Normal, 10 × 14 in six paints (today 14 × 14 with 26 px cells): the board grows taller instead. At 375×667 it is a window of the rows that fit (rail at the right).",
    "Hard, 10 × 17: fits whole at 390×844; at 375×667 the window follows the flood’s edge, a third of the way down.",
    "Expert, 10 × 24 with stones the paint never covers: a 34 px window at both sizes, the rail showing where you are, the lower edge fading to say the board carries on.",
  ]),
  { game: "flood", name: "flood-5-win", url: "flood.html?s=win", cap: "Win: the last colour pours across the board in a wave from the top-left; “Flooded”." },
  { game: "flood", name: "flood-5-win", url: "flood.html?s=win", strip: [0.2, 0.5, 0.8, 1.3], cap: "Win, frame strip: the wave from the top-left corner." },
  { game: "flood", name: "flood-6-loss", url: "flood.html?s=loss", cap: "Loss, out of moves: the pools the paint never reached drain pale with pulsing red edges." },
  { game: "flood", name: "flood-6-loss", url: "flood.html?s=loss", strip: [0.1, 0.4, 0.7, 1.2], cap: "Loss, frame strip: the dry pools drain and pulse red." },
];
