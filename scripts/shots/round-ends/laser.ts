import type { Page } from "playwright";
import { isSplitter, traceBeam } from "../../../src/lib/duel/laser";
import { LASER_GLASS_BANK } from "../../../src/lib/duel/laserGlassBank.server";
import { readGlassBoard } from "../../../src/lib/duel/laserLevels.server";
import type { LaserPuzzleData, MirrorPlacement } from "../../../src/lib/duel/types";
import { banked, dealt, onPageClock } from "./_patternA";
import type { Recipes } from "./recipe";

const STAGE = "[data-game-stage]", BOARD = `${STAGE} [data-light-board]`;

/** Sets the board's own solution, or (`short`) the best safe one with a piece missing, and fires it. */
export async function shoot(page: Page, level: "easy" | "normal" | "expert", short: boolean) {
  const deal = await dealt<LaserPuzzleData>(page, BOARD);
  const full = banked(LASER_GLASS_BANK[level].map((e) => readGlassBoard(e, level)), deal, ["source", "gems", "blocks"]).solution!;
  const lit = (some: MirrorPlacement[]) => {
    const t = traceBeam(deal.source, deal.dir, some, deal.blocks, deal.bombs, deal.gems, [], deal.directionalGems ?? []);
    return t.hitBomb ? -1 : t.gemsLit.length;
  };
  // A piece left out, or one mirror turned the wrong way: whichever safe shot lights most, the splitter kept.
  const turned = full.map((p, i) => full.map((q, j) => (i === j && !isSplitter(q.kind) ? { ...q, kind: q.kind === "/" ? ("\\" as const) : ("/" as const) } : q)));
  const less = [...full.map((_, i) => full.filter((_, j) => j !== i)), ...turned].filter((s) => lit(s) < deal.gems.length).sort((a, b) => Number(b.some((p) => isSplitter(p.kind))) - Number(a.some((p) => isSplitter(p.kind))) || lit(b) - lit(a));
  const pieces = short ? less[0]! : full;
  for (const glass of [false, true]) {
    const some = pieces.filter((p) => isSplitter(p.kind) === glass);
    if (!some.length) continue;
    await page.locator(`${STAGE} [data-light-tool="${glass ? "splitter" : "mirror"}"]`).click();
    for (const p of some) {
      const box = (await page.locator(BOARD).boundingBox())!, at = { x: box.x + (((p.cell % 10) + 0.5) * box.width) / 10, y: box.y + ((Math.floor(p.cell / 10) + 0.5) * box.height) / 10 };
      await page.mouse.click(at.x, at.y);
      await page.waitForTimeout(60);
      // A second tap turns the piece over.
      if (p.kind === "\\" || p.kind === "GR") await page.mouse.click(at.x, at.y);
      await page.waitForTimeout(60);
    }
  }
  await page.locator(`${STAGE} [data-light-dock="fire"]`).click();
  await page.mouse.move(2, 2);
  if (short) await page.waitForTimeout(2600);
}

export default {
  easy: { level: "easy", play: ({ page }) => shoot(page, "easy", true) },
  expert: { level: "expert", play: ({ page }) => shoot(page, "expert", true) },
  win: { level: "medium", play: async ({ page }) => (await onPageClock(page), shoot(page, "normal", false)) },
  "loss-clock": { level: "medium", play: async ({ page }) => (await onPageClock(page), shoot(page, "normal", true)) },
} satisfies Recipes;
