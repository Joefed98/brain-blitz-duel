import { all, at, half, but, sudoku } from "./_logicC";
import type { Recipes } from "./recipe";

/** Digits put in by a tap on the square and a tap on the key; the loss leaves four squares empty as the clock runs out. */
export default {
  easy: at("easy", sudoku, half),
  expert: at("expert", sudoku, half),
  win: at("easy", sudoku, all),
  "loss-clock": at("easy", sudoku, but(4)),
} satisfies Recipes;
