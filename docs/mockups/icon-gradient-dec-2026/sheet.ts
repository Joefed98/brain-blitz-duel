/** The one sheet: index.html drawn wide, saved as sheet.webp. */
import { writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--allow-file-access-from-files"],
});
const page = await browser.newPage({
  viewport: { width: 2460, height: 1400 },
  deviceScaleFactor: 2,
});
await page.goto(`file://${import.meta.dir}/index.html`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const img = await loadImage(await page.screenshot({ fullPage: true }));
const c = createCanvas(img.width, img.height);
c.getContext("2d").drawImage(img, 0, 0);
writeFileSync(`${import.meta.dir}/sheet.webp`, c.toBuffer("image/webp", 85));
const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
await phone.goto(`file://${import.meta.dir}/index.html`);
console.log(
  img.width,
  img.height,
  "phone overflow",
  await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth),
);
if (process.argv[2]) await phone.screenshot({ path: process.argv[2], fullPage: true });
await browser.close();
