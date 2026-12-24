// node sheet.mjs : lays the poses/ pictures out as captain-joulz-sheet.png, in the app's own font.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, ".."), repo = join(root, "../../../../..");
const b64 = (f) => readFileSync(f).toString("base64");
const img = (n) => `data:image/png;base64,${b64(join(root, "poses", n + ".png"))}`;
const size = (n) => { const b = readFileSync(join(root, "poses", n + ".png")); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const pic = (n, k, s = "") => { const [w, h] = size(n); return `<img src="${img(n)}" style="width:${w * k}px;height:${h * k}px;${s}">`; };
const fig = (n, t, k, c = "") => `<figure class="${c}"><div>${pic(n, k)}</div><figcaption>${t}</figcaption></figure>`;
const POSES = [["run", "Run"], ["sprint", "Sprint"], ["dip", "Sprint dip"], ["crouch", "Crouch"], ["spring", "Spring"], ["wall-landing", "Wall landing"], ["climb", "Climb"], ["vine-swing", "Vine swing"], ["flight", "Flight"], ["tumble", "Tumble"], ["sneak", "Sneak"], ["loot-1", "Loot, one bar"], ["loot-2", "Loot, two bars"], ["loot-3", "Loot, three bars"], ["celebrate", "Celebrate"]];
const small = (n) => pic("small-" + n, 0.25);
const PAL = [["Armour", ["#08090B", "#1A1D22", "#5E6875"]], ["Suit", ["#0B0C0F", "#24272C", "#3B4048"]], ["Gold", ["#D07F12", "#FFBE2E", "#FFE58C"]], ["Cape", ["#CF7510", "#FFB521", "#FFDC6E"]], ["Visor, lit", ["#22D6FF", "#8DF4FF", "#F2FFFF"]], ["Bolt, lit", ["#FFB21E", "#FFD658", "#FFF3B4"]]];
const PHONE = ["run", "sprint", "spring", "wall-landing", "crouch", "tumble", "flight", "vine-swing", "sneak", "loot-3", "celebrate", "front", "back"];
const GROUNDS = [["Dark: a cave at night", "radial-gradient(900px 260px at 50% 120%,#5A2413,transparent 70%),linear-gradient(#15172A,#0A0B14)"], ["Light: open sky", "linear-gradient(#8FC4EE,#E6EEF2)"]];
const html = `<style>
@font-face{font-family:A;src:url(data:font/woff2;base64,${b64(join(repo, "public/fonts/archivo-var-latin.woff2"))});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:1800px;padding:64px 60px 60px;background:radial-gradient(1500px 1100px at 50% 0,#7C89A8,#48536F 70%);color:#F3F6FF;font:600 22px A}
h1{font:800 64px/1 A;letter-spacing:-.01em}h2{font:750 28px/1 A;margin:56px 0 18px}
figure{display:flex;flex-direction:column;align-items:center}figure>div{flex:1;display:flex;align-items:flex-end;justify-content:center}figcaption{margin-top:14px;color:#E3E9F8}
.turn{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));margin-top:36px;align-items:end}.poses{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));row-gap:40px}
.poses .air>div{align-items:center}.cycle{display:grid;grid-template-columns:repeat(8,minmax(0,1fr))}.cycle img{max-width:none;margin:0 -12px}
.low{display:grid;gap:20px}.g{height:170px;border-radius:20px;display:flex;justify-content:space-evenly;align-items:center}
.pal{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}.pal div{display:flex;height:64px;border-radius:14px;overflow:hidden}.pal i{flex:1}.pal i:nth-child(2){flex:2}.pal p{margin-top:12px;color:#E3E9F8}
.turn img,.poses img{max-width:none}</style><h1>Captain Joulz</h1>
<div class=turn>${[["turn-front", "Front"], ["turn-three-quarter", "Three-quarter"], ["turn-side", "Side"], ["turn-back-three-quarter", "Back three-quarter"], ["turn-back", "Back"]].map(([n, t]) => fig(n, t, 0.76)).join("")}</div>
<h2>Poses</h2><div class=poses>${POSES.map(([n, t]) => fig(n, t, 0.355, /flight|tumble|wall|climb|swing/.test(n) ? "air" : "")).join("")}</div>
<h2>The run, frame by frame</h2><div class=cycle>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<div>${pic("run-cycle-" + i, 0.37)}</div>`).join("")}</div>
<h2>At phone size, 70 px tall, on a dark and on a light game</h2><div class=low>${GROUNDS.map(([, g]) => `<div class=g style="background:${g}">${PHONE.map(small).join("")}</div>`).join("")}</div>
<h2>Colours</h2><div class=pal>${PAL.map(([t, c]) => `<section><div>${c.map((x) => `<i style="background:${x}"></i>`).join("")}</div><p>${t}</p></section>`).join("")}</div>`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1.5 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(root, "captain-joulz-sheet.png"), fullPage: true });
await b.close();
