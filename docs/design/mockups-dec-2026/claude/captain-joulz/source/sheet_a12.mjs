// node sheet_ab.mjs : helmets A1 and A2 on A's body, side by side, from pick/, as captain-joulz-a1-or-a2.png, in the app's own font.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), repo = join(root, "../../../../..");
const pic = (n, k) => { const b = readFileSync(join(root, "pick", n + ".png")); return `<img src="data:image/png;base64,${b.toString("base64")}" style="width:${b.readUInt32BE(16) * k}px;height:${b.readUInt32BE(20) * k}px">`; };
const fig = (n, t, k) => `<figure><div>${pic(n, k)}</div><figcaption>${t}</figcaption></figure>`;
const GROUNDS = ["radial-gradient(500px 200px at 50% 130%,#5A2413,transparent 75%),linear-gradient(#15172A,#0A0B14)", "linear-gradient(#8FC4EE,#E6EEF2)"];
const side = (v, title) => `<section><h2><b>${v.toUpperCase()}</b>${title}</h2>
<div class=heads>${pic(v + "-head-front", 1.18)}${pic(v + "-head-three-quarter", 1.18)}</div>
<div class=row>${fig(v + "-front", "Front", 0.8)}${fig(v + "-three-quarter", "Three-quarter", 0.8)}${fig(v + "-back", "Back", 0.8)}</div>
<div class=row>${fig(v + "-run", "Run", 0.64)}${fig(v + "-celebrate", "Celebrate", 0.64)}</div>
${GROUNDS.map((g) => `<div class=g style="background:${g}">${["front", "three-quarter", "run", "celebrate", "back"].map((n) => pic(`small-${v}-${n}`, 0.25)).join("")}</div>`).join("")}<p>70 px tall, as on a phone</p></section>`;
const html = `<style>
@font-face{font-family:A;src:url(data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:2640px;padding:56px;background:radial-gradient(1700px 1200px at 50% 0,#7C89A8,#48536F 70%);color:#F3F6FF;font:600 24px A;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:56px}
body{position:relative;column-gap:96px}body::before{content:"";position:absolute;left:50%;top:56px;bottom:56px;border-left:2px solid #ffffff2e}
h2{font:750 34px/1.1 A;display:flex;align-items:center;gap:22px;margin-bottom:20px}h2 b{font:850 92px/1 A}
.row{display:flex;justify-content:space-evenly;align-items:flex-end;margin-bottom:34px}figure{display:flex;flex-direction:column;align-items:center}figcaption,p{margin-top:10px;color:#E3E9F8;text-align:center}
.heads{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:40px}.heads img{width:100%!important;height:auto!important;border-radius:20px;background:#5C6885}
.g{height:128px;border-radius:20px;display:flex;justify-content:space-evenly;align-items:center;margin-bottom:14px}</style>${side("a1", "Soldier helmet")}${side("a2", "Pilot helmet")}`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 2640, height: 1000 }, deviceScaleFactor: 1.35 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(root, "captain-joulz-a1-or-a2.png"), fullPage: true });
await b.close();
