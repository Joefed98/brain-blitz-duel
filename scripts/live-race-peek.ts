/**
 * A look at one live race as a phone shows it: screenshots at moments after the page opens (the others come at 5 s, GO is at
 * about 8.5 s). A tool, not a check.   bun scripts/live-race-peek.ts <game> [runs=1,0,2,3] [at=12,20,end] [out=folder] [scale=1] [flat=1: the 2D pictures]
 * [slow=4: the page's clock at a quarter speed, so a machine with no graphics card keeps every tick] [drop=seat@tick:ms]
 * A moment is seconds on the page's clock, `t900` a tick of the race, or `end` the result.
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { openRace, slowClock, startRaceBench } from "./live-race-bench";
import { CHROMIUM_PATHS } from "./theme-screens";

const [type = "hover", ...rest] = process.argv.slice(2);
const arg = (name: string, or: string) => rest.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1) ?? or;
const who = arg("runs", "1,0,2,3").split(",").map(Number);
const slow = Number(arg("slow", "1"));
const drops = arg("drop", "").split(",").filter(Boolean).map((d) => d.split(/[@:]/).map(Number)).map(([seat, tick, forMs]) => ({ seat: seat!, tick: tick!, forMs: forMs! }));
const out = arg("out", "/tmp/live-race-peek");
mkdirSync(out, { recursive: true });
const bench = await startRaceBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const { page, errors } = await openRace(browser, bench.origin, { type, who, arrive: who.map((_, i) => 5_000 + i * 30), drops }, { w: 390, h: 844, scale: Number(arg("scale", "1")) }, (arg("flat", "") ? "window.__DUELZ_3D__ = [];" : "") + (slow > 1 ? slowClock(slow) : ""));
const t0 = Date.now();
for (const t of arg("at", "12,20").split(",")) {
  if (t === "end") await page.waitForFunction(`!!document.querySelector("[data-race-result]")`, null, { timeout: 115_000 * slow }).catch(() => console.log("no result"));
  else if (t[0] === "t") await page.waitForFunction((n) => (window as unknown as { __race: { tick: number } }).__race.tick >= n, Number(t.slice(1)), { timeout: 115_000 * slow, polling: 30 });
  else await page.waitForTimeout(Math.max(0, Number(t) * 1000 * slow - (Date.now() - t0)));
  if (t === "end") await page.waitForTimeout(600 * slow);
  await page.screenshot({ path: `${out}/${type}-${t}.png` });
  console.log(t, await page.evaluate(() => {
    const w = window as unknown as { __race: { tick: number; desyncs: number } };
    return JSON.stringify({ tick: w.__race.tick, desyncs: w.__race.desyncs, mode: document.querySelector<HTMLElement>("[data-live-race]")?.dataset["liveRace"], head: document.querySelector<HTMLElement>(".rcl-head")?.innerText.replace(/\s+/g, " ") });
  }));
}
if (errors.length) console.log("page errors:", errors.slice(0, 5));
await browser.close();
await bench.close();
process.exit(0);
