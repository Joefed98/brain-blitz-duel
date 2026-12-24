// Mid-play and the close-up with the redrawn crab, 2x: node shot.mjs   (round 5's serve.mjs must be running)
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
const at =
  "http://127.0.0.1:5311/docs/design/mockups-dec-2026/claude/strategy/round-5/bubble/source/bubble.html";
const crab = "../../../review-fix/bubble/source/assets/icon-crab.webp";
const out = new URL("../", import.meta.url).pathname;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
await Promise.all(
  [
    ["mid", 390, 844],
    ["mid", 375, 667],
    ["close", 390, 844],
  ].map(async ([f, width, height]) => {
    const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    p.on("pageerror", (e) => {
      console.log("ERR", f, e.message);
      process.exitCode = 1;
    });
    await p.goto(`${at}?f=${f}&size=${width}x${height}&crab=${crab}`);
    await p.waitForSelector("body[data-ready]", { timeout: 50000 });
    const png = (await p.screenshot()).toString("base64");
    const webp = await p.evaluate(async (d) => {
      const i = new Image();
      i.src = d;
      await i.decode();
      const c = document.createElement("canvas");
      c.width = i.width;
      c.height = i.height;
      c.getContext("2d").drawImage(i, 0, 0);
      return c.toDataURL("image/webp", 0.93);
    }, `data:image/png;base64,${png}`);
    writeFileSync(`${out}${f}-${width}x${height}.webp`, Buffer.from(webp.split(",")[1], "base64"));
    console.log(f, width, height);
  }),
);
await b.close();
