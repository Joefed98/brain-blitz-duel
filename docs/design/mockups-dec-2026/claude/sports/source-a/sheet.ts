// bun sheet.ts : round 1 beside round 2 for the four changed games → ../round-2/round-1-vs-round-2.jpg
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const at = (p: string) => new URL(p, import.meta.url).pathname;
const b64 = (p: string) => readFileSync(at(p)).toString("base64");
const GAMES: [string, string, [string, string][]][] = [
  ["puckrush", "Puck Rush", []],
  ["bintoss", "Swish", []],
  ["bullseye", "Flightpath", []],
  ["curling", "Curl Champ", [["sweep", "Sweeping (new)"]]],
];
const NAME: Record<string, Record<string, string>> = {
  bintoss: { start: "Start, one object called", mid: "Mid-play, two objects called" },
};
const shot = (dir: string, id: string, w: number, h: number, f: string, label: string) =>
  `<figure><img style="width:${w}px;height:${h}px" src="data:image/jpeg;base64,${b64(`${dir}${id}/${w}x${h}-${f}.jpg`)}"><figcaption>${label}</figcaption></figure>`;
const row = (id: string, w: number, h: number, extra: [string, string][]) => {
  const n = (f: string, d: string) => NAME[id]?.[f] ?? d;
  const pair = (dir: string, named: boolean) =>
    shot(dir, id, w, h, "start", named ? n("start", "Start") : "Start") +
    shot(dir, id, w, h, "mid", named ? n("mid", "Mid-play") : "Mid-play");
  return `<h3>${w} × ${h} <span>play area ${w} × ${h - 52} px</span></h3><div class="r"><div class="g"><b>Round 1</b><div class="f">${pair("../", false)}</div></div><div class="g new"><b>Round 2</b><div class="f">${pair("../round-2/", true)}${extra.map(([f, l]) => shot("../round-2/", id, w, h, f, l)).join("")}</div></div></div>`;
};
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64("../../../../../../public/fonts/archivo-var-latin.woff2")});font-weight:100 900}
body{margin:0;padding:56px 60px 72px;background:#0b1024;color:#eef2ff;font-family:A}
h1{font-size:60px;margin:0;font-weight:800}h2{font-size:48px;margin:72px 0 0;font-weight:800}
h3{font-size:28px;margin:28px 0 14px;font-weight:800}h3 span{font-weight:500;color:#aab6da;margin-left:12px}
.r{display:flex;gap:70px}.g b{display:block;font-size:26px;margin-bottom:14px;color:#aab6da}.new b{color:#ffc95c}
.f{display:flex;gap:26px}figure{margin:0;width:390px}img{border-radius:22px;display:block}
figcaption{font-size:22px;font-weight:600;margin-top:12px;color:#cdd6f2}`;
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await br.newPage({ viewport: { width: 2230, height: 1200 }, deviceScaleFactor: 1.25 });
await p.setContent(
  `<style>${css}</style><h1>Sports part A: round 1 beside round 2</h1>${GAMES.map(([id, name, x]) => `<h2>${name}</h2>${row(id, 390, 844, x)}${row(id, 375, 667, x)}`).join("")}`,
);
await p.waitForTimeout(800);
await p.screenshot({
  path: at("../round-2/round-1-vs-round-2.jpg"),
  type: "jpeg",
  quality: 86,
  fullPage: true,
});
await br.close();
