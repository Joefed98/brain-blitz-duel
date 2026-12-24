import type { Page } from "playwright";
import { nonoSolvePicture } from "../../../src/lib/duel/nonogram";
import { dealt, tap } from "./_logicB";
import type { Recipes } from "./recipe";

/** The picture's squares filled row by row (with the empties crossed for a mid-play picture), all but the last rows. */
async function fill(page: Page, left: (rows: number) => number, cross = false) {
  const p = await dealt<{ rows: number[][]; cols: number[][] }>(page, "[data-lb='nonogram']");
  const wide = p.cols.length;
  const picture = nonoSolvePicture(p.rows, p.cols)!;
  for (let cell = 0; cell < wide * (p.rows.length - left(p.rows.length)); cell++)
    if (picture[cell] || cross) await tap(page, `[data-nono-index="${cell}"]`, picture[cell] ? 1 : 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => fill(page, (n) => Math.floor(n / 2), true) },
  expert: { level: "expert", play: ({ page }) => fill(page, (n) => Math.floor(n / 2), true) },
  win: { level: "easy", play: ({ page }) => fill(page, () => 0) },
  "loss-clock": { level: "easy", play: ({ page }) => fill(page, () => 1) },
} satisfies Recipes;
