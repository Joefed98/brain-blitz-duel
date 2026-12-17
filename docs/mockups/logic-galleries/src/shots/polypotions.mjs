import { levels, today } from "../shotkit.mjs";
export const GAME = { id: "polypotions", name: "Polypotions", plan: "Glass flasks: clear glass with a rim and highlights on a wooden rack, liquid layers with a meniscus and a soft glow, each colour with its own small symbol so near colours are told apart, and a cork on every finished one-colour flask. The rack grows with the level: one shelf at Easy, two from Normal; pours and par in the info row." };
export const SHOTS = [
  today("polypotions"),
  ...levels("polypotions", [
    "Easy: 6 flasks of 4 colours on one shelf, the largest flasks; one flask lifted (cyan) for a pour, one finished and corked.",
    "Normal: 9 flasks of 7 colours on two shelves; the rack grows up and down round the same centre.",
    "Hard: 12 flasks of 10 colours, six to a shelf; every colour still carries its symbol.",
    "Expert: the Hard rack with only each flask’s top colour showing; the layers below are grey with a ?.",
  ]),
  { game: "polypotions", name: "polypotions-5-win", url: "polypotions.html?s=win", cap: "Win: every flask one colour; the corks drop in one by one and each flask glows in its colour; “All sorted”." },
  { game: "polypotions", name: "polypotions-5-win", url: "polypotions.html?s=win", strip: [0.1, 0.4, 0.8, 1.5], cap: "Win, frame strip: the corks drop along the rack." },
  { game: "polypotions", name: "polypotions-6-loss", url: "polypotions.html?s=loss", cap: "Loss: out of pours; every unsorted flask clouds over and carries a red mark; “Out of pours”." },
  { game: "polypotions", name: "polypotions-6-loss", url: "polypotions.html?s=loss", strip: [0.1, 0.4, 0.8, 1.3], cap: "Loss, frame strip: the flasks cloud one after another." },
];
