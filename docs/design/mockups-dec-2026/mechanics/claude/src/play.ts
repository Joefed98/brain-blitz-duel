/** Mockup tool only: plays a game's recorded run on its real screen and saves moments of it (how each game was watched first). */
import { mkdirSync } from "node:fs";
import { launch, open } from "./stage";
const [out, times, ...ids] = process.argv.slice(2) as [string, string, ...string[]];
mkdirSync(out, { recursive: true });
const b = await launch();
for (const id of ids) {
  try {
    const g = await open(b, id, { threeD: process.env.THREE === "1" });
    let at = 0; const ticks: number[] = [];
    for (const [i, t] of times.split(",").map(Number).entries()) {
      while (at < t * 1000) { const d = Math.min(250, t * 1000 - at); await g.run(d); at += d; }
      await g.page.screenshot({ path: `${out}/${id}-${i}.png` });
      ticks.push(await g.page.evaluate(() => (window as any).__mechTick));
    }
    console.log(id, "ticks", ticks.join(","), [...new Set(g.errors)].slice(0, 3).join(" | "));
    await g.close();
  } catch (e) { console.log(id, "FAILED", String(e).slice(0, 300)); }
}
await b.close();
