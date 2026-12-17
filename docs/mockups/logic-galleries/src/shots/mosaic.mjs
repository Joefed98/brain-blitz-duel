import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "mosaic", name: "Mosaic", plan: "Ceramic tiles in a wooden frame: the board grows with the level instead of the cells shrinking, filled tiles are glazed ink, a crossed tile carries a bold brick-red × (never mistaken for a fill), a matched line dims its numbers. Win: the picture the puzzle hides fills in full colour." };
export const SHOTS = [
  today("mosaic"),
  ...levels("mosaic", [
    "Easy, 5 × 5 (a heart): big tiles in the middle of the space, not at the bottom.",
    "Normal, 8 × 8 (a cat): the board grows up and down round the same centre; matched lines’ numbers dimmed.",
    "Hard, 9 wide × 11 (a house): taller, the tiles still 33 px or more at 390×844.",
    "Expert, 9 wide × 14 (a rocket): the tallest board; tiles 32 px at 390×844 and about 29 px at 375×667 (today 25).",
  ]),
  { game: "mosaic", name: "mosaic-5-cross", url: "mosaic.html?s=cross", cap: "Cross on (the switch shows the mark itself): crossed tiles keep the bare tile with a bold brick-red ×." },
  { game: "mosaic", name: "mosaic-6-win", url: "mosaic.html?s=win", cap: "Win: the picture (a house) fills in its full colours; the crossed tiles fall dark behind it." },
  { game: "mosaic", name: "mosaic-6-win", url: "mosaic.html?s=win", strip: [0.2, 0.5, 0.8, 1.3], cap: "Win, frame strip: the colour sweeps from the top-left corner." },
  { game: "mosaic", name: "mosaic-7-loss", url: "mosaic.html?s=loss", cap: "Loss: wrong tiles ringed red; the true picture shows faintly in the tiles you missed." },
  { game: "mosaic", name: "mosaic-7-loss", url: "mosaic.html?s=loss", strip: [0.1, 0.4, 0.8, 1.2], cap: "Loss, frame strip." },
];
