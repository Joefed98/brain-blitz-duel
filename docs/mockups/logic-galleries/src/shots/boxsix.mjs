import { levels, today } from "../shotkit.mjs";
export const GAME = { stamp: true, id: "boxsix", name: "Box Six", plan: "Joe decides between Killer Sudoku and retiring Box Six. Shown: today's 6 × 6 sudoku restyled (lit ivory tiles in a dark tray, the board centred and as large as the space allows, the pad 1 to 6 with how many of each are left) beside a Killer Sudoku version on the same space rules: the same grid with dashed cages, each with its sum in the top-left corner and no digit repeated inside a cage. Killer levels: Easy two-square cages and 8 givens, Normal 2–3 squares and 3 givens, Hard 2–4 and 1 given, Expert 3–5 and none. A sudoku is 6 × 6 at every level, so the board is the same size at every level (centred, no longer 216 px empty above)." };
const killer = (l, i, cap) => ({ game: "boxsix", name: `boxsix-k${i}-${l}`, url: `boxsix-killer.html?s=${l}`, cap });
export const SHOTS = [
  today("boxsix"),
  { game: "boxsix", name: "boxsix-0b-today-vs-killer", url: "compare.html?g=boxsix&p=boxsix-killer", cap: "Today (audit, Normal) beside the Killer Sudoku version, Normal." },
  ...levels("boxsix", [
    "Today's rules restyled, Easy: 25 givens; the selected square with its row, column and box tinted; on Easy a finished digit leaves the pad.",
    "Normal: 14 givens, pencil notes in a 3 × 2, each digit in its own place.",
    "Hard: 11 givens.",
    "Expert: 8 givens; clashes only on Check (the extra button).",
  ]),
  { game: "boxsix", name: "boxsix-5-win", url: "boxsix.html?s=win", cap: "Win (today's rules): the grid lights gold in a sweep from the top-left; “Solved”." },
  { game: "boxsix", name: "boxsix-5-win", url: "boxsix.html?s=win", strip: [0.2, 0.5, 0.8, 1.3], cap: "Win, frame strip." },
  { game: "boxsix", name: "boxsix-6-loss", url: "boxsix.html?s=loss", cap: "Loss (today's rules): wrong squares red with the right digit in the corner, the answer faint in the empty squares." },
  { game: "boxsix", name: "boxsix-6-loss", url: "boxsix.html?s=loss", strip: [0.1, 0.4, 0.8, 1.2], cap: "Loss, frame strip." },
  killer("easy", 1, "Killer, Easy: two-square cages and 8 givens. The selected square's cage is drawn in teal and the info row reads its running sum (“This cage 4 of 9”). Choose this or retire Box Six."),
  killer("normal", 2, "Killer, Normal: cages of 2–3 squares, 3 givens."),
  killer("hard", 3, "Killer, Hard: cages of 2–4 squares, 1 given."),
  killer("expert", 4, "Killer, Expert: cages of 3–5 squares and no givens: the sums are the only clues."),
  { game: "boxsix", name: "boxsix-k5-win", url: "boxsix-killer.html?s=win", cap: "Killer win: each cage's sum ticks gold in turn, then the grid lights gold; “Solved”." },
  { game: "boxsix", name: "boxsix-k5-win", url: "boxsix-killer.html?s=win", strip: [0.3, 0.7, 1.2, 1.9], cap: "Killer win, frame strip: cage ticks, then the sweep." },
  { game: "boxsix", name: "boxsix-k6-loss", url: "boxsix-killer.html?s=loss", cap: "Killer loss: wrong squares red, their cages' sums red, the answer faint." },
  { game: "boxsix", name: "boxsix-k6-loss", url: "boxsix-killer.html?s=loss", strip: [0.1, 0.4, 0.7, 1.2], cap: "Killer loss, frame strip." },
];
