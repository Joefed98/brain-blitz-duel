import type { Page } from "playwright";
import type { Driver } from "../driver";

export const stage = (page: Page) => page.locator("[data-game-stage]");

/*
 * Exact: tiles by value (active ones only), then an operator, then the second tile. After a combine the stage keeps
 * the result selected (and tapping a selected tile deselects it), so the first tile is tapped only when it isn't
 * already the selected one; the second is never the selected tile.
 */
async function exactStep(page: Page, a: number, op: string, b: number) {
  const tiles = stage(page).locator('[data-game-controls="numbers"] button:not([disabled])');
  const find = async (value: number, wantSelected: boolean | null) => {
    const n = await tiles.count();
    for (let i = 0; i < n; i++) {
      const t = tiles.nth(i);
      if ((await t.innerText()).trim() !== String(value)) continue;
      const selected = (await t.getAttribute("aria-pressed")) === "true";
      if (wantSelected !== null && selected !== wantSelected) continue;
      return { t, selected };
    }
    return null;
  };
  const first = (await find(a, true)) ?? (await find(a, null));
  if (!first) throw new Error(`Exact: no tile ${a}`);
  if (!first.selected) await first.t.click();
  const label = op === "-" ? "−" : op;
  await stage(page).locator('[data-game-controls="operators"] button', { hasText: label }).first().click();
  const second = await find(b, false);
  if (!second) throw new Error(`Exact: no second tile ${b}`);
  await second.t.click();
  await page.waitForTimeout(250);
}

export const driver: Driver = {
  partial: async ({ page, puzzle }) => {
    const [s0, s1] = puzzle.solution;
    await exactStep(page, s0.a, s0.operator, s0.b);
    await exactStep(page, s1.a, s1.operator, s1.b);
  },
  solve: async ({ page, puzzle }) => {
    for (const s of puzzle.solution.slice(2)) await exactStep(page, s.a, s.operator, s.b);
  },
  solveShotsMs: [200],
};
