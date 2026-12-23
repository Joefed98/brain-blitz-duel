// node sheet_final.mjs [heads] : final/helmet-before-and-after.png and final/captain-joulz-3d-sheet.png, from pick/ and final/3d/, in the app's own font.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), repo = join(root, "../../../../..");
const pic = (f, k) => { const b = readFileSync(join(root, f + ".png")); return `<img src="data:image/png;base64,${b.toString("base64")}" style="width:${b.readUInt32BE(16) * k}px;height:${b.readUInt32BE(20) * k}px">`; };
const P = (n, k) => pic("final/3d/" + n, k), fig = (n, t, k, c = "") => `<figure class="${c}"><div>${P(n, k)}</div><figcaption>${t}</figcaption></figure>`;
const CSS = `@font-face{font-family:A;src:url(data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{padding:64px 60px;background:radial-gradient(1500px 1100px at 50% 0,#7C89A8,#48536F 70%);color:#F3F6FF;font:600 22px A}h1{font:800 64px/1 A}h2{font:750 30px/1 A;margin:56px 0 20px}
figure{display:flex;flex-direction:column;align-items:center}figure>div{flex:1;display:flex;align-items:flex-end;justify-content:center}figcaption{margin-top:14px;color:#E3E9F8}img{max-width:none}
.ba{display:grid;grid-template-columns:1fr 1fr;gap:36px}.ba img,.heads img{width:100%!important;height:auto!important;border-radius:20px;background:#5C6885}.ba section{display:grid;gap:24px}.ba h2{margin:40px 0 0;font-size:40px}
.heads{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:44px}.turn{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));margin-top:36px;align-items:end}.poses{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));row-gap:40px}
.poses .air>div{align-items:center}.cycle{display:grid;grid-template-columns:repeat(8,minmax(0,1fr))}.cycle img{margin:0 -12px}.g{height:170px;border-radius:20px;display:flex;justify-content:space-evenly;align-items:center;margin-top:20px}
.pal{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}.pal div{display:flex;height:64px;border-radius:14px;overflow:hidden}.pal i{flex:1}.pal i:nth-child(2){flex:2}.pal p{margin-top:12px;color:#E3E9F8}`;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const shoot = async (file, w, html) => { const p = await b.newPage({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 1.5 }); await p.setContent(`<style>${CSS}</style>${html}`); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }); await p.screenshot({ path: join(root, "final", file), fullPage: true }); await p.close(); };
const V = ["head-three-quarter", "head-front", "head-side"];
await shoot("helmet-before-and-after.png", 1600, `<h1>Captain Joulz's helmet</h1><div class=ba><section><h2>Before</h2>${V.map((n) => pic("pick/g1-" + n, 1)).join("")}</section><section><h2>After</h2>${V.map((n) => P(n, 1)).join("")}</section></div>`);
if (process.argv[2] !== "heads") {
  const POSES = [["run", "Run"], ["sprint", "Sprint"], ["dip", "Sprint dip"], ["crouch", "Crouch"], ["spring", "Spring"], ["wall-landing", "Wall landing"], ["climb", "Climb"], ["vine-swing", "Vine swing"], ["flight", "Flight"], ["tumble", "Tumble"], ["sneak", "Sneak"], ["loot-1", "Loot, one bar"], ["loot-2", "Loot, two bars"], ["loot-3", "Loot, three bars"], ["celebrate", "Celebrate"]];
  const PAL = [["Armour", ["#08090B", "#1A1D22", "#5E6875"]], ["Suit", ["#0B0C0F", "#24272C", "#3B4048"]], ["Gold", ["#D07F12", "#FFBE2E", "#FFE58C"]], ["Cape", ["#CF7510", "#FFB521", "#FFDC6E"]], ["Visor and helmet lights", ["#22D6FF", "#8DF4FF", "#F2FFFF"]], ["Chest bolt, lit", ["#FFB21E", "#FFD658", "#FFF3B4"]]];
  const PHONE = ["run", "sprint", "spring", "wall-landing", "crouch", "tumble", "flight", "vine-swing", "sneak", "loot-3", "celebrate", "front", "back"], GROUNDS = ["radial-gradient(900px 260px at 50% 120%,#5A2413,transparent 70%),linear-gradient(#15172A,#0A0B14)", "linear-gradient(#8FC4EE,#E6EEF2)"];
  await shoot("captain-joulz-3d-sheet.png", 1800, `<h1>Captain Joulz, the 3D model</h1>
<div class=turn>${[["turn-front", "Front"], ["turn-three-quarter", "Three-quarter"], ["turn-side", "Side"], ["turn-back-three-quarter", "Back three-quarter"], ["turn-back", "Back"]].map(([n, t]) => fig(n, t, 0.76)).join("")}</div>
<div class=heads>${["head-front", "head-three-quarter", "head-side", "head-back"].map((n) => P(n, 1)).join("")}</div>
<h2>Poses</h2><div class=poses>${POSES.map(([n, t]) => fig(n, t, 0.355, /flight|tumble|wall|climb|swing/.test(n) ? "air" : "")).join("")}</div>
<h2>The run, frame by frame</h2><div class=cycle>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<div>${P("run-cycle-" + i, 0.37)}</div>`).join("")}</div>
<h2>70 px tall, as on a phone</h2>${GROUNDS.map((g) => `<div class=g style="background:${g}">${PHONE.map((n) => P("small-" + n, 0.25)).join("")}</div>`).join("")}
<h2>Colours</h2><div class=pal>${PAL.map(([t, c]) => `<section><div>${c.map((x) => `<i style="background:${x}"></i>`).join("")}</div><p>${t}</p></section>`).join("")}</div>`);
}
await b.close();
