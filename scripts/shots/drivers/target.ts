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
      const face = t.locator(".exact-face");
      if ((await (await face.count() ? face : t).innerText()).trim() !== String(value)) continue;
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
    for (const s of puzzle.solution.slice(0, 2)) await exactStep(page, s.a, s.operator, s.b);
  },
  solve: async ({ page, puzzle }) => {
    const routes = puzzle.targets?.length > 1 ? puzzle.solutions : [puzzle.solution];
    if (puzzle.targets?.length > 1 && routes?.length !== puzzle.targets.length) throw new Error("Exact: missing routes");
    for (const [i, route] of routes.entries()) {
      if (i) {
        await stage(page).getByText(`Target ${i + 1}/${routes.length}`, { exact: true }).waitFor({ timeout: 5000 });
      }
      for (const s of route.slice(i ? 0 : 2)) await exactStep(page, s.a, s.operator, s.b);
    }
  },
  solveShotsMs: [200],
};
