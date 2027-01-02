/**
 * games-category-jump-check (30 Dec 2026): on the Games tab, a category's pill opens the whole list at that category, for
 * every puzzle category and every arcade group. The real app in headless Chromium on its own dev server (real-app-lib.ts):
 *  - as the browser scrolls it;
 *  - where the browser loses the first scroll, as Safari can while the list it scrolls is still being put in place;
 *  - and a finger that takes the page meanwhile keeps it.
 *
 *   bun scripts/games-category-jump-check.ts
 */
import { startRealApp } from "./real-app-lib";

const app = await startRealApp();
const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) failures.push(message);
};
type P = import("playwright").Page;
/** Where the group's heading is, whether the page is at its end, and which group is first on the screen. */
const where = (page: P, id: string) =>
  page.evaluate((want) => {
    const top = document.querySelector(`[data-games-group="${want}"]`)?.getBoundingClientRect().top ?? NaN;
    return { top: Math.round(top), end: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2, height: window.innerHeight };
  }, id);
try {
  const { context, page } = await app.open("/practice", { w: 390, h: 844 }, "[data-games-all]");
  for (const side of ["puzzles", "arcade"]) {
    await page.locator(`[data-games-side-option="${side}"]`).click();
    const ids = await page.locator("[data-games-category]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset["gamesCategory"]!));
    check(ids.length > 1, `${side}: the front lists its categories (${ids.join(", ")})`);
    for (const lost of [false, true])
      for (const id of ids) {
        await page.locator(`[data-games-category="${id}"]`).click({ trial: true });
        await page.evaluate((drop) => {
          const w = window as unknown as { __scroll?: typeof Element.prototype.scrollIntoView };
          w.__scroll ??= Element.prototype.scrollIntoView;
          const real = w.__scroll;
          let left = drop ? 1 : 0;
          Element.prototype.scrollIntoView = function (arg) {
            if (left-- > 0) return;
            real.call(this, arg);
          };
        }, lost);
        await page.locator(`[data-games-category="${id}"]`).click();
        await page.waitForSelector(`[data-games-group="${id}"]`);
        await page.waitForTimeout(400);
        const at = await where(page, id);
        check((at.top >= 0 && at.top <= 24) || (at.end && at.top >= 0 && at.top < at.height - 160), `${side}: ${id} is at the top of the screen${lost ? " though the first scroll was lost" : ""} (its heading at ${at.top} px)`);
        await page.locator("[data-games-back]").click();
        await page.waitForSelector("[data-games-category]");
      }
  }
  // A finger that takes the page right after the tap has it.
  const last = await page.locator("[data-games-category]").nth(2).getAttribute("data-games-category");
  await page.locator(`[data-games-category="${last}"]`).click();
  await page.waitForSelector(`[data-games-group="${last}"]`);
  await page.waitForTimeout(100);
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(1200);
  const after = await page.evaluate(() => window.scrollY);
  check(before - after > 100, `a scroll straight after the tap is the player's (${before} to ${after})`);
  await context.close();
} finally {
  await app.close();
}
for (const f of failures) console.log(`FAIL ${f}`);
console.log(failures.length ? `games-category-jump-check: ${failures.length} FAIL of ${checks}` : `games-category-jump-check: all ${checks} PASS`);
process.exit(failures.length ? 1 : 0);
