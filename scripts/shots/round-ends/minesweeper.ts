import type { Page } from "playwright";
import { MINES_HIDDEN, minesweeperGameFor } from "../../../src/lib/arcade/minesweeper";
import { minesViewCellRect, minesViewGeo } from "../../../src/lib/arcade/minesweeperView";
import { dealt, ending } from "./_logicB";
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
export async function mid(page: Page, easy: boolean) {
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
  // A phone has no pointer resting on the button, so nothing is left lit by it.
  await page.mouse.move(1, 1);
}

/** Every safe square opened but `left` that no empty square's spread would open by itself. */
export async function clear(page: Page, left: number, easy = true) {
  const { s, v, tap, mode, mines, safe } = await field(page, easy);
  const around = (cell: number) =>
    Array.from({ length: v.cells }, (_, n) => n).filter((n) => n !== cell && Math.abs((n % v.cols) - (cell % v.cols)) <= 1 && Math.abs(Math.floor(n / v.cols) - Math.floor(cell / v.cols)) <= 1);
  const empty = (cell: number) => !s.mines[cell] && around(cell).every((n) => !s.mines[n]);
  // On a deal with no such square, the last empty square's whole patch is left instead.
  const lone = safe.filter((cell) => !empty(cell) && !around(cell).some(empty));
  const patch = new Set<number>();
  if (left && !lone.length) {
    const next = safe.filter(empty).slice(-1);
    for (let cell = next.pop(); cell !== undefined; cell = next.pop()) {
      if (patch.has(cell)) continue;
      patch.add(cell);
      if (empty(cell)) next.push(...around(cell));
    }
  }
  const kept = !left ? [] : lone.length ? lone.slice(-left) : [...patch];
  // Every mine flagged first, as in the signed pictures.
  await mode("flag");
  for (const cell of mines) await tap(cell);
  await mode("reveal");
  // Never a square that is open already: with every flag down, a tap on its number would open the kept ones beside it.
  const opened = new Set<number>();
  for (const cell of safe) {
    if (kept.includes(cell) || opened.has(cell)) continue;
    await tap(cell);
    const spread = [cell];
    for (let at = spread.pop(); at !== undefined; at = spread.pop()) {
      if (opened.has(at)) continue;
      opened.add(at);
      if (empty(at)) spread.push(...around(at));
    }
  }
}

export default {
  easy: { level: "easy", play: ({ page }) => mid(page, true) },
  expert: { level: "expert", play: ({ page }) => mid(page, false) },
  win: { level: "easy", play: ending((page) => clear(page, 0)) },
  "loss-clock": {
    level: "easy",
    // The run's own clock ends it: a stepped page clock would pass the round's deadline before the sim's.
    play: ending(async (page) => {
      await clear(page, 3);
      await page.locator("[data-lb-finish]").waitFor({ state: "attached", timeout: 150_000 });
    }),
  },
} satisfies Recipes;
