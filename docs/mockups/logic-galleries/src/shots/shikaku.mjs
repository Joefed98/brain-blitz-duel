import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "shikaku", name: "Shikaku", plan: "Card look: a felt card table in a wooden rail; numbers are poker chips; every rectangle you draw is laid as a playing card with its size as the card's index (and a trim colour no touching card shares). The board is centred between header and controls and grows up and down with the level (10 × 7 → 10 × 15)." };
export const SHOTS = [
  today("shikaku"),
  ...levels("shikaku", [
    "Easy, 10 × 7: the short table sits in the middle of the space, not at the bottom. Half the cards down; the next drawn in green (its size matches).",
    "Normal, 10 × 11: the table grows up and down round the same centre.",
    "Hard, 10 × 13.",
    "Expert, 10 × 15, the tallest; cells 32 px or more at 375×667.",
  ]),
  { game: "shikaku", name: "shikaku-5-win", url: "shikaku.html?s=win", cap: "Win: every card lifted and turned gold in a ripple across the table; “Table cleared”." },
  { game: "shikaku", name: "shikaku-5-win", url: "shikaku.html?s=win", strip: [0.2, 0.5, 0.8, 1.3], cap: "Win, frame strip: the ripple runs in reading order, then the banner." },
  { game: "shikaku", name: "shikaku-6-loss", url: "shikaku.html?s=loss", cap: "Loss: the missing cards appear as red dashed outlines with their chips; a wrong card is marked; “Time”." },
  { game: "shikaku", name: "shikaku-6-loss", url: "shikaku.html?s=loss", strip: [0.1, 0.5, 0.9, 1.3], cap: "Loss, frame strip." },
];
