/** The control sheets, one a shape: `node sheets.mjs <folder with the stills> <out folder>`. Stills come from `render.mjs --still`. */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../..");
const [stills, out] = process.argv.slice(2);
const uri = (p, t) => `data:${t};base64,${readFileSync(p).toString("base64")}`;
const font = uri(join(root, "public/fonts/archivo-var-latin.woff2"), "font/woff2");
const SHEETS = [
  { file: "1-box-controls", title: "Inside the box: controls", still: "1-box-played-well-122", second: "1-box-played-well-84",
    marks: [[140, 465, "You. The view sits behind you and turns with you."], [220, 508, "The star, with how many squares away it is."], [224, 392, "Dashed line: how far across, and how far down, from where you are pointing."], [177, 392, "Amber cross: where you will hit the wall ahead."], [158, 610, "Speed lane: a tube of hoops, quick either way."], [230, 335, "Wormhole: fly in, come out of its twin the same way."], [100, 370, "Red ring: a rock lands here in two seconds."]],
    swipes: ["Turn left", "Turn right", "Climb", "Dive"],
    more: ["A star behind you", "The double arrow says which way to turn and how far away it is. Two swipes the same way turn you right round. The blue hoop runs round all four walls level with the star: fly to the hoop, then swipe."] },
  { file: "2-cube-controls", title: "Outside of the cube: controls", still: "2-cube-played-well-385", second: "2-cube-played-well-336",
    marks: [[132, 424, "You, just out of a wormhole on the far face."], [45, 525, "Gold star, just over the edge. Its ring is the time left."], [282, 393, "Dotted star: the real one is right behind here, on the far side."], [371, 352, "Arrow: the quickest way round to it, and how many squares."], [245, 537, "Speed lane: a belt right round the cube."], [318, 520, "Your tail, wrapped over the edge."]],
    swipes: ["Go left", "Go right", "Go up", "Go down"],
    more: ["Over an edge", "Keep going and the cube rolls under you. Up on the screen stays up, so no swipe ever changes its meaning. It starts to lean before you get there, and the sky never moves."] },
  { file: "3-drum-controls", title: "Round the drum: controls", still: "3-drum-played-well-210", second: "3-drum-played-well-588",
    marks: [[193, 572, "You. The drum turns to keep you near the middle."], [58, 327, "Gold star. Its ring is the time left."], [273, 492, "Dotted star: the real one, seen through the glass on the far side."], [373, 492, "Arrow: the shorter way round, and how many squares."], [68, 433, "Wormhole: straight through the middle to the far side."], [130, 466, "Speed lane: one belt round, two up and down."], [330, 400, "Your tail, going round the back."]],
    swipes: ["Go left", "Go right", "Go up", "Go down"],
    more: ["Off the top", "The top and bottom rims join: go off the top and you come back at the bottom in the same column, as on the old board. The drum only ever turns left and right. It never tips."] },
];
const P = 414, K = P / 390;
const arrow = (d) => `<svg viewBox="0 0 60 60" width="60" height="60"><g transform="rotate(${{ left: 180, right: 0, up: -90, down: 90 }[d]} 30 30)" fill="none" stroke="#8FD8FF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 30H50M34 14L50 30L34 46"/></g></svg>`;
const page = (s) => `<!doctype html><style>@font-face{font-family:Archivo;src:url(${font});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}body{margin:0;width:780px;background:#0B0628;color:#F3F0FF;font:500 25px/1.28 Archivo;padding:34px 28px 38px}
h1{font:800 42px/1.1 Archivo;font-stretch:112%;margin:0 0 26px}h2{font:800 31px/1.15 Archivo;margin:0 0 10px}
.top{display:flex;gap:24px}.ph{position:relative;width:${P + 16}px;flex:none;border:8px solid #2C2350;border-radius:46px;overflow:hidden;height:${Math.round(844 * K) + 16}px}
.ph img{width:${P}px;display:block}.dot{position:absolute;width:36px;height:36px;margin:-18px;border-radius:50%;background:#fff;color:#120A35;font:800 23px/36px Archivo;text-align:center;box-shadow:0 0 0 3px #120A35}
ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:17px;font-size:26px}li{display:grid;grid-template-columns:36px 1fr;gap:10px}li b{width:32px;height:32px;border-radius:50%;background:#fff;color:#120A35;font:800 21px/32px Archivo;text-align:center}
.pad{position:absolute;left:0;right:0;bottom:22px;height:180px}.pad svg{position:absolute;left:50%;top:0;transform:translateX(-50%)}
.sw{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:28px 0 30px}.sw div{display:flex;align-items:center;gap:18px;background:#1B1248;border-radius:18px;padding:14px 22px;font-weight:700;font-size:29px}
.more{display:grid;grid-template-columns:230px 1fr;gap:26px;align-items:center}.more figure{margin:0;height:310px;border-radius:26px;overflow:hidden;border:6px solid #2C2350}.more img{width:218px;display:block;margin-top:${s.file[0] === "1" ? -8 : -70}px}p{margin:0}</style>
<h1>${s.title}</h1><div class="top"><div class="ph"><img src="${uri(join(stills, s.still + ".png"), "image/png")}">
<div class="pad"><svg width="240" height="190" viewBox="0 0 240 190"><g stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M120 62V14M104 30L120 14L136 30M120 128V176M104 160L120 176L136 160M87 95H30M46 79L30 95L46 111M153 95H210M194 79L210 95L194 111"/></g><circle cx="120" cy="95" r="25" fill="#fff" fill-opacity=".9"/></svg></div>
${s.marks.map(([x, y], i) => `<div class="dot" style="left:${x * K + (x > 340 ? -34 : 34)}px;top:${y * K - 24}px">${i + 1}</div>`).join("")}</div>
<ol>${s.marks.map(([, , t], i) => `<li><b>${i + 1}</b><span>${t}</span></li>`).join("")}</ol></div>
<div class="sw">${["left", "right", "up", "down"].map((d, i) => `<div>${arrow(d)}${s.swipes[i]}</div>`).join("")}</div>
<div class="more"><figure><img src="${uri(join(stills, s.second + ".png"), "image/png")}"></figure><div><h2>${s.more[0]}</h2><p>${s.more[1]}</p></div></div>`;
const b = await chromium.launch();
await Promise.all(SHEETS.map(async (s) => { const p = await b.newPage({ viewport: { width: 780, height: 800 }, deviceScaleFactor: 1.5 }); await p.setContent(page(s)); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: join(out, s.file + ".jpg"), type: "jpeg", quality: 90, fullPage: true }); }));
await b.close();
