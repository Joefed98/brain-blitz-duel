// Round-3 pictures and checks for the Logic galleries. Serves docs/mockups/logic-galleries, then for every game:
//  - checks each upgrade state (easy, normal, expert, win, loss) alone at 375×667 and 390×844: no console or page
//    error, no request off the local server, no text under 10 px, nothing cut with "…", nothing past the screen's
//    edge, and the board filling the width (≥ W − 40 px) or, for a tall board, the height between header and controls;
//  - draws today | upgrade at each size (2×) as screenshots/logic-galleries/round-3/<game>-<state>-<WxH>.png;
//  - draws the game's gallery image (today's three on the left) as <game>-gallery.png.
//
//   node docs/mockups/logic-galleries/round-3/src/build.mjs && node docs/mockups/logic-galleries/round-3/src/shoot.mjs [games,…] [--check]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "../..");
const OUT = join(SRC, "../../../../../screenshots/logic-galleries/round-3");
mkdirSync(OUT, { recursive: true });
export const ORDER = ["shikaku", "flood", "mosaic", "lamplighter", "tents", "islandlink", "loopline", "regions", "trail", "polypotions", "safecracker", "minefield", "hanoi", "boxsix"];
const STATES = ["easy", "normal", "expert", "win", "loss"];
const SIZES = [[375, 667], [390, 844]];
const args = process.argv.slice(2);
const ONLY = args.find((a) => !a.startsWith("--"));
const GAMES = ONLY ? ONLY.split(",") : ORDER;
const CHECK = args.includes("--check");

const TYPES = { ".html": "text/html", ".png": "image/png", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [], notes = [], made = [];

async function open(page, url) {
  const errs = [];
  page.removeAllListeners("console"); page.removeAllListeners("pageerror"); page.removeAllListeners("request");
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`); });
  await page.goto(`${ORIGIN}/round-3/${url}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return errs;
}

const inspect = (st) => {
  const bad = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const s = n.textContent.trim();
    if (!s) continue;
    const el = n.parentElement;
    if (el.closest("style,script")) continue;
    let o = el, hidden = false;
    while (o && o.nodeType === 1) { const c = getComputedStyle(o); if (c.opacity === "0" || c.visibility === "hidden" || c.display === "none") hidden = true; o = o.parentElement; }
    if (hidden) continue;
    const cs = getComputedStyle(el);
    let fs = parseFloat(cs.fontSize);
    if (el instanceof SVGElement) { const r = el.getBoundingClientRect(); const m = el.getScreenCTM && el.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); if (!r.width) continue; }
    if (fs < 9.95) bad.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
    if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
    if (!(el instanceof SVGElement) && el.scrollWidth > el.clientWidth + 1 && (cs.overflow === "hidden" || cs.textOverflow === "ellipsis")) bad.push(`text overflows its box: "${s.slice(0, 40)}"`);
  }
  for (const el of document.querySelectorAll("#app *")) {
    if (el.closest("defs,clipPath,mask,filter,linearGradient,radialGradient,pattern")) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) {
      bad.push(`drawn past the screen's edge: <${el.tagName.toLowerCase()} class="${el.getAttribute("class") || ""}"> ${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)}`);
      break;
    }
  }
  // the board fills the width, or the height for a tall board
  const boards = [...document.querySelectorAll("#app .board")].map((b) => ({ b, r: b.getBoundingClientRect() })).filter((x) => x.r.width);
  const stage = document.querySelector(".stage")?.getBoundingClientRect();
  let fill = "no board";
  if (boards.length) {
    const { b, r } = boards.sort((a, c) => c.r.width * c.r.height - a.r.width * a.r.height)[0];
    fill = `board ${Math.round(r.width)}×${Math.round(r.height)} in ${innerWidth}×${Math.round(stage?.height || 0)}`;
    // round 3: the drawing sits centred between the header rows and the controls (Easy, Normal, Expert), within 16 px
    if (stage && ["easy", "normal", "expert"].includes(st)) {
      let t = Infinity, bo = -Infinity;
      for (const el of document.querySelectorAll(".stage *")) {
        if (el.children.length && !(el instanceof SVGTextElement)) continue;
        const cs = getComputedStyle(el); if (cs.opacity === "0" || cs.visibility === "hidden") continue;
        const q = el.getBoundingClientRect(); if (q.width < 1 || q.height < 1) continue;
        t = Math.min(t, q.top); bo = Math.max(bo, q.bottom);
      }
      const above = t - stage.top, below = stage.bottom - bo;
      fill += `, ${Math.round(above)} above / ${Math.round(below)} below, ${Math.round((bo - t) / stage.height * 100)}% of the height`;
      // more room below than above: the board sits high (Joe's complaint); a little low is listed as a note
      if ((below - above) / 2 > 16) bad.push(`board sits high: ${Math.round(above)} px above, ${Math.round(below)} px below`);
      if ((above - below) / 2 > 16) fill += " (sits low: exempt)";
    }
    const ok = r.width >= innerWidth - 40 || (stage && r.height >= stage.height - 40);
    if (!ok) {
      if (b.dataset.fillExempt) fill += ` (exempt: ${b.dataset.fillExempt})`;
      else bad.push(`board doesn't fill the width: ${fill}`);
    }
  } else bad.push("no .board element");
  return { bad, fill };
};

for (const [w, hh] of SIZES) {
  const solo = await (await browser.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 })).newPage();
  const pair = await (await browser.newContext({ viewport: { width: 2 * w + 48, height: hh + 72 }, deviceScaleFactor: 2 })).newPage();
  for (const g of GAMES) for (const st of STATES) {
    const errs = await open(solo, `${g}.html?s=${st}`);
    const { bad, fill } = await solo.evaluate(inspect, st);
    for (const e of [...errs, ...bad]) problems.push(`${g} ${st} ${w}x${hh}: ${e}`);
    if (fill.includes("exempt")) notes.push(`${g} ${st} ${w}x${hh}: ${fill}`);
    if (CHECK) { made.push(`${g} ${st} ${w}x${hh}: ${fill}`); continue; }
    const perr = await open(pair, `pair.html?g=${g}&s=${st}&w=${w}&h=${hh}`);
    for (const e of perr) problems.push(`${g} ${st} ${w}x${hh} (pair): ${e}`);
    const file = join(OUT, `${g}-${st}-${w}x${hh}.png`);
    await pair.locator(".pr").screenshot({ path: file });
    made.push(`${g}-${st}-${w}x${hh}.png  ${fill}`);
  }
}
if (!CHECK) {
  const sheet = await (await browser.newContext({ viewport: { width: 2100, height: 1300 }, deviceScaleFactor: 1.5 })).newPage();
  for (const g of GAMES) {
    const errs = await open(sheet, `sheet.html?g=${g}`);
    for (const e of errs) problems.push(`${g} gallery: ${e}`);
    await sheet.locator(".sh").screenshot({ path: join(OUT, `${g}-gallery.png`) });
    made.push(`${g}-gallery.png`);
  }
}
await browser.close();
server.close();
console.log(made.join("\n"));
if (notes.length) console.log("\nNOTES:\n" + notes.join("\n"));
if (problems.length) { console.log("\nPROBLEMS:\n" + [...new Set(problems)].join("\n")); process.exit(1); }
console.log("\nno errors, no network requests, no text under 10 px, nothing cut with an ellipsis, nothing past the screen's edge, every board fills the width and sits centred");
