/**
 * home-join-double-tap-check (look fix M4, Dec 2026; motion audit M4): a quick double tap on Home's Join opens the Rooms
 * page and its second tap lands where Rooms' own Join is, with no transition between. It is not a try: no "Room codes are
 * 4 characters", no shake. A deliberate tap on Rooms' Join with no code after the guard has passed still says so, and
 * a tap with a code in the box is never held back. The real app in headless Chromium, 375x667 and 390x844.
 *
 *   bun scripts/home-join-double-tap-check.ts
 */
import { startRealApp } from "./real-app-lib";

const SIZES = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const app = await startRealApp();
const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) failures.push(message);
};
const ERROR = "Room codes are 4 characters";

try {
  for (const viewport of SIZES) {
    const label = viewport.name;
    // Two taps at Home's Join position, the second landing just after the page changes (a thumb's double tap arrives
    // 100 to 300 ms after the first and the change takes about that long: the second lands on the new page).
    {
      const { context, page } = await app.open("/", viewport, "[data-hp-join]");
      try {
        const home = (await page.locator("[data-hp-join]").boundingBox())!;
        await page.mouse.click(home.x + home.width / 2, home.y + home.height / 2);
        await page.waitForURL(/\/rooms/, { timeout: 30_000 });
        await page.waitForSelector("#code", { timeout: 30_000 });
        // The second tap of the double tap: it lands on Rooms' own Join (on a phone the two sit in one place, with no
        // transition between), the moment the page is there.
        const rooms = (await page.locator("button", { hasText: /^Join$/ }).last().boundingBox())!;
        await page.mouse.click(rooms.x + rooms.width / 2, rooms.y + rooms.height / 2);
        await page.waitForTimeout(900);
        check(page.url().includes("/rooms"), `${label}: Home's Join opened the Rooms page (${page.url()})`);
        const text = await page.evaluate(() => document.body.innerText);
        check(!text.includes("Room codes are 4 characters"), `${label}: the second tap of a quick double tap on Home's Join said "${ERROR}"`);
        check(await page.evaluate(() => !document.querySelector(".animate-shake")), `${label}: the second tap shook the code row`);
        // A deliberate tap later with nothing typed still says so.
        await page.waitForTimeout(600);
        const join = page.locator("button", { hasText: /^Join$/ }).last();
        await join.click();
        await page.waitForTimeout(300);
        check((await page.evaluate(() => document.body.innerText)).includes(ERROR), `${label}: a deliberate Join with no code, after the page has settled, still says "${ERROR}"`);
      } finally {
        await context.close();
      }
    }
    // A code in the box is never held back, even straight away.
    {
      const { context, page } = await app.open("/rooms", viewport, "#code");
      try {
        await page.fill("#code", "AB");
        await page.locator("button", { hasText: /^Join$/ }).last().click();
        await page.waitForTimeout(300);
        check((await page.evaluate(() => document.body.innerText)).includes(ERROR), `${label}: a short code typed in the box is answered at once ("${ERROR}")`);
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
  console.log(`FAIL home-join-double-tap-check: ${failures.length} of ${checks}`);
  process.exit(1);
}
console.log(`PASS home-join-double-tap-check: ${checks} checks (375x667 and 390x844: a double tap on Home's Join is one tap; a deliberate Join and a typed code are answered)`);
