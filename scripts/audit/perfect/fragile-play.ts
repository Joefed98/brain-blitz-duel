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
  await wait(620);
  await page.evaluate(() => {
    (window as Window & { __duelzPayloads?: unknown[] }).__duelzPayloads = [];
  });
  if (process.argv.includes("--keys")) {
    await page.keyboard.down("Space");
    await wait(30);
    await page.keyboard.down("ArrowUp");
    await wait(100);
    await page.keyboard.up("ArrowUp");
    await page.keyboard.up("Space");
  } else {
    await contact("touchStart");
    await contact("touchMove", 200, 634);
    await contact("touchMove", 206, 604);
    await contact("touchEnd");
  }
  await wait(150);
  console.log(
    "Input",
    await page.evaluate(() => (window as Window & { __duelzPayloads?: unknown[] }).__duelzPayloads),
    await page.locator("[data-arcade-live-score]").first().textContent({ timeout: 1500 }),
  );
  await shot("fast");
  await wait(450);
  await contact("touchStart");
  await wait(40);
  await contact("touchMove", 188, 644);
  await wait(40);
  await contact("touchMove", 181, 622);
  await wait(25);
  await contact("touchEnd");
  await wait(250);
  await shot("two");
  if (!process.argv.includes("--partial")) {
    await wait(60000);
    await shot("finish");
  }
});
