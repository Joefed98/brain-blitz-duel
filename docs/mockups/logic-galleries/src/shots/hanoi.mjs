import { levels, today } from "../shotkit.mjs";
export const GAME = { stamp: true, id: "hanoi", name: "Hanoi", plan: "Option A (a new stamp): the rings start scattered over the plain wooden posts, none on the gold post, and the whole tower goes onto the gold post (gold rod, gold plate, a star). Needs four posts at every level: with three posts a start with nothing on gold needs at least 256 moves (9 rings) to 2,048 (12 rings), so Hard and Expert move from three posts to four. Par from a full search: Easy 21, Normal 33, Hard 41, Expert 60. The board is centred and grows taller with the rings." };
export const SHOTS = [
  today("hanoi"),
  ...levels("hanoi", [
    "Easy, 7 rings on 4 posts, par 21: none on gold at the start. Three moves in, the next ring lifted with its drop guide to the landing slot.",
    "Normal, 9 rings, par 33; the board grows up and down round the same centre.",
    "Hard, 10 rings, par 41 (four posts, was three).",
    "Expert, 12 rings, par 60 (four posts, was three); the tallest board.",
  ]),
  { game: "hanoi", name: "hanoi-5-start", url: "hanoi.html?s=start", cap: "Normal as dealt: every ring scattered over the three plain posts, the gold post empty." },
  { game: "hanoi", name: "hanoi-6-win", url: "hanoi.html?s=win", cap: "Win: the tower stands on the gold post and lights gold bottom to top; “Tower complete”." },
  { game: "hanoi", name: "hanoi-6-win", url: "hanoi.html?s=win", strip: [0.2, 0.5, 0.9, 1.5], cap: "Win, frame strip: the gold climbs the tower ring by ring." },
  { game: "hanoi", name: "hanoi-7-loss", url: "hanoi.html?s=loss", cap: "Loss: time out; rings off the gold post dim and the board says “6 moves from done”." },
  { game: "hanoi", name: "hanoi-7-loss", url: "hanoi.html?s=loss", strip: [0.1, 0.5, 0.9], cap: "Loss, frame strip." },
];
