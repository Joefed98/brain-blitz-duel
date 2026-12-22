/**
 * Draws the stills and the sheets with the pre-installed Chromium.
 *   node render.mjs [game…]   ../screens (2×, both sizes), ../sheets (the four 390 × 844 states in a row; Free Cell's two mid-play layouts), measure.json
 * Each still is checked as it is drawn: the smallest visible tap target of each kind, text under 10 px, text cut or off the screen.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), screens = join(here, "../screens"), sheets = join(here, "../sheets");
const NAMES = { tripeaks: "Summit", freecell: "Free Cell", fivehands: "Five Hands", rummy: "Rummy Rush", mahjong: "Mahjong Solitaire" };
const games = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(NAMES);
mkdirSync(screens, { recursive: true }); mkdirSync(sheets, { recursive: true });
const SIZES = [[390, 844], [375, 667]];
const jobs = games.flatMap((g) => ["start", "mid", "win", "loss", ...(g === "freecell" ? ["mid-tucked"] : [])].flatMap((s) => SIZES.map(([w, h]) => ({ g, s, w, h }))));
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const report = {};
const measure = () => {
  const taps = {}, faults = [], screen = document.getElementById("screen"), W = screen.offsetWidth, H = screen.offsetHeight;
  // Only pieces catch a finger: not the light, the shadows or a card in the air.
  const style = document.createElement("style");
  style.textContent = ":where(#screen, #screen *) { pointer-events: none !important; } .sp { pointer-events: auto !important; }";
  document.head.append(style);
  for (const el of document.querySelectorAll("[data-tap]")) {
    // Whole pixels a finger could land on: the longest unbroken run across and down through what shows.
    const r = el.getBoundingClientRect(), hit = (x, y) => document.elementFromPoint(x, y) === el, kind = el.dataset.tap;
    let across = 0, down = 0;
    for (let y = r.top + 1; y < r.bottom; y += 4) { let n = 0; for (let x = Math.ceil(r.left); x < r.right; x++) { n = hit(x, y) ? n + 1 : 0; across = Math.max(across, n); } }
    for (let x = r.left + 1; x < r.right; x += 4) { let n = 0; for (let y = Math.ceil(r.top); y < r.bottom; y++) { n = hit(x, y) ? n + 1 : 0; down = Math.max(down, n); } }
    if (!across) continue; // a cell under the card that fills it
    const t = taps[kind];
    if (!t || Math.min(across, down) < Math.min(t[0], t[1])) taps[kind] = [across, down];
  }
  for (const el of document.querySelectorAll("#screen *")) {
    if (el.closest("svg") || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const css = getComputedStyle(el); if (css.display === "none") continue;
    const size = parseFloat(css.fontSize), range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (size < 10) faults.push(`${el.textContent} at ${size}px`);
    if (el.textContent.includes("…")) faults.push(`${el.textContent} has an ellipsis`);
    if (r.left < 0 || r.right > W || r.bottom > H || r.width > box.width + 1) faults.push(`${el.textContent.trim()} doesn’t fit`);
  }
  const p = document.querySelector("#cards .card, #cards .tf")?.closest(".sp");
  return { taps, faults, piece: p ? [p.offsetWidth, p.offsetHeight] : null };
};
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  page.on("pageerror", (e) => { console.log("page error:", e.message); process.exitCode = 1; });
  for (let j; (j = jobs.shift()); ) {
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.goto(`${pathToFileURL(join(here, "page.html"))}?game=${j.g}&state=${j.s.replace("-tucked", "")}&w=${j.w}&h=${j.h}${j.s.endsWith("tucked") ? "&tuck" : ""}`);
    await page.waitForFunction(() => window.READY, null, { timeout: 8000 });
    await page.evaluate(() => document.fonts.ready);
    const name = `${j.g}-${j.s}-${j.w}x${j.h}`;
    await page.screenshot({ path: join(screens, `${name}.jpg`), type: "jpeg", quality: 92 });
    const m = await page.evaluate(measure);
    if (j.s === "win" || j.s === "loss") delete m.taps;
    report[name] = m;
  }
}));
const uri = (n) => `data:image/jpeg;base64,${readFileSync(join(screens, `${n}.jpg`)).toString("base64")}`;
const sheet = async (file, title, rows) => {
  const page = await browser.newPage({ viewport: { width: 100, height: 100 }, deviceScaleFactor: 1.6 });
  await page.setContent(`<style>body{margin:0;padding:26px 30px;background:#101311;color:#F3F1EA;font:500 17px/1.3 Archivo,"Liberation Sans",Arial,sans-serif;width:max-content}h1{font-size:26px;margin:0 0 14px}div{display:flex;gap:22px;margin-bottom:18px}figure{margin:0}img{display:block;border-radius:6px}figcaption{margin-top:8px}</style><h1>${title}</h1>${rows.map((r) => `<div>${r.map(([t, n, w]) => `<figure><img src="${uri(n)}" width="${w}"><figcaption>${t}</figcaption></figure>`).join("")}</div>`).join("")}`);
  await (await page.$("body")).screenshot({ path: join(sheets, file), type: "jpeg", quality: 90 });
  await page.close();
};
for (const g of games) {
  await sheet(`${g}.jpg`, NAMES[g], [[["Start", "start"], ["Mid-play", "mid"], ["Win", "win"], ["Loss", "loss"]].map(([t, s]) => [t, `${g}-${s}-390x844`, 390])]);
  if (g === "freecell") for (const [w, h] of SIZES) await sheet(`freecell-choice-${w}x${h}.jpg`, `Free Cell, mid-play: which layout? (${w} × ${h})`, [[[`(a) Side by side, cards ${report[`freecell-mid-${w}x${h}`].piece[0]} px wide`, `freecell-mid-${w}x${h}`, w], [`(b) Tucked, cards ${report[`freecell-mid-tucked-${w}x${h}`].piece[0]} px wide`, `freecell-mid-tucked-${w}x${h}`, w]]]);
}
await browser.close();
const file = join(here, "measure.json"), all = { ...(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}), ...report };
writeFileSync(file, `{\n${Object.keys(all).sort().map((k) => ` ${JSON.stringify(k)}: ${JSON.stringify(all[k])}`).join(",\n")}\n}\n`);
for (const k of Object.keys(report).sort()) console.log(k, JSON.stringify(report[k]));
const bad = Object.values(report).filter((r) => r.faults.length).length;
console.log(`${Object.keys(report).length} stills, ${bad} with text faults`);
if (bad) process.exitCode = 1;
