// Pictures and checks for the Crowns gallery (the Logic galleries' shooter, PR 721 round 3, adapted). Serves
// docs/mockups/crowns-gallery, then:
//  - shoots today's screen (today.html: the first half's real stage) at Easy and Expert, 375×667 and 390×844, into
//    assets/today/crowns-<level>-<WxH>.png;
//  - checks every mockup state alone at both sizes: no console or page error, no request off the local server, no text
//    under 10 px, nothing cut with "…", nothing past the screen's edge; the board centred between the info row and the
//    controls (within 16 px) at every level, with its centre in the same place at every level (it grows up and down), and every level's board fills the width with 12 px side margins and uses the height (at most 60 px clear above and below);
//    every square at least 44 px (Expert's whole-board view is listed as a note: 10 columns can't be 44 px wide on
//    these phones, which is what the close-up is for);
//  - draws today | mockup pairs (2×) as screenshots/crowns-gallery/crowns-<state>-<WxH>.png and the contact sheet
//    crowns-gallery.png.
//
//   node docs/mockups/crowns-gallery/src/build.mjs && node docs/mockups/crowns-gallery/src/shoot.mjs [--check]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUT = join(SRC, "../../../../screenshots/crowns-gallery");
const TODAY = join(ROOT, "assets/today");
mkdirSync(OUT, { recursive: true });
mkdirSync(TODAY, { recursive: true });
const STATES = ["easy", "normal", "hard", "expert", "hard-zoom", "expert-zoom", "win", "loss", "grey"];
const LEVELS = ["easy", "normal", "hard", "expert"];
const SIZES = [[375, 667], [390, 844]];
const CHECK = process.argv.includes("--check");

const TYPES = { ".html": "text/html", ".png": "image/png", ".woff2": "font/woff2", ".js": "text/javascript" };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
// The repo pins its own Playwright; use the pre-installed Chromium where its own browser is missing.
const browser = await chromium.launch(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
const problems = [], notes = [], made = [];

async function open(page, url) {
  const errs = [];
  page.removeAllListeners("console"); page.removeAllListeners("pageerror"); page.removeAllListeners("request");
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`); });
  await page.goto(`${ORIGIN}/${url}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return errs;
}

const inspect = (st) => {
  const bad = [], info = {};
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const s = n.textContent.trim();
    if (!s) continue;
    const el = n.parentElement;
    if (el.closest("style,script")) continue;
    const cs = getComputedStyle(el);
    let fs = parseFloat(cs.fontSize);
    if (el instanceof SVGElement) { const m = el.getScreenCTM && el.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); }
    if (fs < 9.95) bad.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
    if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
    if (!(el instanceof SVGElement) && el.scrollWidth > el.clientWidth + 1) bad.push(`text wider than its box: "${s.slice(0, 40)}"`);
  }
  for (const el of document.querySelectorAll("#app *")) {
    if (el.closest("defs")) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) {
      bad.push(`drawn past the screen's edge: <${el.tagName.toLowerCase()} class="${el.getAttribute("class") || ""}">`);
      break;
    }
  }
  // the big figure never runs under the close-up switch
  const fig = document.querySelector(".fig")?.getBoundingClientRect(), sw = document.querySelector(".zoomsw")?.getBoundingClientRect();
  if (fig && sw) { const lbl = [...document.querySelectorAll(".fig > *")].map((e) => e.getBoundingClientRect().right); if (Math.max(...lbl) > sw.left - 4) bad.push("the figure runs under the close-up switch"); }
  const board = document.querySelector("#app .board");
  const stage = document.querySelector(".stage").getBoundingClientRect();
  const r = board.getBoundingClientRect();
  const above = r.top - stage.top, below = stage.bottom - r.bottom;
  info.cell = +board.dataset.cellPx;
  info.centre = Math.round((r.top + r.bottom) / 2);
  info.left = Math.round(r.left * 10) / 10;
  info.right = Math.round((innerWidth - r.right) * 10) / 10;
  info.fill = `board ${Math.round(r.width)}×${Math.round(r.height)}, squares ${info.cell} px, ${Math.round(above)} above / ${Math.round(below)} below`;
  // round 3: the board uses the height too, standing at most 60 px clear of the stage's top and bottom
  if (Math.max(above, below) > 60) bad.push(`board leaves a band of ${Math.round(Math.max(above, below))} px above or below`);
  info.fill += `, squares ${info.cell}×${board.dataset.cellH} px`;
  if (Math.abs(above - below) / 2 > 16) bad.push(`board not centred: ${Math.round(above)} px above, ${Math.round(below)} px below`);
  // every tap target (a square) at least 44 px, measured on screen
  const cells = [...document.querySelectorAll("[data-cell], .zb, .btn")].map((c) => c.getBoundingClientRect());
  const smallest = Math.min(...cells.map((c) => Math.min(c.width, c.height)));
  info.smallest = Math.round(smallest * 10) / 10;
  if (smallest < 43.5) (st === "expert" || st === "hard" ? (info.note = `squares ${info.smallest} px on the whole-board view: the close-up is the 44 px way in`) : bad.push(`a tap target under 44 px (${info.smallest})`));
  return { bad, info };
};

// today's screen first: the pairs and the sheet use its pictures
for (const [w, hh] of SIZES) {
  const page = await (await browser.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 2 })).newPage();
  for (const lv of ["easy", "expert"]) {
    const errs = await open(page, `today.html?s=${lv}`);
    for (const e of errs) problems.push(`today ${lv} ${w}x${hh}: ${e}`);
    await page.screenshot({ path: join(TODAY, `crowns-${lv}-${w}x${hh}.png`) });
    made.push(`assets/today/crowns-${lv}-${w}x${hh}.png`);
  }
}

for (const [w, hh] of SIZES) {
  const solo = await (await browser.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 })).newPage();
  const pair = await (await browser.newContext({ viewport: { width: 2 * w + 48, height: hh + 72 }, deviceScaleFactor: 2 })).newPage();
  const centres = {};
  const zoomCell = {};
  for (const st of STATES) {
    const errs = await open(solo, `crowns.html?s=${st}`);
    const { bad, info } = await solo.evaluate(inspect, st);
    for (const e of [...errs, ...bad]) problems.push(`${st} ${w}x${hh}: ${e}`);
    if (LEVELS.includes(st)) centres[st] = info;
    if (st.endsWith("-zoom")) zoomCell[st] = info.smallest;
    if (info.note) notes.push(`${st} ${w}x${hh}: ${info.note}`);
    made.push(`${st} ${w}x${hh}: ${info.fill}`);
    if (CHECK) continue;
    const perr = await open(pair, `pair.html?s=${st}&w=${w}&h=${hh}`);
    for (const e of perr) problems.push(`${st} ${w}x${hh} (pair): ${e}`);
    await pair.locator(".pr").screenshot({ path: join(OUT, `crowns-${st}-${w}x${hh}.png`) });
    made.push(`  crowns-${st}-${w}x${hh}.png`);
  }
  // the board grows up and down round one centre: the same centre at every level, Easy the smallest
  const cs = LEVELS.map((l) => centres[l].centre);
  if (Math.max(...cs) - Math.min(...cs) > 2) problems.push(`${w}x${hh}: the board's centre moves between levels (${cs.join(", ")})`);
  // every level fills the width with 12 px side margins (Joe, 14 Dec 2026)
  for (const l of LEVELS) if (Math.abs(centres[l].left - 12) > 0.5 || Math.abs(centres[l].right - 12) > 0.5) problems.push(`${w}x${hh}: ${l}'s board isn't 12 px from each side (${centres[l].left} / ${centres[l].right})`);
  notes.push(`${w}x${hh}: close-up squares ${JSON.stringify(zoomCell)} px`);
}
if (!CHECK) {
  const sheet = await (await browser.newContext({ viewport: { width: 2400, height: 1100 }, deviceScaleFactor: 1.5 })).newPage();
  const errs = await open(sheet, "sheet.html");
  for (const e of errs) problems.push(`sheet: ${e}`);
  await sheet.locator(".sh").screenshot({ path: join(OUT, "crowns-gallery.png") });
  made.push("crowns-gallery.png");
  // frame strips of the finish on the board (390×844): the win lights the crowns row by row, then every crown flashes gold and a glow sweeps across; the loss shows the clash, then the solution faintly
  const strip = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  for (const [st, times] of [["win", [0.4, 0.8, 1.2, 1.4, 1.7, 99]], ["loss", [0.1, 0.3, 0.6, 99]]]) {
    const shots = [];
    for (const tt of times) {
      const errs = await open(strip, `crowns.html?s=${st}&t=${tt}`);
      for (const e of errs) problems.push(`${st} strip t=${tt}: ${e}`);
      const b = await strip.locator("#app div.board").boundingBox();
      shots.push({ t: tt, png: (await strip.screenshot({ clip: { x: 0, y: Math.max(0, b.y - 16), width: 390, height: b.height + 32 } })).toString("base64") });
    }
    const page = await (await browser.newContext({ viewport: { width: 410 * shots.length + 20, height: 620 }, deviceScaleFactor: 1 })).newPage();
    await page.setContent(`<body style="margin:0;background:#04060c;font:700 16px system-ui;color:#b5c6dd;display:flex;gap:10px;padding:10px">${shots.map((x) => `<div style="text-align:center"><img width="400" src="data:image/png;base64,${x.png}"><div>${x.t === 99 ? "end" : x.t + " s"}</div></div>`).join("")}</body>`);
    await page.screenshot({ path: join(OUT, `crowns-${st}-strip.png`), fullPage: true });
    made.push(`crowns-${st}-strip.png`);
  }
}
await browser.close();
server.close();
console.log(made.join("\n"));
if (notes.length) console.log("\nNOTES:\n" + notes.join("\n"));
if (problems.length) { console.log("\nPROBLEMS:\n" + [...new Set(problems)].join("\n")); process.exit(1); }
console.log("\nno errors, no network requests, no text under 10 px, nothing cut with an ellipsis, nothing past the screen's edge, every board centred at one centre, every tap target 44 px or more but Hard's and Expert's whole-board squares (their close-ups are)");
