// node sheet.mjs <dir of the flat pictures> : per game, the flat picture under the very header of the 3D-look screen (its top 52 px), then the two side by side.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), repo = join(root, "../../../../../..");
const uri = (f, t) => `data:image/${t};base64,${readFileSync(f).toString("base64")}`;
const font = `@font-face{font-family:A;src:url(${uri(join(repo, "public/fonts/archivo-var-latin.woff2"), "woff2").replace("image", "font")});font-weight:100 900;font-stretch:62% 125%}`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const [id, flat, name] of [["ricochet", "moon-climb", "Moon Climb"], ["swing", "grappler", "Grappler"], ["nightshift", "night-shift", "Night Shift"]]) {
  const now = uri(join(root, "..", id, "mid-390x844.jpg"), "jpeg"), two = uri(join(process.argv[2], flat, "mid-390.png"), "png");
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.setContent(`<style>*{margin:0}body{background:#000}div{width:390px;height:52px;background:url(${now}) 0 0/390px 844px}img{display:block;width:390px;height:792px}</style><div></div><img src="${two}">`);
  const left = join(root, `${flat}-2d-390x844.jpg`); await p.screenshot({ path: left, type: "jpeg", quality: 93 });
  await p.setViewportSize({ width: 932, height: 1020 });
  await p.setContent(`<style>${font}*{box-sizing:border-box;margin:0}body{width:932px;height:1020px;padding:36px 50px;background:#1A2036;color:#F3F6FF;font:600 14px/1.35 A}h1{font:800 24px/1 A;margin-bottom:16px}main{display:grid;grid-template-columns:390px 390px;gap:52px}h2{font:800 28px/1 A;margin-bottom:12px}img{display:block;width:390px;height:844px;border-radius:26px}p{margin-top:14px;color:#C9D2EA}</style>
<h1>${name}</h1><main><section><h2>2D</h2><img src="${uri(left, "jpeg")}"></section><section><h2>3D</h2><img src="${now}"></section></main><p>Same moment, same level, same place for the Captain. Play area 390 × 792 px in both.</p>`);
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: join(root, `${flat}-2d-or-3d.jpg`), type: "jpeg", quality: 93 }); await p.close();
}
await b.close();
