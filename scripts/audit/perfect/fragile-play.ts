import { live } from "./live";
import { fragileFit } from "../../../src/lib/arcade/fragile.renderer";

await live("fragile", async ({ page, desktop, shot, wait }) => {
  const box = (await page.locator("[data-game-arena=canvas]").boundingBox())!;
  const fit = fragileFit(box.width, box.height);
  const pos = (x: number, y: number) => ({
    x: box.x + fit.ox + x * fit.k,
    y: box.y + fit.oy + y * fit.k,
  });
  const cdp = await page.context().newCDPSession(page);
  const contact = async (type: "touchStart" | "touchMove" | "touchEnd", x = 195, y = 660) => {
    if (desktop) {
      if (type === "touchEnd") return page.mouse.up();
      const p = pos(x, y);
      await page.mouse.move(p.x, p.y);
      if (type === "touchStart") await page.mouse.down();
    } else
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [pos(x, y)],
      });
  };
  type Probe = Window & {
    __duelzPayloads: unknown[];
    __arcadeProbe: (s: { tick: number; acted: number; next: number; kind?: unknown }) => void;
    lastTick?: { tick: number; acted: number; next: number; rev2: boolean };
  };
  await page.evaluate(() => {
    const w = window as unknown as Probe;
    w.__duelzPayloads = [];
    w.__arcadeProbe = ({ tick, acted, next, kind }) => {
      w.lastTick = { tick, acted, next, rev2: !!kind };
    };
  });
  const report = async (name: string) => {
    const sample = await page.evaluate(() => {
      const w = window as unknown as Probe;
      return { tick: w.lastTick, messages: w.__duelzPayloads.splice(0) };
    });
    if (!sample.tick) throw Error("Missing arcade frame");
    console.log(name, JSON.stringify(sample));
  };
  await wait(620);
  await report("Start");
  // An identical path, first within one frame then with an intervening tick
  // between samples. --stepped holds RAF still across each burst.
  for (const interval of [0, 32]) {
    await contact("touchStart");
    if (interval) await wait(interval);
    await contact("touchMove", 200, 634);
    if (interval) await wait(interval);
    await contact("touchMove", 206, 604);
    if (interval) await wait(interval);
    await contact("touchEnd");
    await wait(150);
    await report("Gap " + interval);
    await shot("gap-" + interval);
    await wait(450);
  }
  if (!process.argv.includes("--partial")) await wait(60000);
});
