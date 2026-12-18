// Round 4's picture sheets (Integer Pyramid). Serves docs/mockups/number-galleries locally, opens each round-4 page in headless Chromium
// (dark, 2×), and joins frames into sheets in screenshots/number-galleries/round-4/: today (cut from the audit sheet on
// PR 704, same level and size) on the left of each pair, round 3 beside it. Fails on a console or page error, a network
// request, text under 10 px or text cut with "…", as shoot.mjs does.
//
//   NODE_PATH=$(npm root -g) node docs/mockups/number-galleries/src/round4/sheets.mjs
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "../..");
const OUT = join(ROOT, "../../../screenshots/number-galleries/round-4");
mkdirSync(OUT, { recursive: true });

// each sheet: a list of panels at one size; a panel is a round-4 page state, with today's frame before it or not
const LVL = (g, l) => ({ label: l[0].toUpperCase() + l.slice(1), today: `${g}-${l}`, url: `round-4/${g}.html?s=${l}` });
const LEVELS = ["easy", "normal", "hard", "expert"];
const SHEETS = [
  { name: "pyramid-r4-levels-390x844", size: [390, 844], title: "Integer Pyramid, round 4 at 390×844: the bottom row fills the width (10 px each side), the tray stones match",
    panels: LEVELS.map((l) => LVL("pyramid", l)) },
  { name: "pyramid-r4-levels-375x667", size: [375, 667], title: "Integer Pyramid, round 4 at 375×667",
    panels: LEVELS.map((l) => LVL("pyramid", l)) },
];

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
const problems = [];

async function frame(url, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`); });
  await page.goto(`${ORIGIN}/${url}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const bad = await page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      const s = n.textContent.trim();
      if (!s) continue;
      const el = n.parentElement;
      if (el.closest("style,script")) continue;
      let fs = parseFloat(getComputedStyle(el).fontSize);
      if (el instanceof SVGElement) { const m = el.getScreenCTM && el.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); if (!el.getBoundingClientRect().width) continue; }
      if (fs < 9.95) out.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
      if (s.includes("…") || s.includes("...")) out.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
      if (!(el instanceof SVGElement)) { const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 0.5 || r.left < -0.5)) out.push(`text off the screen's side: "${s.slice(0, 40)}"`); }
    }
    return out;
  });
  for (const e of [...errs, ...bad]) problems.push(`${url} ${w}x${h}: ${e}`);
  const buf = await page.screenshot();
  await ctx.close();
  return buf;
}

const img = (b) => `data:image/png;base64,${b.toString("base64")}`;
for (const S of SHEETS) {
  const [w, h] = S.size;
  const cells = [];
  for (const p of S.panels) {
    const r3 = await frame(p.url, w, h);
    const pair = [];
    if (p.today) pair.push({ cap: "Today", src: img(readFileSync(join(ROOT, "assets/today-levels", `${p.today}-${w}x${h}.png`))) });
    pair.push({ cap: "Round 4", src: img(r3), r3: true });
    cells.push({ label: p.label, pair });
  }
  const gap = 12, lab = 22, top = 36;
  const width = cells.reduce((a, c) => a + c.pair.length * (w + gap), 0) + (cells.length - 1) * 16 + gap;
  const pg = await browser.newPage({ viewport: { width, height: h + 2 * lab + top + 2 * gap }, deviceScaleFactor: 2 });
  await pg.setContent(`<style>body{margin:0;background:#07070a;color:#b5c6dd;font:700 15px system-ui;padding:${gap}px}
h1{font-size:17px;margin:0 0 ${top - 24}px;color:#eef2ff;white-space:nowrap}.row{display:flex;gap:16px}.cell{display:flex;flex-direction:column}
.lab{height:${lab}px;color:#eef2ff;white-space:nowrap}.pair{display:flex;gap:${gap}px}figure{margin:0;width:${w}px}
figcaption{height:${lab}px;white-space:nowrap}.r3{color:#7ff0b0}.box{width:${w}px;height:${h}px;background:#000;display:flex;justify-content:center;border-radius:6px;overflow:hidden}
.box img{height:100%;width:auto;max-width:100%}</style><h1>${S.title}</h1><div class="row">${cells.map((c) => `<div class="cell"><div class="lab">${c.label}</div><div class="pair">${c.pair
    .map((f) => `<figure><figcaption class="${f.r3 ? "r3" : ""}">${f.cap}</figcaption><div class="box"><img src="${f.src}"></div></figure>`).join("")}</div></div>`).join("")}</div>`);
  await pg.waitForTimeout(80);
  writeFileSync(join(OUT, `${S.name}.png`), await pg.screenshot({ fullPage: true }));
  await pg.close();
  console.log(`round-4/${S.name}.png`);
}
await browser.close();
server.close();
if (problems.length) { console.log("PROBLEMS:\n" + problems.join("\n")); process.exit(1); }
console.log("no console errors, no network requests, no text under 10 px, nothing cut with an ellipsis");
