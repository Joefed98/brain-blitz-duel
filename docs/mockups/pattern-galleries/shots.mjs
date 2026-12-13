// Round 2 pictures. For every game × Easy, Normal, Expert, Win, Loss at 375×667 and 390×844 (device scale 2): TODAY
// (a capture of the live app, assets/today/) on the left and the upgrade beside it, as one PNG. Win and loss pair with
// today's Normal (today has no in-world finish). Plus one gallery image per game, today on the left of every pair.
// Fails on a page error, a console warning or a network request leaving the page's own server. Square sizes are
// listed: boards keep today's sizes (Joe, round 2), so 10×10 boards sit under 44 px on a 375-wide phone, as today.
//   cd docs/mockups/pattern-galleries && python3 -m http.server 8123 --bind 127.0.0.1 &
//   node docs/mockups/pattern-galleries/shots.mjs [--url=http://127.0.0.1:8123] [--out=screenshots/pattern-galleries/round-2]
import { createRequire } from "node:module";
// require, not import: it finds a globally installed Playwright (NODE_PATH) as well as a local one.
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const URL0 = arg("url", "http://127.0.0.1:8123");
const OUT = arg("out", "screenshots/pattern-galleries/round-2");
const ONLY = arg("games", "");
const GAMES = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"].filter((g) => !ONLY || ONLY.split(",").includes(g));
const NAMES = { gridlock: "Gridlock", tessellate: "Tessellate", pipeline: "Pipeline", chroma: "Chroma Lines", skid: "Skid", heave: "Heave", lightbender: "Lightbender", topsy: "Topsy-Turvy" };
const STATES = ["easy", "normal", "expert", "win", "loss"];
const LABEL = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss" };
const SIZES = [[375, 667], [390, 844]];
// Where each finish is frozen for its picture (a fraction of the 4 s cycle).
const WIN_AT = { gridlock: 0.42, tessellate: 0.55, pipeline: 0.7, chroma: 0.6, skid: 0.62, heave: 0.55, lightbender: 0.62, topsy: 0.55 };

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const made = [];
const dataUrl = (buf, type) => `data:${type};base64,${buf.toString("base64")}`;

// Today and the upgrade side by side, labelled; drawn at device scale 2, one picture pixel per image pixel.
const composer = await browser.newPage({ deviceScaleFactor: 2 });
async function compose(file, w, h, todayBuf, upBuf, title, todayTag) {
  const pad = 16, head = 44, gap = 16;
  const W = w * 2 + gap + pad * 2, H = h + head + pad;
  await composer.setViewportSize({ width: W, height: H });
  const tag = (t, c) => `<div style="height:${head}px;display:flex;align-items:center;letter-spacing:.12em;text-transform:uppercase;color:${c}">${t}</div>`;
  await composer.setContent(`<!doctype html><html><body style="margin:0;background:#07070A;font:700 14px/1 system-ui,sans-serif;width:${W}px;height:${H}px">
    <div style="display:flex;gap:${gap}px;padding:0 ${pad}px">
      <div>${tag(todayTag, "#BDBDCC")}<img src="${dataUrl(todayBuf, "image/webp")}" style="width:${w}px;height:${h}px;display:block;border-radius:6px"></div>
      <div>${tag(`Upgrade · ${title}`, "#F2C75C")}<img src="${dataUrl(upBuf, "image/png")}" style="width:${w}px;height:${h}px;display:block;border-radius:6px"></div>
    </div></body></html>`);
  await composer.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await composer.screenshot({ path: file });
}

for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") problems.push(`${w}×${h} console: ${m.text()}`); });
  page.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
  for (const g of GAMES) {
    for (const s of STATES) {
      const at = s === "win" ? WIN_AT[g] : s === "loss" ? 0.5 : 0.3;
      await page.goto(`${URL0}/index.html?solo=1&game=${g}&state=${s}&freeze=${at}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      const cell = await page.$eval(".phone", (e) => Number(e.dataset.cell));
      const up = await page.screenshot();
      const lvl = s === "win" || s === "loss" ? "normal" : s;
      const today = readFileSync(join(HERE, "assets/today", `${g}-${lvl}-${w}x${h}.webp`));
      const file = `${OUT}/${g}-${s}-${w}x${h}.png`;
      await compose(file, w, h, today, up, `${NAMES[g]} · ${LABEL[s]}`, s === "win" || s === "loss" ? "Today · Normal (no finish)" : `Today · ${LABEL[s]}`);
      made.push(`${file} (${cell} px squares)`);
    }
  }
  await page.close();
}

// One gallery image per game: its five pairs, today on the left of each.
const wide = await browser.newPage({ viewport: { width: 2560, height: 900 }, deviceScaleFactor: 1 });
wide.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
wide.on("request", (r) => { if (!r.url().startsWith(URL0)) problems.push(`external request: ${r.url()}`); });
for (const g of GAMES) {
  await wide.goto(`${URL0}/index.html?game=${g}&sheet=1&freeze=0.55`);
  await wide.evaluate(() => document.fonts.ready);
  await wide.waitForTimeout(500);
  const file = `${OUT}/${g}-gallery.png`;
  await wide.screenshot({ path: file, fullPage: true });
  made.push(file);
}
await browser.close();
console.log(made.join("\n"));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
