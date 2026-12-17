import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "minefield", name: "Minefield", plan: "A lit meadow: raised turf tiles, dug earth where you reveal, red pennant flags, dark iron mines. The board fills the stage, centred, cells as large as fit (Easy's 227 px empty strip is gone), with a big full-width Reveal / Flag switch in the dock; safe squares, flags and hits in the info row." };
export const SHOTS = [
  today("minefield"),
  ...levels("minefield", [
    "Easy: 8 × 12 with 9 mines; 8 columns, so the cells grow (about 45 px at 390×844) and the board reaches down to the switch.",
    "Normal: 10 × 16 with 16 mines; the opening and a few flags; Reveal on.",
    "Hard: 26 mines; Flag on (the gold half of the switch moves across).",
    "Expert: 40 mines and a small opening; cells about 28 px at 375×667, the same board size as Normal.",
  ]),
  { game: "minefield", name: "minefield-5-win", url: "minefield.html?s=win", cap: "Win: every safe square dug, the flags turn gold across the field and it sparkles; “Field cleared”." },
  { game: "minefield", name: "minefield-5-win", url: "minefield.html?s=win", strip: [0.1, 0.5, 0.9, 1.4], cap: "Win, frame strip: the flags turn gold corner to corner." },
  { game: "minefield", name: "minefield-6-loss", url: "minefield.html?s=loss", cap: "Loss: a mine hit bursts and smokes; every other mine is shown, spreading out from the hit; “Boom”." },
  { game: "minefield", name: "minefield-6-loss", url: "minefield.html?s=loss", strip: [0.15, 0.4, 0.8, 1.4], cap: "Loss, frame strip: the burst, the mines appearing, the smoke rising." },
];
