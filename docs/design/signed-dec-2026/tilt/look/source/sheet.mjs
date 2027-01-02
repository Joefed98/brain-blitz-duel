// The comparison sheet: node sheet.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
const here = (p) => new URL(p, import.meta.url);
const uri = (p, type) => `data:${type};base64,${readFileSync(here(p)).toString("base64")}`;
const OLD = "../../../round-5/tilt/",
  NEW = "../";
const face = uri("../../../../../../../../public/fonts/archivo-var-latin.woff2", "font/woff2");
const shot = (p, w, cap) =>
  `<figure style="width:${w}px"><img src="${uri(p, "image/webp")}"><figcaption>${cap}</figcaption></figure>`;
const pair = (title, a, b, size, w) =>
  `<div><h2>${title}</h2><div class="pair">${shot(`${OLD}${a}-${size}.webp`, w, "Current")}${shot(`${NEW}${b}-${size}.webp`, w, "New")}</div></div>`;
// Both close-ups are at the same scale, two and a half times the phone's size.
const close = (p, x, y, cap) =>
  `<figure><i style="background:url(${uri(p, "image/webp")}) ${-x * 2.5}px ${-y * 2.5}px / 975px auto"></i><figcaption>${cap}</figcaption></figure>`;
const list = [
  "The holes are true black in a clear pale rim.",
  "The marbles are 33 px across on the taller phone and 31 px on the smaller. They were 25 and 22 px. They are the brightest, richest colours on the table.",
  "To fit them, the maze is 9 by 13 bigger cells instead of 11 by 17. The table fills the width as before.",
  "The walls are a deeper brass, about a fifth less bright. The rail's gold comes down with them.",
  "The lamp is almost overhead, so wall shadows are short. The wood is the same dark walnut.",
  "The ice is a step darker, so it no longer outshines the marbles.",
];
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px;width:2600px}
h1{font-size:48px;font-weight:800;margin-bottom:26px}h2{font-size:26px;font-weight:700;margin:40px 0 16px;color:#F2C96B}
.row{display:flex;gap:44px;align-items:flex-start}.pair{display:flex;gap:16px}img{width:100%;display:block;border-radius:14px}
ul{padding-left:26px;width:1220px}li{font-size:27px;line-height:1.36;font-weight:500;color:#DDE3F8;margin:0 0 14px}
figcaption{font-size:22px;font-weight:600;color:#C5CEEC;margin-top:10px}i{display:block;width:580px;height:470px;border-radius:14px}
</style><h1>Tilt, holes and marbles first</h1>
<div class="row"><div class="pair">${close(`${OLD}mid-390x844.webp`, 112, 222, "Current, close up")}${close(`${NEW}mid-390x844.webp`, 130, 318, "New, close up")}</div>
<div><h2 style="margin-top:0">What changed</h2><ul>${list.map((q) => `<li>${q}</li>`).join("")}</ul></div></div>
<div class="row">${pair("Mid-play, 390 × 844", "mid", "mid", "390x844", 600)}${pair("Tilted to the right, 390 × 844", "dip-3", "tilted", "390x844", 600)}</div>
<div class="row">${pair("Mid-play, 375 × 667", "mid", "mid", "375x667", 577)}${pair("Tilted to the right, 375 × 667", "dip-3", "tilted", "375x667", 577)}</div>`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 2600, height: 900 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
writeFileSync(
  here("../sheet.jpg"),
  await p.screenshot({ fullPage: true, type: "jpeg", quality: 92 }),
);
await b.close();
