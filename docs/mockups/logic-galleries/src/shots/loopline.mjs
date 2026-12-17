import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "loopline", name: "Loopline", plan: "Neon wire: a dark panel with metal studs at the grid points; the loop is a glowing neon tube with a white-hot core (crisp, never blurred). Numbers turn gold when met and red when over. Today the board is one size at every level; here it grows with the level (5 × 5 → 8 × 8), centred between header and controls." };
export const SHOTS = [
  today("loopline"),
  ...levels("loopline", [
    "Easy, 5 × 5: the smallest panel, centred. Part of the loop drawn; met numbers gold; ✕ marks on ruled-out sides.",
    "Normal, 6 × 6: one side drawn too many, so that number turns red with a ring.",
    "Hard, 7 × 7: the panel grows up and down round the same centre.",
    "Expert, 8 × 8, the largest; numbers never under 16 px at 375×667.",
  ]),
  { game: "loopline", name: "loopline-5-win", url: "loopline.html?s=win", cap: "Win: the loop held lit in gold, every number gold; “Loop closed”." },
  { game: "loopline", name: "loopline-5-win", url: "loopline.html?s=win", strip: [0.2, 0.6, 1, 1.6], cap: "Win, frame strip: a pulse of current runs once round the loop, lighting it gold behind it." },
  { game: "loopline", name: "loopline-6-loss", url: "loopline.html?s=loss", cap: "Loss: the two broken ends spark red; numbers not met turn red; “Time”." },
  { game: "loopline", name: "loopline-6-loss", url: "loopline.html?s=loss", strip: [0.15, 0.45, 0.9, 1.3], cap: "Loss, frame strip: the sparks flicker, then the banner." },
];
