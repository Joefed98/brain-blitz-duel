/**
 * games-back-check (look fixes M3 and M19, Dec 2026; motion audit M3, M19): the Games list and its game pages.
 *  - M19: a tap on the game page's Back 100 ms into the tile's flight closes the page (the view transition's layer took
 *    the tap; screenSwap's `tapThrough` hands it to the control; before, the flight finished and the page stayed open).
 *  - M3: the phone's own Back (and an edge swipe: a popstate) from a game's page returns to the Games list at the place
 *    it was left (before, it landed 1,000 px up), as the page's own Back does.
 * The real app in headless Chromium on the check harness, 390x844 and 375x667, with the view transitions allowed.
 *
 *   bun scripts/games-back-check.ts
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const SIZES: { name: string; w: number; h: number }[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
// The real app on its own dev server (the router's history and scroll restoration are the thing under test).
const PORT = 5840 + Math.floor(Math.random() * 300);
const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true });
const origin = `http://127.0.0.1:${PORT}`;
for (let i = 0; ; i++) {
  try {
    if ((await fetch(`${origin}/practice`)).ok) break;
  } catch {
    /* not up yet */
  }
  if (i > 120) throw new Error("dev server did not start");
  await new Promise((r) => setTimeout(r, 1000));
}
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
type Page = import("playwright").Page;
function INIT(): void {
  const w = window as unknown as Record<string, unknown>;
  w["__DUELZ_ALLOW_TRANSITIONS__"] = true;
  w["__DUELZ_ALLOW_SPLASH__"] = false;
  try {
    localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
  } catch {
    /* none */
  }
}
async function open(viewport: { w: number; h: number }) {
  const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, hasTouch: true });
  const page: Page = await context.newPage();
  await page.addInitScript(INIT);
  await page.goto(`${origin}/practice`, { waitUntil: "load", timeout: 180_000 });
  await page.waitForSelector("[data-practice-game] button", { timeout: 180_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector("[data-practice-game] button");
    return !!el && Object.keys(el).some((key) => key.startsWith("__react"));
  }, null, { timeout: 120_000 });
  await page.waitForTimeout(1200);
  return { context, page };
}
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
  await browser.close();
  try {
    process.kill(-(proc.pid as number));
  } catch {
    /* gone */
  }
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL games-back-check: ${failures.length} of ${checks}`);
  process.exit(1);
}
console.log(`PASS games-back-check: ${checks} checks (375x667 and 390x844: Back during the flight, the phone's Back and the page's Back keep the list's place)`);
