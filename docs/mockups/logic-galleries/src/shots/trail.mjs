import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "trail", name: "Trail", plan: "A glowing path on stepping stones: the path runs through the stones’ centres as a lit line (diagonals count, never crossing itself), stones it has reached light warm, fixed numbers are ivory stones with a gold edge, and the path’s end carries a double ring. The board grows with the level (5 × 5 → 7 × 7) and stays centred. Every path drawn is a real one." };
export const SHOTS = [
  today("trail"),
  ...levels("trail", [
    "Easy, 5 × 5, 1 to 25 with 9 fixed: the smallest board, centred; the path so far lit, its end ringed.",
    "Normal, 6 × 6, 1 to 36 with 10 fixed.",
    "Hard, 7 × 7, 1 to 49 with 17 fixed: the board grows up and down round the same centre.",
    "Expert, 7 × 7 with 14 fixed; numbers never under 14 px at 375×667.",
  ]),
  { game: "trail", name: "trail-5-win", url: "trail.html?s=win", cap: "Win: the path glows gold from 1 to 36 and every stone is lit." },
  { game: "trail", name: "trail-5-win", url: "trail.html?s=win", strip: [0.3, 0.7, 1.1, 1.8], cap: "Win, frame strip: the glow runs 1 → 36, lighting each stone as it passes, then the banner." },
  { game: "trail", name: "trail-6-loss", url: "trail.html?s=loss", cap: "Loss: the path’s end sparks red where it stopped; the rest of the right route is shown faintly, with its numbers." },
  { game: "trail", name: "trail-6-loss", url: "trail.html?s=loss", strip: [0.15, 0.5, 0.9, 1.3], cap: "Loss, frame strip." },
];
