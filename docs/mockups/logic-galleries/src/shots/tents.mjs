import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "tents", name: "Tents and Trees", plan: "Campsite look: mown grass in stripes, pine trees, canvas tents with guy lines, wooden signposts for the counts that turn gold when a row or column has all its tents (“?” where a count is hidden). The “no tent here” mark is a mown patch with a tuft of grass. Win: dusk falls and a lantern lights in every tent." };
export const SHOTS = [
  today("tents"),
  ...levels("tents", [
    "Easy, 8 × 6, every count shown: the short field sits in the middle of the space, not at the bottom (today 386 px empty above).",
    "Normal, 8 × 9: grows up and down round the same centre; met signposts gold; grass marks (tufts) on squares ruled out.",
    "Hard, 8 × 11, half the counts hidden as “?”.",
    "Expert, 8 × 12, the tallest field; squares 34 px or more at 375×667.",
  ]),
  { game: "tents", name: "tents-5-win", url: "tents.html?s=win", cap: "Win: dusk falls over the field and each tent’s lantern lights in turn; “Camp’s full”." },
  { game: "tents", name: "tents-5-win", url: "tents.html?s=win", strip: [0.2, 0.6, 1, 1.4], cap: "Win, frame strip: dusk, then the lanterns one by one." },
  { game: "tents", name: "tents-6-loss", url: "tents.html?s=loss", cap: "Loss: a tent with no tree beside it ringed red; the missing tents shown as red dashed outlines." },
  { game: "tents", name: "tents-6-loss", url: "tents.html?s=loss", strip: [0.1, 0.4, 0.7, 1.2], cap: "Loss, frame strip." },
];
