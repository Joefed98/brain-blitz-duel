// bun sheet5.ts : the review fixes beside the pictures they replace → ../review-fix/before-and-after.jpg
// With OLD=<folder> holding Ringer's first review-fix pictures: its new sign beside them
//   → ../review-fix/alleyroll/sign-before-and-after.jpg
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
const at = (p: string) => new URL(p, import.meta.url).pathname;
const b64 = (p: string) => readFileSync(at(p)).toString("base64");
// [heading, the picture until now, the new one], each a path between ".." and the size
const PAIRS: [string, string, string, string, string][] = [
  ["Curl Champ", "Aiming", "round-4/curling", "mid", "aim"],
  ["Curl Champ", "The delivery", "round-4/curling", "mid", "mid"],
  ["Curl Champ", "Sweeping", "round-4/curling", "sweep", "sweep"],
  ["Flightpath", "Mid-play", "round-3/bullseye", "middle", "middle"],
  ["Top Bins", "Mid-play", "round-4/freekick", "mid", "mid"],
  ["Ringer", "Mid-play", "alleyroll", "mid", "mid"],
];
const S = 0.86;
const img = (p: string, w: number, h: number, cap: string, cls = "") =>
  `<figure class="${cls}"><img style="width:${w * S}px;height:${h * S}px" src="data:image/jpeg;base64,${b64(p)}"><figcaption>${cap}</figcaption></figure>`;
const block = ([name, what, old, a, z]: (typeof PAIRS)[number]) => {
  const id = old.split("/").at(-1)!;
  const pair = (w: number, h: number) =>
    `<div class="p">${img(`../${old}/${w}x${h}-${a}.jpg`, w, h, "Now")}${img(`../review-fix/${id}/${w}x${h}-${z}.jpg`, w, h, "Fixed", "new")}</div>`;
  return `<section><h2>${name} <span>${what}</span></h2><div class="r">${pair(390, 844)}${pair(375, 667)}</div></section>`;
};
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64("../../../../../../public/fonts/archivo-var-latin.woff2")});font-weight:100 900}
body{margin:0;padding:52px 56px;background:#0b1024;color:#eef2ff;font-family:A;width:max-content}
h1{font-size:56px;margin:0;font-weight:800}h1 span{display:block;font-size:26px;font-weight:500;color:#aab6da;margin-top:10px}
main{display:grid;grid-template-columns:auto auto;gap:20px 72px}
h2{font-size:42px;margin:44px 0 18px;font-weight:800}h2 span{font-weight:500;color:#aab6da;margin-left:10px}
.r{display:flex;gap:44px;align-items:flex-start}.p{display:flex;gap:18px}
figure{margin:0}img{border-radius:22px;display:block}
figcaption{font-size:24px;font-weight:700;margin-top:12px;color:#aab6da}.new figcaption{color:#ffc95c}`;
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
async function page(html: string, out: string) {
  const p = await br.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1.25 });
  await p.setContent(`<style>${css}</style>${html}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const box = (await p.locator("body").boundingBox())!;
  await p.setViewportSize({ width: Math.ceil(box.width), height: Math.ceil(box.height) });
  await p.screenshot({ path: at(out), type: "jpeg", quality: 87 });
  await p.close();
}
const AREA = "<span>Play area 390 × 792 px on 390 × 844, and 375 × 615 px on 375 × 667</span>";
await page(
  `<h1>Review fixes, now beside fixed${AREA}</h1><main>${PAIRS.map(block).join("")}</main>`,
  "../review-fix/before-and-after.jpg",
);
const OLD = process.env.OLD;
if (OLD) {
  const pair = (w: number, h: number) =>
    `<div class="p">${img(resolve(OLD, `${w}x${h}-mid.jpg`), w, h, "Now")}${img(`../review-fix/alleyroll/${w}x${h}-mid.jpg`, w, h, "Fixed", "new")}</div>`;
  await page(
    `<h1>Ringer: the sign${AREA}</h1><section><h2>Mid-play</h2><div class="r">${pair(390, 844)}${pair(375, 667)}</div></section>`,
    "../review-fix/alleyroll/sign-before-and-after.jpg",
  );
}
await br.close();
