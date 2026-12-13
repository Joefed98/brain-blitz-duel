// Draws the round-2 pictures: for every game, today beside the upgrade at Easy, Normal, Expert, Win and Loss, at
// 375×667 and 390×844 (device scale 2), plus one gallery image per game (today on the left). Fails on a page error,
// a console warning (the kit warns when a board is narrower than today's), a request leaving the page's own server,
// text under 10 px, text cut with "…", or a board, control or word drawn past the screen's edge.
//   cd docs/mockups/pattern-galleries && python3 -m http.server 8123 --bind 127.0.0.1 &
//   node docs/mockups/pattern-galleries/round-2/shots.mjs [--games=a,b] [--out=screenshots/pattern-galleries/round-2]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const URL0 = arg("url", "http://127.0.0.1:8123");
const OUT = arg("out", "screenshots/pattern-galleries/round-2");
const ALL = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
const GAMES = arg("games", ALL.join(",")).split(",");
const STATES = ["easy", "normal", "expert", "win", "loss"];
const SIZES = [[375, 667], [390, 844]];
const AT = { win: 0.62, loss: 0.6 };
const NOPICS = process.argv.includes("--check");

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const made = [];

const inspect = () => {
  const out = [];
  const ph = document.querySelector(".phone").getBoundingClientRect();
  for (const e of document.querySelectorAll(".phone *")) {
    if (e.closest(".screen-background")) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      let fs = parseFloat(cs.fontSize);
      if (e instanceof SVGElement) { const m = e.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); }
      if (fs < 9.95) out.push(`text "${e.textContent.trim().slice(0, 24)}" at ${fs.toFixed(1)} px`);
      if (e.textContent.includes("…")) out.push(`text cut with …: "${e.textContent.trim().slice(0, 30)}"`);
      if (!(e instanceof SVGElement) && cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(`ellipsis on "${e.textContent.trim().slice(0, 24)}"`);
    }
  }
  for (const e of document.querySelectorAll(".phone .board, .phone .dock *, .phone .juice, .phone .hdr *, .phone .fig *")) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.left < ph.left - 1 || r.right > ph.right + 1 || r.top < ph.top - 1 || r.bottom > ph.bottom + 1)
      out.push(`${e.className?.baseVal ?? e.className} past the screen's edge (${Math.round(r.left - ph.left)},${Math.round(r.top - ph.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
  }
  const d = document.querySelector(".phone").dataset;
  return { out, cell: d.cell, boardw: d.boardw, todayw: d.todayw };
};

for (const [w, h] of SIZES) {
  const solo = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const pair = await browser.newPage({ viewport: { width: 2 * w + 48, height: h + 64 }, deviceScaleFactor: 2 });
  for (const p of [solo, pair]) {
    p.on("pageerror", (e) => problems.push(`${w}×${h} page error: ${e.message}`));
    p.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") problems.push(`${w}×${h} console: ${m.text()}`); });
    p.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  }
  for (const g of GAMES) for (const s of STATES) {
    const fr = AT[s] ?? 0.3;
    await solo.goto(`${URL0}/round-2/index.html?solo=1&game=${g}&state=${s}&freeze=${fr}`);
    await solo.evaluate(() => document.fonts.ready);
    await solo.waitForTimeout(300);
    const r = await solo.evaluate(inspect);
    for (const o of r.out) problems.push(`${g} ${s} ${w}×${h}: ${o}`);
    if (NOPICS) { made.push(`${g} ${s} ${w}×${h}: board ${r.boardw} (today ${r.todayw}), squares ${r.cell}`); continue; }
    await pair.goto(`${URL0}/round-2/index.html?pair=1&game=${g}&state=${s}&w=${w}&h=${h}&freeze=${fr}`);
    await pair.evaluate(() => document.fonts.ready);
    await pair.waitForTimeout(350);
    const file = `${OUT}/${g}-${s}-${w}x${h}.png`;
    await pair.locator("body").screenshot({ path: file });
    made.push(`${file}  board ${r.boardw} px (today ${r.todayw}), squares ${r.cell} px`);
  }
  await solo.close(); await pair.close();
}
if (!NOPICS) {
  const sheet = await browser.newPage({ viewport: { width: 2000, height: 1200 }, deviceScaleFactor: 1.5 });
  sheet.on("pageerror", (e) => problems.push(`sheet page error: ${e.message}`));
  sheet.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  for (const g of GAMES) {
    await sheet.goto(`${URL0}/round-2/index.html?sheet=1&game=${g}&freeze=0.6`);
    await sheet.evaluate(() => document.fonts.ready);
    await sheet.waitForTimeout(500);
    const file = `${OUT}/${g}-gallery.png`;
    await sheet.locator("body").screenshot({ path: file });
    made.push(file);
  }
  await sheet.close();
}
await browser.close();
console.log(made.join("\n"));
if (problems.length) { console.error([...new Set(problems)].join("\n")); process.exit(1); }
