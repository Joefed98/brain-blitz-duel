/**
 * Draws the mockup pages with the pre-installed Chromium (a design tool).
 *   node render.mjs [game…] [--measure] [--out=<dir>]   pictures at 2× in ../screens, sizes and faults in measure.json
 * Each page is checked as it is drawn: every tap target's visible size, text under 10 px, text cut or outside the screen.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), out = args.find((a) => a.startsWith("--out="))?.slice(6) ?? join(here, "../screens");
const EXTRA = { freecell: ["easy", "expert"], fivehands: ["pick"], rummy: ["drawn"], mahjong: ["expert", "outline"] };
const games = args.filter((a) => !a.startsWith("--"));
mkdirSync(out, { recursive: true });
const jobs = (games.length ? games : ["tripeaks", "freecell", "fivehands", "rummy", "mahjong"]).flatMap((g) => ["start", "mid", "win", "loss", ...(EXTRA[g] ?? [])].flatMap((s) => [[375, 667], [390, 844]].map(([w, h]) => ({ g, s, w, h }))));
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const report = {};
const measure = () => {
  const taps = {}, faults = [];
  // Only pieces catch a finger: not the light, the shadows or a card in the air.
  const style = document.createElement("style");
  style.textContent = ":where(#screen, #screen *) { pointer-events: none !important; } .card:not(.lift), .card.lift[data-tap], .slot[data-tap], .btn, .hit, .hit * { pointer-events: auto !important; }";
  document.head.append(style);
  const W = document.getElementById("screen").offsetWidth, H = document.getElementById("screen").offsetHeight;
  for (const el of document.querySelectorAll("[data-tap]")) {
    const kind = el.dataset.tap;
    if (!kind) continue;
    // Whole pixels a finger could land on: the longest unbroken run across and down through what shows.
    const r = el.getBoundingClientRect(), hit = (x, y) => { const e = document.elementFromPoint(x, y); return e && (e === el || el.contains(e)); };
    let across = 0, down = 0;
    for (let y = r.top + 1; y < r.bottom; y += 4) { let n = 0; for (let x = Math.ceil(r.left); x < r.right; x++) { n = hit(x, y) ? n + 1 : 0; across = Math.max(across, n); } }
    for (let x = r.left + 1; x < r.right; x += 4) { let n = 0; for (let y = Math.ceil(r.top); y < r.bottom; y++) { n = hit(x, y) ? n + 1 : 0; down = Math.max(down, n); } }
    const t = taps[kind];
    if (!t || Math.min(across, down) < Math.min(t[0], t[1])) taps[kind] = [across, down];
  }
  for (const el of document.querySelectorAll("#screen *")) {
    if (el.closest(".art") || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const size = parseFloat(getComputedStyle(el).fontSize), range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (size < 10) faults.push(`${el.textContent} at ${size}px`);
    if (r.left < 0 || r.right > W || r.bottom > H || r.width > box.width + 1) faults.push(`${el.textContent.trim()} doesn't fit`);
  }
  const card = document.querySelector(".card:not(.dim)");
  return { taps, faults, card: card ? [card.offsetWidth, card.offsetHeight] : null };
};
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.log("page error:", e.message));
  for (let j; (j = jobs.shift()); ) {
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.goto(`${pathToFileURL(join(here, "page.html"))}?game=${j.g}&state=${j.s}&w=${j.w}&h=${j.h}`);
    await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 8000 });
    await page.screenshot({ path: join(out, `${j.g}-${j.s}-${j.w}x${j.h}.jpg`), type: "jpeg", quality: 92 });
    if (args.includes("--measure")) { const m = await page.evaluate(measure); if (["win", "loss", "outline"].includes(j.s)) m.taps = {}; report[`${j.g}-${j.s}-${j.w}x${j.h}`] = m; }
  }
}));
await browser.close();
if (args.includes("--measure")) {
  const file = join(here, "measure.json"), old = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const all = { ...old, ...report };
  writeFileSync(file, JSON.stringify(Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]])), null, 1) + "\n");
  for (const [k, v] of Object.entries(report)) console.log(k, JSON.stringify(v));
}
