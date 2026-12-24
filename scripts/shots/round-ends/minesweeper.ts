import type { Page } from "playwright";
import { MINES_HIDDEN, minesweeperGameFor } from "../../../src/lib/arcade/minesweeper";
import { minesViewCellRect, minesViewGeo } from "../../../src/lib/arcade/minesweeperView";
import { dealt } from "./_logicB";
import type { Recipes } from "./recipe";

async function field(page: Page, easy: boolean) {
  const p = await dealt<{ seed: number; minesRev: number }>(page, "[data-arena-slot]");
  const slot = (await page.locator("[data-arena-slot]").boundingBox())!;
  const v = minesViewGeo(p.minesRev, slot.width, slot.height, easy);
  const s = minesweeperGameFor(p.minesRev).init(p.seed);
  const k = slot.width / v.worldW;
  const tap = async (cell: number) => {
    const r = minesViewCellRect(cell, v);
    await page.mouse.click(slot.x + (r.x + r.w / 2) * k, slot.y + (r.y + r.h / 2) * k);
    await page.waitForTimeout(30);
  };
  const mode = async (name: "flag" | "reveal") => {
    await page.locator(`[data-mf-mode="${name}"]`).click();
    await page.waitForTimeout(80);
  };
  const all = Array.from({ length: v.cells }, (_, cell) => cell);
  return { s, v, tap, mode, mines: all.filter((c) => s.mines[c]), safe: all.filter((c) => !s.mines[c] && s.open[c] === MINES_HIDDEN) };
}

/** Flags beside the opened ground and some squares opened, as a player has it half way. */
async function mid(page: Page, easy: boolean) {
  const { s, v, tap, mode, mines, safe } = await field(page, easy);
  const near = (cell: number) =>
    [-1, 0, 1].some((dx) =>
      [-1, 0, 1].some((dy) => {
        const x = (cell % v.cols) + dx;
        const y = Math.floor(cell / v.cols) + dy;
        return x >= 0 && y >= 0 && x < v.cols && y < v.rows && s.open[y * v.cols + x] !== MINES_HIDDEN;
      }),
    );
  await mode("flag");
  for (const cell of mines.filter(near).slice(0, easy ? 4 : 14)) await tap(cell);
  await mode("reveal");
  for (const cell of safe.filter(near).slice(0, easy ? 8 : 20)) await tap(cell);
  await mode("flag");
}

/** Every safe square opened but the last `left`. */
async function clear(page: Page, left: number) {
  const { tap, mode, safe } = await field(page, true);
  await mode("reveal");
  for (const cell of safe.slice(0, safe.length - left)) await tap(cell);
}

export default {
  easy: { level: "easy", play: ({ page }) => mid(page, true) },
  expert: { level: "expert", play: ({ page }) => mid(page, false) },
  win: { level: "easy", play: ({ page }) => clear(page, 0) },
  "loss-clock": { level: "easy", play: ({ page }) => clear(page, 3) },
} satisfies Recipes;
