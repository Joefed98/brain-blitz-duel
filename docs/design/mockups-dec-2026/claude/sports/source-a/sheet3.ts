// bun sheet3.ts : mid-play in rounds 1, 2 and 3 for Flightpath and Curl Champ → ../round-3/rounds-1-2-3.jpg
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const at = (p: string) => new URL(p, import.meta.url).pathname;
const b64 = (p: string) => readFileSync(at(p)).toString("base64");
const GAMES: [string, string, [string, string][]][] = [
  [
    "bullseye",
    "Flightpath",
    [
      ["near", "Near"],
      ["middle", "Middle"],
      ["far", "Far"],
    ],
  ],
  ["curling", "Curl Champ", [["mid", ""]]],
];
const row = (id: string, w: number, h: number, now: [string, string][]) => {
  const round = (n: number, dir: string, fr: [string, string][]) =>
    `<div class="g${n === 3 ? " new" : ""}"><b>Round ${n}</b><div class="f">${fr
      .map(
        ([f, l]) =>
          `<figure><img style="width:${w}px;height:${h}px" src="data:image/jpeg;base64,${b64(`${dir}${id}/${w}x${h}-${f}.jpg`)}"><figcaption>${l}</figcaption></figure>`,
      )
      .join("")}</div></div>`;
  const mid: [string, string][] = [["mid", ""]];
  return `<h3>${w} × ${h} <span>play area ${w} × ${h - 52} px</span></h3><div class="r">${round(1, "../", mid)}${round(2, "../round-2/", mid)}${round(3, "../round-3/", now)}</div>`;
};
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64("../../../../../../public/fonts/archivo-var-latin.woff2")});font-weight:100 900}
body{margin:0;padding:56px 60px 56px;background:#0b1024;color:#eef2ff;font-family:A}
h1{font-size:60px;margin:0;font-weight:800}h2{font-size:48px;margin:64px 0 0;font-weight:800}
h3{font-size:28px;margin:28px 0 14px;font-weight:800}h3 span{font-weight:500;color:#aab6da;margin-left:12px}
.r{display:flex;gap:60px}.g b{display:block;font-size:26px;margin-bottom:14px;color:#aab6da}.new b{color:#ffc95c}
.f{display:flex;gap:26px}figure{margin:0;width:390px}img{border-radius:22px;display:block}
figcaption{font-size:22px;font-weight:600;margin-top:12px;min-height:26px;color:#cdd6f2}`;
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await br.newPage({ viewport: { width: 2242, height: 1200 }, deviceScaleFactor: 1.5 });
await p.setContent(
  `<style>${css}</style><h1>Mid-play: rounds 1, 2 and 3</h1>${GAMES.map(([id, name, x]) => `<h2>${name}</h2>${row(id, 390, 844, x)}${row(id, 375, 667, x)}`).join("")}`,
);
await p.waitForTimeout(800);
await p.screenshot({
  path: at("../round-3/rounds-1-2-3.jpg"),
  type: "jpeg",
  quality: 88,
  fullPage: true,
});
await br.close();
