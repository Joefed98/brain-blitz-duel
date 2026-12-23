// The comparison sheet: node sheet.mjs   (after shot.mjs)
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
const here = (p) => new URL(p, import.meta.url);
const uri = (p, type) => `data:${type};base64,${readFileSync(here(p)).toString("base64")}`;
const pic = (p) => uri(p, "image/webp");
const OLD = "../../../round-5/bubble/",
  NEW = "../";
const face = uri("../../../../../../../../public/fonts/archivo-var-latin.woff2", "font/woff2");
const shot = (from, size, cap) =>
  `<figure style="width:${size.startsWith("390") ? 620 : 596}px"><img src="${pic(`${from}mid-${size}.webp`)}"><figcaption>${cap}</figcaption></figure>`;
// Bubble centres on the close-up picture, in its own 2x pixels.
const at = [
  [139, 263],
  [390, 263],
  [641, 263],
  [139, 523],
  [390, 523],
  [641, 523],
  [139, 783],
  [390, 783],
  [641, 783],
];
const ball = ([x, y], from, px, grey) => {
  const k = px / 218; // a close-up bubble is 218 of the picture's pixels across, with its edge
  return `<i style="width:${px}px;height:${px}px;border-radius:50%;${grey ? "filter:grayscale(1);" : ""}background:url(${pic(`${from}close-390x844.webp`)}) ${-(x - 109) * k}px ${-(y - 109) * k}px / ${780 * k}px auto"></i>`;
};
const row = (px, grey) =>
  `<div class="balls" style="gap:${px > 60 ? 22 : 18}px">${at.map((p) => ball(p, NEW, px, grey)).join("")}</div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px;width:2600px}
h1{font-size:48px;font-weight:800;margin-bottom:26px}h2{font-size:26px;font-weight:700;margin:40px 0 16px;color:#F2C96B}
.row{display:flex;gap:28px;align-items:flex-start}.pair{display:flex;gap:16px}img{width:100%;display:block;border-radius:14px}
figcaption{font-size:22px;font-weight:600;color:#C5CEEC;margin-top:10px}.balls{display:flex;align-items:center;margin-bottom:22px}i{display:block;flex:none}
</style><h1>Coral Pop, the crab redrawn</h1>
<div class="row" style="align-items:center">${[
  [OLD, "Current"],
  [NEW, "New"],
]
  .map(([f, c]) => `<figure>${ball(at[0], f, 300)}<figcaption>${c}</figcaption></figure>`)
  .join("")}
<div style="margin-left:60px"><h2 style="margin-top:0">Every bubble, enlarged</h2>${row(110)}<h2 style="margin-top:14px">At playing size, 38 px, then without colour</h2>${row(38)}${row(38, true)}</div></div>
<div class="row"><div><h2>Mid-play, 390 × 844</h2><div class="pair">${shot(OLD, "390x844", "Current")}${shot(NEW, "390x844", "New")}</div></div>
<div><h2>Mid-play, 375 × 667</h2><div class="pair">${shot(OLD, "375x667", "Current")}${shot(NEW, "375x667", "New")}</div></div></div>`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 2600, height: 900 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
writeFileSync(
  here("../sheet.jpg"),
  await p.screenshot({ fullPage: true, type: "jpeg", quality: 92 }),
);
await b.close();
