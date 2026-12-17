// Round 2 pictures: every game's round 2 page beside TODAY's game (today on the left), at 375×667 and 390×844.
// Run from the repo root:  node docs/mockups/attention-galleries/shots-r2.mjs [game …]
// Writes screenshots/attention-galleries/round-2/<game>-<state>-<size>.png (today | round 2) and
// <game>-gallery.png (today's Easy, Normal and Expert on the left, round 2's states beside them, 390×844).
// Today's frames: today/*.jpg (cut from #704's audit sheet and #706's own shots) and today/common-ground-692.html
// (#692 has no screenshots: its stage redrawn from its own deal, layout and glyph code, bundled as today/cg692.js).
import { createRequire } from "node:module";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../../screenshots/attention-galleries/round-2");
const raw = resolve(here, "../../../.shots/attention-r2");
mkdirSync(out, { recursive: true });
mkdirSync(raw, { recursive: true });
const SIZES = [{ w: 375, h: 667 }, { w: 390, h: 844 }];
const url = (file, q) => pathToFileURL(resolve(here, file)).href + (q ? "?" + q : "");

// [game, page, query, state, wait ms, today's level]
const SHOTS = [
  ["double-take", "double-take.html", "scene=camp&state=play&level=easy", "easy", 0, "easy"],
  ["double-take", "double-take.html", "scene=market&state=play&level=normal", "normal", 0, "normal"],
  ["double-take", "double-take.html", "scene=harbour&state=play&level=expert", "expert", 0, "expert"],
  ["double-take", "double-take.html", "scene=harbour&state=win", "win", 2600, "normal"],
  ["double-take", "double-take.html", "scene=harbour&state=loss", "loss", 1200, "normal"],
  ["labyrinth", "labyrinth.html", "level=easy", "easy", 0, "easy"],
  ["labyrinth", "labyrinth.html", "level=normal", "normal", 0, "normal"],
  ["labyrinth", "labyrinth.html", "level=expert", "expert", 0, "expert"],
  ["labyrinth", "labyrinth.html", "level=normal&state=win", "win", 2200, "normal"],
  ["labyrinth", "labyrinth.html", "level=normal&state=loss", "loss", 900, "normal"],
  ["labyrinth", "labyrinth-gates.html", "demo=play", "gates-play", 0, "normal"],
  ["labyrinth", "labyrinth-gates.html", "demo=wait", "gates-wait", 0, "normal"],
  ["labyrinth", "labyrinth-gates.html", "demo=win", "gates-win", 2400, "normal"],
  ["labyrinth", "labyrinth-gates.html", "demo=loss", "gates-loss", 900, "normal"],
  ["bomb", "bomb-defusal.html", "level=easy&state=play", "easy", 0, "easy"],
  ["bomb", "bomb-defusal.html", "level=normal&state=play", "normal", 0, "normal"],
  ["bomb", "bomb-defusal.html", "level=expert&state=play", "expert", 0, "expert"],
  ["bomb", "bomb-defusal.html", "level=normal&state=win", "win", 900, "normal"],
  ["bomb", "bomb-defusal.html", "level=normal&state=loss", "loss", 4200, "normal"],
  ["matchmaker", "matchmaker.html", "level=easy&state=play", "easy", 0, "easy"],
  ["matchmaker", "matchmaker.html", "level=normal&state=play", "normal", 0, "normal"],
  ["matchmaker", "matchmaker.html", "level=expert&state=play", "expert", 0, "expert"],
  ["matchmaker", "matchmaker.html", "level=normal&state=win", "win", 900, "normal"],
  ["matchmaker", "matchmaker.html", "level=normal&state=loss", "loss", 1200, "normal"],
  ["matchmaker", "matchmaker-backs.html", "", "backs", 300, "normal"],
  ["three-cups", "three-cups.html", "level=easy&state=show", "easy", 0, "easy"],
  ["three-cups", "three-cups.html", "level=normal&state=swap", "normal", 0, "normal"],
  ["three-cups", "three-cups.html", "level=expert&state=pick", "expert", 0, "expert"],
  ["three-cups", "three-cups.html", "level=normal&state=win", "win", 1600, "normal"],
  ["three-cups", "three-cups.html", "level=normal&state=loss", "loss", 1400, "normal"],
  ["common-ground", "common-ground.html", "level=easy&state=play", "easy", 0, "easy"],
  ["common-ground", "common-ground.html", "level=normal&state=play", "normal", 0, "normal"],
  ["common-ground", "common-ground.html", "level=expert&state=play", "expert", 0, "expert"],
  ["common-ground", "common-ground.html", "level=normal&state=win", "win", 1500, "normal"],
  ["common-ground", "common-ground.html", "level=normal&state=loss", "loss", 1200, "normal"],
];
const NAMES = { "double-take": "Double Take", labyrinth: "Labyrinth", bomb: "Bomb Defusal", matchmaker: "Matchmaker", "three-cups": "Three Cups", "common-ground": "Common Ground" };
const LABEL = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss", backs: "Card backs",
  "gates-play": "Gates (B), play", "gates-wait": "Gates (B), waiting", "gates-win": "Gates (B), win", "gates-loss": "Gates (B), loss" };

const only = process.argv.slice(2);
const list = SHOTS.filter((s) => !only.length || only.includes(s[0]));
const browser = await chromium.launch();

async function shoot(page, href, file, wait) {
  await page.goto(href);
  await page.waitForFunction(() => window.__agReady === true, null, { timeout: 15000 });
  if (wait) await page.waitForTimeout(wait);
  const bad = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length || el.closest("script, style")) continue;
      const t = el.textContent || "";
      if (/…|\.\.\./.test(t)) out.push("ellipsis: " + t.slice(0, 40));
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== "visible") out.push("cut: " + t.slice(0, 40));
    }
    return out;
  });
  if (bad.length) console.warn("WARN", file, bad.join(" | "));
  await page.screenshot({ path: file });
}

// today's Common Ground frames (redrawn from #692)
for (const { w, h } of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("PAGE ERROR today", e.message));
  if (!only.length || only.includes("common-ground"))
    for (const lv of ["easy", "normal", "expert"]) await shoot(page, url("today/common-ground-692.html", `level=${lv}`), `${raw}/today-common-ground-${lv}-${w}x${h}.png`, 0);
  await ctx.close();
}

// round 2 frames
for (const { w, h } of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  for (const [game, file, q, state, wait] of list) await shoot(page, url(file, q), `${raw}/${game}-${state}-${w}x${h}.png`, wait);
  await ctx.close();
}

// compose: today | round 2
function todayFile(game, level, w, h) {
  if (game === "common-ground") return `${raw}/today-common-ground-${level}-${w}x${h}.png`;
  return resolve(here, `today/${game}-${level}-${w}x${h}.jpg`);
}
const comp = await browser.newPage({ deviceScaleFactor: 1 });
async function compose(html, vw, vh, file) {
  await comp.setViewportSize({ width: vw, height: vh });
  writeFileSync(`${raw}/compose.html`, `<!doctype html><html><head><style>
    @font-face { font-family: Archivo; src: url("${url("assets/archivo-var-latin.woff2")}") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: Archivo, sans-serif; }
    .row { display: flex; gap: 24px; padding: 20px 24px 24px; align-items: flex-start; }
    .col { display: flex; flex-direction: column; gap: 10px; }
    .tag { font-size: 22px; font-weight: 800; letter-spacing: 0.02em; }
    .tag small { font-weight: 500; color: #BDBDCC; font-size: 18px; margin-left: 8px; }
    .today .tag { color: #BDBDCC; } .r2 .tag { color: #F2C75C; }
    img { display: block; border-radius: 18px; box-shadow: 0 0 0 2px #2A2A36; }
    .sep { width: 2px; align-self: stretch; background: #2A2A36; }
    h1 { margin: 20px 24px 0; font-size: 30px; }
  </style></head><body>${html}</body></html>`);
  await comp.goto(pathToFileURL(`${raw}/compose.html`).href);
  await comp.evaluate(() => document.fonts.ready);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}
const games = [...new Set(list.map((s) => s[0]))];
for (const game of games) {
  for (const { w, h } of SIZES) {
    for (const [g, , , state, , lv] of list.filter((s) => s[0] === game)) {
      const t = todayFile(g, lv, w, h);
      if (!existsSync(t)) { console.warn("no today frame", t); continue; }
      const todayNote = ["easy", "normal", "expert"].includes(state) ? LABEL[lv] : `${LABEL[lv]} (no in-world finish today)`;
      await compose(`<div class="row">
          <div class="col today"><div class="tag">Today<small>${todayNote}</small></div><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div>
          <div class="sep"></div>
          <div class="col r2"><div class="tag">Round 2<small>${LABEL[state]}</small></div><img src="${pathToFileURL(`${raw}/${g}-${state}-${w}x${h}.png`).href}" width="${w}" height="${h}"></div>
        </div>`, w * 2 + 98, h + 80, `${out}/${g}-${state}-${w}x${h}.png`);
    }
  }
  // the gallery: today's three levels on the left, round 2's states beside them (390×844)
  const W = 390, H = 844, s = 0.62;
  const states = list.filter((x) => x[0] === game).map((x) => x[3]);
  const cell = (src, tag, cls) => `<div class="col ${cls}"><div class="tag">${tag}</div><img src="${pathToFileURL(src).href}" width="${Math.round(W * s)}" height="${Math.round(H * s)}"></div>`;
  const todays = ["easy", "normal", "expert"].map((lv) => cell(todayFile(game, lv, W, H), `Today<small>${LABEL[lv]}</small>`, "today")).join("");
  const r2 = states.map((st) => cell(`${raw}/${game}-${st}-${W}x${H}.png`, `Round 2<small>${LABEL[st]}</small>`, "r2")).join("");
  const nR2 = states.length;
  await compose(`<h1>${NAMES[game]}: today (left) and round 2</h1>
    <div class="row" style="flex-wrap: nowrap">${todays}<div class="sep"></div>${r2}</div>`,
    Math.round((3 + nR2) * (W * s + 24) + 80), Math.round(H * s + 150), `${out}/${game}-gallery.png`);
}
await browser.close();
console.log("done", list.length, "states");
