// bun scripts/audit/perfect/first-contact.ts 390 5378,5379 3 letterwheel snap target whack
// Fix the contact times relative to GO. No stage screenshot, font measurement
// or CDP performance sampling between stage opening and the first contact.
import { chromium } from "playwright";
import { watchPlay, describeTrace } from "./frames";
import { strict as assert } from "node:assert";
const [width, ports, count, ...games] = process.argv.slice(2);
assert(
  (width === "390" || width === "1440") &&
    ports &&
    Number.isSafeInteger(Number(count)) &&
    Number(count) > 0 &&
    games.length > 0,
);
const touch = width === "390";
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium",
});
const times = [375, 750, 1125, 1500, 1875, 2250];
try {
  for (const game of games)
    for (let rep = 0; rep < Number(count); rep++) {
      const order = ports.split(",");
      if (rep % 2) order.reverse();
      for (const port of order) {
        assert(/^\d{4,5}$/.test(port));
        const context = await browser.newContext({
          viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          isMobile: touch,
          hasTouch: touch,
          serviceWorkers: "block",
        });
        const errors: string[] = [];
        try {
          await context.addInitScript(watchPlay);
          const page = await context.newPage();
          page.on("pageerror", (e) => errors.push(e.message));
          await page.goto("http://127.0.0.1:" + port + "/practice?page=" + game, {
            waitUntil: "domcontentloaded",
          });
          const play = page.locator("[data-game-page-play]").first();
          await play.waitFor();
          await page.evaluate(() => document.fonts.ready.then(() => true));
          await page.waitForTimeout(450);
          await (touch ? play.tap() : play.click());
          await page.waitForFunction(() => window.playTrace.go > 0);
          const { x, y, start } = await page.evaluate(() => {
            const box = document.querySelector("[data-game-stage]")!.getBoundingClientRect();
            return {
              x: box.x + box.width * 0.5,
              y: box.y + box.height * 0.45,
              start: performance.timeOrigin + window.playTrace.go,
            };
          });
          for (const offset of times) {
            await page.waitForTimeout(Math.max(0, start + offset - Date.now()));
            if (touch) await page.touchscreen.tap(x, y);
            else await page.mouse.click(x, y);
          }
          await page.waitForTimeout(160);
          const trace = await page.evaluate(() => {
            window.playTrace.stopped = true;
            return window.playTrace;
          });
          const score = describeTrace(trace);
          const taps = trace.taps.map((t) =>
            [t.at - t.delay - trace.go, t.delay, t.next].map(Math.round),
          );
          console.log(JSON.stringify({ game, rep, port, width, taps, errors, ...score }));
          assert.equal(trace.taps.length, times.length);
          assert.equal(score.empty, 0);
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      }
    }
} finally {
  await browser.close();
}
