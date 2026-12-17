// Round 3 pictures (Double Take, Labyrinth gates, Bomb Defusal, Three Cups; Matchmaker and Common Ground are signed off).
// Run from anywhere:  node docs/mockups/attention-galleries/shots-r3.mjs [game …]
// Writes screenshots/attention-galleries/round-3/:
//   <game>-sheet.png       TODAY's Easy, Normal and Expert on the left, round 3 beside them (390×844, dark)
//   <game>-375x667.png     one shot at 375×667: today's Normal beside round 3's Normal
//   double-take-win-frames.png, labyrinth-gates-frames.png   the frames Joe asked for
//   bomb-key.png           the How to play key beside the Normal bomb it explains
// Today's frames: today/*.jpg (cut from #704's audit sheet and #706's own shots).
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../../screenshots/attention-galleries/round-3");
const raw = resolve(here, "../../../.shots/attention-r3");
mkdirSync(out, { recursive: true });
mkdirSync(raw, { recursive: true });
const url = (file, q = "") => pathToFileURL(resolve(here, file)).href + (q ? "?" + q : "");
const only = process.argv.slice(2);
const want = (g) => !only.length || only.includes(g);

// [name, page, query, wait ms]
const SHOTS = {
  "double-take": [
    ["easy", "double-take.html", "scene=camp&state=play&level=easy", 0],
    ["normal", "double-take.html", "scene=market&state=play&level=normal", 0],
    ["expert", "double-take.html", "scene=harbour&state=play&level=expert", 0],
    ["win", "double-take.html", "scene=harbour&state=win&at=4300", 0],
    ...["harbour", "market", "camp"].flatMap((sc) => [700, 1500, 2300, 3100, 4300].map((at) => [`win-${sc}-${at}`, "double-take.html", `scene=${sc}&state=win&at=${at}`, 0])),
  ],
  labyrinth: [
    ["easy", "labyrinth.html", "level=easy", 0],
    ["normal", "labyrinth.html", "level=normal", 0],
    ["expert", "labyrinth.html", "level=expert", 0],
    ["gates-open", "labyrinth-gates.html", "demo=play", 0],
    ["gates-wait", "labyrinth-gates.html", "demo=cycle&p=2700", 0],
    ...[["1500", ""], ["2050", ""], ["2700", ""], ["3700", ""], ["100", ""], ["600", "&through=1"]].map(([p, x]) => [`cycle-${p}`, "labyrinth-gates.html", `demo=cycle&p=${p}${x}`, 0]),
  ],
  bomb: [
    ["easy", "bomb-defusal.html", "level=easy&state=play", 0],
    ["normal", "bomb-defusal.html", "level=normal&state=play", 0],
    ["expert", "bomb-defusal.html", "level=expert&state=play", 0],
    ["key", "bomb-defusal.html", "level=normal&state=key", 0],
  ],
  "three-cups": [
    ["easy", "three-cups.html", "level=easy&state=show", 0],
    ["normal", "three-cups.html", "level=normal&state=swap", 0],
    ["expert", "three-cups.html", "level=expert&state=pick", 0],
    ["win", "three-cups.html", "level=normal&state=win", 1600],
    ["loss", "three-cups.html", "level=normal&state=loss", 1400],
  ],
};
const NAMES = { "double-take": "Double Take", labyrinth: "Labyrinth", bomb: "Bomb Defusal", "three-cups": "Three Cups" };
const LABEL = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss", key: "How to play key",
  "gates-open": "Gates, open", "gates-wait": "Gates, waiting at a shut gate" };
const SHEET_EXTRA = { "double-take": ["win"], labyrinth: ["gates-open", "gates-wait"], bomb: ["key"], "three-cups": ["win", "loss"] };

const browser = await chromium.launch();
let warnings = 0;
async function shoot(page, href, file, wait) {
  await page.goto(href);
  await page.waitForFunction(() => window.__agReady === true, null, { timeout: 15000 });
  await page.waitForTimeout(150 + wait);
  const bad = await page.evaluate(() => {
    const o = [];
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length || el.closest("script, style")) continue;
      const t = el.textContent || "";
      if (/…|\.\.\./.test(t)) o.push("ellipsis: " + t.slice(0, 40));
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== "visible") o.push("cut: " + t.slice(0, 40));
    }
    return o;
  });
  if (bad.length) { warnings++; console.warn("WARN", file, bad.join(" | ")); }
  await page.screenshot({ path: file });
}

const sizes = [{ w: 390, h: 844 }, { w: 375, h: 667 }];
const games = Object.keys(SHOTS).filter(want);
const gatePos = {};
for (const { w, h } of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { warnings++; console.error("PAGE ERROR", e.message); });
  for (const g of games) for (const [name, file, q, wait] of SHOTS[g]) {
    if (w === 375 && name !== "normal") continue; // one shot at 375×667
    await shoot(page, url(file, q), `${raw}/${g}-${name}-${w}x${h}.png`, wait);
    if (g === "labyrinth" && name.startsWith("cycle-") && !gatePos.k) gatePos.k = await page.evaluate(() => window.__gates.gateXY(1));
  }
  await ctx.close();
}

// ---------------------------------------------------------------- composing
const comp = await browser.newPage({ deviceScaleFactor: 1 });
const img = (src, w, h, extra = "") => `<img src="${pathToFileURL(src).href}" width="${w}" height="${h}" ${extra}>`;
async function compose(html, vw, file) {
  await comp.setViewportSize({ width: vw, height: 400 });
  writeFileSync(`${raw}/compose.html`, `<!doctype html><html><head><style>
    @font-face { font-family: Archivo; src: url("${url("assets/archivo-var-latin.woff2")}") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: Archivo, sans-serif; display: inline-block; }
    .row { display: flex; gap: 22px; padding: 16px 24px 24px; align-items: flex-start; }
    .col { display: flex; flex-direction: column; gap: 10px; width: min-content; }
    .tag { font-size: 20px; font-weight: 800; letter-spacing: 0.02em; line-height: 1.25; min-height: 50px; }
    .tag small { font-weight: 500; color: #BDBDCC; font-size: 16px; margin-left: 8px; }
    .today .tag { color: #BDBDCC; } .r3 .tag { color: #F2C75C; }
    img { display: block; border-radius: 16px; box-shadow: 0 0 0 2px #2A2A36; }
    .sep { width: 2px; align-self: stretch; background: #2A2A36; }
    h1 { margin: 20px 24px 0; font-size: 28px; } h2 { margin: 18px 24px 0; font-size: 20px; color: #BDBDCC; font-weight: 600; }
    .note { margin: 4px 24px 0; font-size: 16px; color: #BDBDCC; max-width: 1400px; line-height: 1.4; }
    .zoom { width: 200px; height: 200px; border-radius: 16px; overflow: hidden; position: relative; box-shadow: 0 0 0 2px #2A2A36; }
    .zoom img { position: absolute; border-radius: 0; box-shadow: none; }
  </style></head><body>${html}</body></html>`);
  await comp.goto(pathToFileURL(`${raw}/compose.html`).href);
  await comp.evaluate(() => document.fonts.ready);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}
const todayFile = (g, lv, w, h) => resolve(here, `today/${g}-${lv}-${w}x${h}.jpg`);
const r3File = (g, n, w = 390, h = 844) => `${raw}/${g}-${n}-${w}x${h}.png`;
const S = 0.62, cw = Math.round(390 * S), ch = Math.round(844 * S);
const cell = (src, tag, cls) => `<div class="col ${cls}"><div class="tag">${tag}</div>${img(src, cw, ch)}</div>`;

for (const g of games) {
  // the sheet: today on the left, round 3 beside it
  const lv = ["easy", "normal", "expert"];
  const cols = [...lv, ...SHEET_EXTRA[g]];
  await compose(`<h1>${NAMES[g]}: today (left) and round 3, 390×844</h1>
    <div class="row">${lv.map((l) => cell(todayFile(g, l, 390, 844), `Today<small>${LABEL[l]}</small>`, "today")).join("")}
    <div class="sep"></div>${cols.map((c) => cell(r3File(g, c), `Round 3<small>${LABEL[c]}</small>`, "r3")).join("")}</div>`,
    Math.round((lv.length + cols.length) * (cw + 22) + 90), `${out}/${g}-sheet.png`);
  // one shot at 375×667
  await compose(`<div class="row">
      <div class="col today"><div class="tag">Today<small>Normal, 375×667</small></div>${img(todayFile(g, "normal", 375, 667), 375, 667)}</div>
      <div class="sep"></div>
      <div class="col r3"><div class="tag">Round 3<small>Normal, 375×667</small></div>${img(r3File(g, "normal", 375, 667), 375, 667)}</div></div>`,
    375 * 2 + 96, `${out}/${g}-375x667.png`);
}

if (want("double-take")) {
  const steps = [[700, "the last find: rings sweep gold"], [1500, "every difference ringed"], [2300, "the rings fade, the lamps come on"], [3100, "the scene comes alive"], [4300, "fully alive"]];
  const fs = 0.5, fw = 390 * fs, fh = 844 * fs;
  const rows = ["harbour", "market", "camp"].map((sc) => `<h2>${{ harbour: "Harbour: the lighthouse beam sweeps, windows and pier lanterns light", market: "Market: string lights chase, lanterns and stalls glow", camp: "Camp: the fire flares, the lantern and tent glow, fireflies swarm" }[sc]}</h2>
    <div class="row">${steps.map(([at, t]) => `<div class="col r3"><div class="tag">${(at / 1000).toFixed(1)} s<small>${t}</small></div>${img(r3File("double-take", `win-${sc}-${at}`), fw, fh)}</div>`).join("")}</div>`).join("");
  await compose(`<h1>Double Take: the win comes alive (frames, 390×844)</h1>
    <p class="note">When the last difference is found every find rings gold in turn, then the rings fade and the picture lights up in both panels. The page plays it live; <b>?at=</b> freezes it for these frames.</p>${rows}`,
    Math.round(5 * (fw + 22) + 80), `${out}/double-take-win-frames.png`);
}

if (want("labyrinth")) {
  const steps = [["1500", "open: lanterns lit, gravel glowing"], ["2050", "shutting: the grille slides out"], ["2700", "shut and barred: the trail waits"], ["3700", "still shut, about to change"], ["100", "opening: the grille slides home"], ["600", "open again: the trail walks through"]];
  const fs = 0.5, fw = 390 * fs, fh = 844 * fs;
  const z = 2.4, zx = gatePos.k.x, zy = gatePos.k.y;
  const zoom = (p) => `<div class="zoom">${img(r3File("labyrinth", `cycle-${p}`), 390 * z, 844 * z, `style="left:${100 - zx * z}px;top:${100 - zy * z}px"`)}</div>`;
  await compose(`<h1>Labyrinth gates: one gate shutting and opening (frames, 390×844)</h1>
    <p class="note">Every gate is drawn on the maze: two stone gateposts with lanterns. Open, the lanterns burn gold and light the gravel; shut, an iron grille bars the gap and the lanterns sink to embers. The arc round the right post runs down to the next change. Gates are open 2.2 s, then shut 1.8 s, on the same clock for everyone.</p>
    <div class="row">${steps.map(([p, t]) => `<div class="col r3"><div class="tag">${(+p / 1000).toFixed(2)} s<small>${t}</small></div>${img(r3File("labyrinth", `cycle-${p}`), fw, fh)}</div>`).join("")}</div>
    <h2>The same frames, close up on the gate</h2>
    <div class="row">${steps.map(([p]) => `<div class="col">${zoom(p)}</div>`).join("")}</div>`,
    Math.round(6 * (fw + 22) + 80), `${out}/labyrinth-gates-frames.png`);
}

if (want("bomb")) {
  await compose(`<div class="row">
      <div class="col r3"><div class="tag">Round 3<small>Normal</small></div>${img(r3File("bomb", "normal"), 390, 844)}</div>
      <div class="col r3"><div class="tag">Round 3<small>How to play key (the "?" button)</small></div>${img(r3File("bomb", "key"), 390, 844)}</div></div>`,
    390 * 2 + 90, `${out}/bomb-key.png`);
}

await browser.close();
console.log("done", games.join(", "), warnings ? `${warnings} warnings` : "no warnings");
