/**
 * games-back-check (look fixes M3 and M19, Dec 2026; motion audit M3, M19): the Games list and its game pages.
 *  - M19: a tap on the game page's Back 100 ms into the tile's flight closes the page (the view transition's layer took
 *    the tap; screenSwap's `tapThrough` hands it to the control; before, the flight finished and the page stayed open).
 *  - M3: the phone's own Back (and an edge swipe: a popstate) from a game's page returns to the Games list at the place
 *    it was left (before, it landed 1,000 px up), as the page's own Back does.
 * The real app in headless Chromium on its own dev server (real-app-lib.ts), 390x844 and 375x667, with the view transitions allowed.
 *
 *   bun scripts/games-back-check.ts
 */
import { startRealApp } from "./real-app-lib";

const SIZES: { name: string; w: number; h: number }[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const app = await startRealApp();
/** All of the side's games: the long list these lines are about (the front holds a few). */
const openAll = async (page: import("playwright").Page) => {
  await page.locator("[data-games-all]").first().click();
  await page.waitForSelector("[data-games-group]", { timeout: 20_000 });
};
const open = (viewport: { w: number; h: number }) => app.open("/practice", viewport, "[data-games-all]");
const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) failures.push(message);
};

try {
  for (const viewport of SIZES) {
    const label = viewport.name;
    /* ---- M19: Back tapped while the tile is still flying ---- */
    {
      const { context, page } = await open(viewport);
      try {
        const marks = await page.evaluate(() => Boolean((window as unknown as { __DUELZ_ALLOW_TRANSITIONS__?: boolean }).__DUELZ_ALLOW_TRANSITIONS__ && document.startViewTransition));
        check(marks, `${label}: the view transition is on in this browser`);
        await openAll(page);
        await page.locator("[data-practice-game] button").first().click();
        await page.waitForSelector("[data-game-page]", { timeout: 20_000 });
        await page.waitForTimeout(100);
        const box = await page.locator("[data-game-page-back]").boundingBox();
        check(!!box, `${label}: the game page's Back is drawn`);
        if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        const closed = await page.waitForSelector("[data-game-page]", { state: "detached", timeout: 2500 }).then(() => true, () => false);
        check(closed, `${label}: Back tapped 100 ms into the flight closes the page (the tap was lost to the transition layer)`);
      } finally {
        await context.close();
      }
    }
    /* ---- M3: the phone's own Back keeps the list's place ---- */
    {
      const { context, page } = await open(viewport);
      try {
        await openAll(page);
        const tall = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
        const target = Math.min(1200, Math.max(300, Math.floor(tall / 2)));
        await page.evaluate((y) => window.scrollTo(0, y), target);
        await page.waitForTimeout(300);
        const before = await page.evaluate(() => window.scrollY);
        check(before > 200, `${label}: the Games list scrolled down (${before}px)`);
        // A tile in view.
        const tile = page.locator("[data-practice-game] button").evaluateAll((els) => {
          const i = els.findIndex((el) => {
            const r = el.getBoundingClientRect();
            return r.top > 80 && r.bottom < window.innerHeight - 80;
          });
          return i;
        });
        const index = await tile;
        check(index >= 0, `${label}: a tile is in view to tap`);
        await page.locator("[data-practice-game] button").nth(Math.max(0, index)).click();
        await page.waitForSelector("[data-game-page]", { timeout: 20_000 });
        await page.waitForTimeout(900);
        await page.goBack();
        await page.waitForSelector("[data-practice-game] button", { timeout: 20_000 });
        await page.waitForTimeout(900);
        const after = await page.evaluate(() => window.scrollY);
        check(Math.abs(after - before) <= 60, `${label}: the phone's Back returns to ${before}px, lands at ${after}px`);

        // The page's own Back keeps it too (as before).
        await page.locator("[data-practice-game] button").nth(Math.max(0, index)).click();
        await page.waitForSelector("[data-game-page]", { timeout: 20_000 });
        await page.waitForTimeout(900);
        await page.locator("[data-game-page-back]").click();
        await page.waitForSelector("[data-practice-game] button", { timeout: 20_000 });
        await page.waitForTimeout(900);
        const own = await page.evaluate(() => window.scrollY);
        check(Math.abs(own - before) <= 60, `${label}: the page's own Back returns to ${before}px, lands at ${own}px`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await app.close();
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL games-back-check: ${failures.length} of ${checks}`);
  process.exit(1);
}
console.log(`PASS games-back-check: ${checks} checks (375x667 and 390x844: Back during the flight, the phone's Back and the page's Back keep the list's place)`);
