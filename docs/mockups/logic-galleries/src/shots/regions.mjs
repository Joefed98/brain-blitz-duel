import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "regions", name: "Regions", plan: "Option A, a new stamp: the deal gives every region size in the solution as a starting number at least once (today some sizes are never given). The info row says so with a ticked chip per size, and the number pad holds only the sizes the deal uses. Lit tiles tinted by number (today’s colours), givens in bold with an inner line, right-size groups edged in gold. The board grows with the level (6 × 6 → 8 × 8)." };
export const SHOTS = [
  today("regions"),
  ...levels("regions", [
    "Easy, 6 × 6: sizes 1 to 5, each given at least once (the ticked chips); the pad shows only 1–5 and the eraser.",
    "Normal, 7 × 7: the region being filled half written; finished groups edged in gold.",
    "Hard, 8 × 8: the board grows up and down round the same centre.",
    "Expert, 8 × 8 with 12 numbers: still every size given at least once; the pad holds the sizes used, up to 7.",
  ]),
  { game: "regions", name: "regions-5-win", url: "regions.html?s=win", cap: "Win: the tiles brighten and gold seams settle round every region, top row to bottom." },
  { game: "regions", name: "regions-5-win", url: "regions.html?s=win", strip: [0.2, 0.5, 0.9, 1.5], cap: "Win, frame strip: the gold sweeps down the board, then the banner." },
  { game: "regions", name: "regions-6-loss", url: "regions.html?s=loss", cap: "Loss: a group written one square too big ringed in red; empty squares show the answer faintly." },
  { game: "regions", name: "regions-6-loss", url: "regions.html?s=loss", strip: [0.15, 0.5, 0.9, 1.3], cap: "Loss, frame strip." },
];
