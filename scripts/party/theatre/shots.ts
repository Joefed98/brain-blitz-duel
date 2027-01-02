/**
 * Pictures of the party games: bun scripts/party/theatre/shots.ts <out> tv:<game>:<n>:<seed>:<tick,tick…> pad:<game>:<n>:<seed>:<tick,…>:<seat> after:… poses
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { startTheatre } from "./server";

const [out, ...jobs] = process.argv.slice(2);
mkdirSync(out!, { recursive: true });
const { origin, close } = await startTheatre();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(
  jobs.map(async (job) => {
    const [view, game = "", n = "8", seed = "7", ticks = "0", seat = "0", size = ""] = job.split(":");
    const tv = view === "tv" || view === "poses";
    const [width, height] = size ? size.split("x").map(Number) : tv ? [1280, 720] : [390, 844];
    const page = await browser.newPage({ viewport: view === "poses" ? { width: 1600, height: 900 } : { width: width!, height: height! } });
    page.on("pageerror", (e) => console.log(job, "ERROR", e.message));
    page.on("console", (m) => m.type() === "error" && console.log(job, m.text().slice(0, 400)));
    await page.goto(`${origin}/theatre.html?${view === "poses" ? `poses=${game}` : `view=${view}&game=${game}&n=${n}&seed=${seed}&seat=${seat}`}`);
    await page.waitForFunction(() => "theatre" in window, null, { timeout: 90_000 });
    if (view === "poses" || view === "after") {
      await page.waitForFunction(() => (window as never as { theatre: { ready: boolean } }).theatre.ready, null, { timeout: 90_000 });
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${out}/${view === "poses" ? `poses=${game}` : `after-${game}-${n}-${seat}${size && `-${size}`}`}.png` });
      return page.close();
    }
    for (const t of ticks.split(",").map(Number)) {
      // A little run-up, so what moves with time is under way.
      await page.evaluate(async (at) => {
        const { theatre } = window as never as { theatre: { ready: boolean; draw(t: number): void } };
        for (let i = 0; i < 400 && !theatre.ready; i++) {
          theatre.draw(Math.max(0, at - 40));
          await new Promise((r) => setTimeout(r, 100));
        }
        for (let k = 40; k >= 0; k -= 4) theatre.draw(Math.max(0, at - k));
      }, t);
      await page.waitForTimeout(view === "pad" ? 300 : 60);
      await page.screenshot({ path: `${out}/${view}-${game}-${n}-${t}${view === "pad" ? `-${seat}` : ""}${size && `-${size}`}.png` });
    }
    await page.close();
  }),
);
await browser.close();
await close();
