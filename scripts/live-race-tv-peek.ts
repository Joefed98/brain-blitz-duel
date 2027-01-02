/**
 * A look at one live race on the room's TV: screenshots at ticks of the race. A tool, not a check.
 *   bun scripts/live-race-tv-peek.ts <game> [runs=1,0,2,3] [at=w1,300,1200,end] [out=folder] [slow=3] [size=1920x1080]
 * `w1`: a second after the page opens; a number, a tick of the race; `end`, the result.
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { openRaceTv, slowClock, startRaceTvBench } from "./live-race-bench";
import { CHROMIUM_PATHS } from "./theme-screens";

const [type = "hover", ...rest] = process.argv.slice(2);
const arg = (name: string, or: string) => rest.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1) ?? or;
const slow = Number(arg("slow", "3"));
const out = arg("out", "/tmp/live-race-peek");
const [width, height] = arg("size", "1920x1080").split("x").map(Number) as [number, number];
mkdirSync(out, { recursive: true });
const bench = await startRaceTvBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const { page, errors } = await openRaceTv(browser, bench.origin, { type, who: arg("runs", "1,0,2,3").split(",").map(Number) }, { width, height }, slow > 1 ? slowClock(slow) : undefined);
for (const t of arg("at", "w1,300,1200").split(",")) {
  if (t[0] === "w") await page.waitForTimeout(Number(t.slice(1)) * 1000 * slow);
  else if (t === "end") {
    await page.waitForSelector("[data-tv-race-result]", { timeout: 120_000 * slow }).catch(() => console.log("no result"));
    await page.waitForTimeout(3_500 * slow);
  } else await page.waitForFunction((n) => (window as unknown as { __raceTv: { tick: number } }).__raceTv.tick >= n, Number(t), { timeout: 120_000 * slow, polling: 30 });
  await page.screenshot({ path: `${out}/tv-${type}-${t}.png` });
  console.log(t, await page.evaluate(() => `${document.querySelector("[data-tv-race],[data-tv-race-result]")?.getAttribute("aria-label")} | tick ${(window as unknown as { __raceTv: { tick: number; sent: string[] } }).__raceTv.tick}`));
}
if (errors.length) console.log("page errors:", errors.slice(0, 5));
await browser.close();
await bench.close();
process.exit(0);
