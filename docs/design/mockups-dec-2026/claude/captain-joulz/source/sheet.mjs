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
const PAL = [["Armour", ["#14244F", "#304F98", "#769CE8"]], ["Suit", ["#0B1536", "#182C68", "#2B4A97"]], ["Gold", ["#D07F12", "#FFBE2E", "#FFE58C"]], ["Cape", ["#CF7510", "#FFB521", "#FFDC6E"]], ["Visor", ["#0FA6D6", "#2BE4FF", "#C9FBFF"]], ["Ink", ["#060B1F", "#4A2306", "#02030A"]]];
const GROUNDS = [["linear-gradient(#1B2A5C,#0C1433)", ["wall-landing", "crouch", "spring"]], ["linear-gradient(#5FAE57,#2E7446)", ["vine-swing", "flight", "tumble"]], ["linear-gradient(#202A4A,#11182F)", ["sneak", "loot-2", "loot-3"]], ["linear-gradient(#B9BED6,#8D93B4)", ["run", "sprint", "back"]]];
const html = `<style>
@font-face{font-family:A;src:url(data:font/woff2;base64,${b64(join(repo, "public/fonts/archivo-var-latin.woff2"))});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:1800px;padding:64px 60px 60px;background:radial-gradient(1500px 1100px at 50% 0,#4A5F9E,#2C3B70 70%);color:#F3F6FF;font:600 22px A}
h1{font:800 64px/1 A;letter-spacing:-.01em}h2{font:750 28px/1 A;margin:56px 0 18px}
figure{display:flex;flex-direction:column;align-items:center}figure>div{flex:1;display:flex;align-items:flex-end;justify-content:center}figcaption{margin-top:14px;color:#C6D0F0}
.turn{display:grid;grid-template-columns:repeat(5,1fr);margin-top:36px;align-items:end}.poses{display:grid;grid-template-columns:repeat(5,1fr);row-gap:40px}
.poses .air>div{align-items:center}.cycle{display:grid;grid-template-columns:repeat(8,minmax(0,1fr))}.cycle img{max-width:none;margin:0 -12px}
.low{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:20px}.g{height:160px;border-radius:20px;display:flex;justify-content:space-evenly;align-items:center}
.pal{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}.pal div{display:flex;height:64px;border-radius:14px;overflow:hidden}.pal i{flex:1}.pal i:nth-child(2){flex:2}.pal p{margin-top:12px;color:#C6D0F0}
</style><h1>Captain Joulz</h1>
<div class=turn>${[["turn-front", "Front"], ["turn-three-quarter", "Three-quarter"], ["turn-side", "Side"], ["turn-back-three-quarter", "Back three-quarter"], ["turn-back", "Back"]].map(([n, t]) => fig(n, t, 0.80)).join("")}</div>
<h2>Poses</h2><div class=poses>${POSES.map(([n, t]) => fig(n, t, 0.355, /flight|tumble|wall|climb|swing/.test(n) ? "air" : "")).join("")}</div>
<h2>The run, frame by frame</h2><div class=cycle>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<div>${pic("run-cycle-" + i, 0.37)}</div>`).join("")}</div>
<h2>At phone size: he stands 70 px</h2><div class=low>${GROUNDS.map(([g, l]) => `<div class=g style="background:${g}">${l.map(small).join("")}</div>`).join("")}</div>
<h2>Colours</h2><div class=pal>${PAL.map(([t, c]) => `<section><div>${c.map((x) => `<i style="background:${x}"></i>`).join("")}</div><p>${t}</p></section>`).join("")}</div>`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1.5 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(root, "captain-joulz-sheet.png"), fullPage: true });
await b.close();
