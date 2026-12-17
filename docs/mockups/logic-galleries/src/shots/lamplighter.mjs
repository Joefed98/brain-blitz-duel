import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "lamplighter", name: "Lamplighter", plan: "Three states you can’t mix up: dark basalt walls with a bevel and white numbers, pale cool stone floor (unlit), warm gold floor (lit), with a swatch key above the board at every level. Light is crisp, never blurry: lit squares have hard edges, each lamp’s rays are thin bright lines and the lamps have hard spikes. Start from today’s warm lamps, made clearer." };
export const SHOTS = [
  today("lamplighter"),
  ...levels("lamplighter", [
    "Easy, 9 × 6: the key (Wall, Dark floor, Lit) above a board centred in the space. Walls black, unlit floor pale grey-blue, lit floor gold: today’s near-black unlit squares were the ones mixed up with walls.",
    "Normal, 9 × 10: grows up and down round the same centre; a wall that has its lamps turns its number gold with a tick; dots are notes.",
    "Hard, 9 × 11.",
    "Expert, 9 × 12 with fewer numbers: the tallest board, squares 36 px or more at 375×667.",
  ]),
  { game: "lamplighter", name: "lamplighter-5-clash", url: "lamplighter.html?s=clash", cap: "A clash: two lamps in sight of each other turn red, joined by a red dashed line." },
  { game: "lamplighter", name: "lamplighter-6-win", url: "lamplighter.html?s=win", cap: "Win: every lamp flares white and its rays run out square by square until the whole floor is gold; “All lit”." },
  { game: "lamplighter", name: "lamplighter-6-win", url: "lamplighter.html?s=win", strip: [0.1, 0.35, 0.7, 1.3], cap: "Win, frame strip: the light spreading lamp by lamp, every edge hard." },
  { game: "lamplighter", name: "lamplighter-7-loss", url: "lamplighter.html?s=loss", cap: "Loss: the squares still dark outlined in red, the clashing pair struck through." },
  { game: "lamplighter", name: "lamplighter-7-loss", url: "lamplighter.html?s=loss", strip: [0.1, 0.4, 0.7, 1.2], cap: "Loss, frame strip." },
];
