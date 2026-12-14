// Draws the round-4 pictures: one sheet per game (today | round 4 at Easy, Normal, Expert on 390×844, the win and loss
// finishes as frames, Normal on 375×667; device scale 2), after checking every phone at both sizes at three points of
// its loops (and each variant, Heave's two pushers); Heave's sheet opens with the pusher close-up. Fails on a page error,
// a console warning (the kit warns when a board is narrower than today's), a request leaving the page's own server,
// text under 10 px, text cut with "…", or a board, control or word drawn past the screen's edge.
//   cd docs/mockups/pattern-galleries && python3 -m http.server 8123 --bind 127.0.0.1 &
//   node docs/mockups/pattern-galleries/round-4/shots.mjs [--games=a,b] [--check] [--out=screenshots/pattern-galleries/round-4]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const URL0 = arg("url", "http://127.0.0.1:8123");
const OUT = arg("out", "screenshots/pattern-galleries/round-4");
const ALL = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
const GAMES = arg("games", ALL.join(",")).split(",");
const STATES = ["easy", "normal", "expert", "win", "loss"];
const SIZES = [[375, 667], [390, 844]];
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
  solo.on("pageerror", (e) => problems.push(`${w}×${h} page error: ${e.message}`));
  solo.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") problems.push(`${w}×${h} console: ${m.text()}`); });
  solo.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  for (const g of GAMES) {
    const variants = await (async () => { await solo.goto(`${URL0}/round-4/index.html?solo=1&game=${g}&state=easy`);
      return solo.evaluate((id) => (window.PG.GAMES[id].variants ?? [{ key: "" }]).map((v) => v.key ?? ""), g); })();
    for (const v of variants) for (const s of STATES) for (const fr of [0.1, 0.5, 0.9]) {
      await solo.goto(`${URL0}/round-4/index.html?solo=1&game=${g}&state=${s}&freeze=${fr}${v ? `&variant=${v}` : ""}`);
      await solo.evaluate(() => document.fonts.ready);
      await solo.waitForTimeout(260);
      const r = await solo.evaluate(inspect);
      for (const o of r.out) problems.push(`${g}${v ? "/" + v : ""} ${s} ${w}×${h}: ${o}`);
      if (fr === 0.5) made.push(`check ${g}${v ? "/" + v : ""} ${s} ${w}×${h}: board ${r.boardw} px (today ${r.todayw}), squares ${r.cell} px`);
    }
  }
  await solo.close();
}
if (!NOPICS) {
  const sheet = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  sheet.on("pageerror", (e) => problems.push(`sheet page error: ${e.message}`));
  sheet.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") problems.push(`sheet console: ${m.text()}`); });
  sheet.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  for (const g of GAMES) {
    await sheet.goto(`${URL0}/round-4/index.html?sheet=1&game=${g}`);
    await sheet.evaluate(() => document.fonts.ready);
    await sheet.waitForTimeout(900);
    const file = `${OUT}/${g}.png`;
    await sheet.locator("body").screenshot({ path: file });
    made.push(file);
  }
  await sheet.close();
}
await browser.close();
console.log(made.join("\n"));
if (problems.length) { console.error([...new Set(problems)].join("\n")); process.exit(1); }
