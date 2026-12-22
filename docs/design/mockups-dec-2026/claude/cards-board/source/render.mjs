/**
 * Draws the stills and the five sheets with the pre-installed Chromium.
 *   node render.mjs [game…]   ../<game>/<game>-<state>-<size>.jpg (2x), ../<game>/<game>-sheet.jpg, measure.json
 * Each still is checked as it is drawn: the smallest visible tap target of each kind, every card and tile fully on the
 * table, every free tile showing, text under 10 px, text cut or off the screen.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "..");
const NAMES = { tripeaks: "Summit", freecell: "Free Cell", fivehands: "Five Hands", rummy: "Rummy Rush", mahjong: "Mahjong Solitaire" };
const STATES = [["start", "Start"], ["mid", "Mid-play"], ["win-1", "Win, beginning"], ["win-2", "Win, peak"], ["win-3", "Win, end"], ["loss-1", "Loss, beginning"], ["loss-2", "Loss, peak"], ["loss-3", "Loss, end"]];
const SIZES = [[390, 844], [375, 667]];
const games = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(NAMES);
const jobs = games.flatMap((g) => STATES.flatMap(([s]) => SIZES.map(([w, h]) => ({ g, s, w, h }))));
games.forEach((g) => mkdirSync(join(root, g), { recursive: true }));
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const report = {};
const measure = (playing) => {
  const taps = {}, faults = [], sizes = {}, screen = document.getElementById("screen"), W = screen.offsetWidth, H = screen.offsetHeight;
  const style = document.createElement("style"); // only pieces catch a finger: not the light, the shadows or a card in the air
  style.textContent = ":where(#screen, #screen *) { pointer-events: none !important; } .sp { pointer-events: auto !important; }";
  document.head.append(style);
  for (const el of document.querySelectorAll("[data-kind=card], [data-kind=tile]")) {
    const r = el.getBoundingClientRect(), k = `${el.offsetWidth}x${el.offsetHeight}`;
    sizes[k] = (sizes[k] ?? 0) + 1;
    if (r.left < 0 || r.right > W || r.bottom > H || r.top < 52) faults.push(`a ${el.dataset.kind} runs off the table at ${Math.round(r.left)},${Math.round(r.top)}`);
  }
  if (playing) for (const el of document.querySelectorAll("[data-tap]")) {
    // Whole pixels a finger could land on: the longest unbroken run across and down through what shows.
    const r = el.getBoundingClientRect(), hit = (x, y) => document.elementFromPoint(x, y) === el, kind = el.dataset.tap;
    let across = 0, down = 0;
    for (let y = r.top + 1; y < r.bottom; y += 4) { let n = 0; for (let x = Math.ceil(r.left); x < r.right; x++) { n = hit(x, y) ? n + 1 : 0; across = Math.max(across, n); } }
    for (let x = r.left + 1; x < r.right; x += 4) { let n = 0; for (let y = Math.ceil(r.top); y < r.bottom; y++) { n = hit(x, y) ? n + 1 : 0; down = Math.max(down, n); } }
    if (!across) { if (kind === "free tile") faults.push("a free tile is hidden"); continue; }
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
    if (r.left < 0 || r.right > W || r.bottom > H || r.width > box.width + 1) faults.push(`${el.textContent.trim()} doesn't fit`);
  }
  return { sizes, ...(playing ? { taps } : {}), faults };
};
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  page.on("pageerror", (e) => { console.log("page error:", e.message); process.exitCode = 1; });
  for (let j; (j = jobs.shift()); ) {
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.goto(`${pathToFileURL(join(here, "page.html"))}?game=${j.g}&state=${j.s}&w=${j.w}&h=${j.h}`);
    await page.waitForFunction(() => window.READY, null, { timeout: 8000 });
    await page.evaluate(() => document.fonts.ready);
    const name = `${j.g}-${j.s}-${j.w}x${j.h}`;
    await page.screenshot({ path: join(root, j.g, `${name}.jpg`), type: "jpeg", quality: 92 });
    const m = await page.evaluate(measure, j.s === "start" || j.s === "mid");
    // The win's cascade is the one thing meant to fly off the edges.
    if (j.g === "freecell" && j.s.startsWith("win")) m.faults = m.faults.filter((f) => !f.includes("runs off"));
    report[name] = m;
  }
}));
/** The sizes a sheet states, read off the drawn screens. */
const SAYS = {
  tripeaks: (p) => `peaks ${p[0]}, stock and played pile ${p.at(-1)}`, freecell: (p) => `every card ${p[0]}`, rummy: (p) => `every card ${p[0]}`, mahjong: (p) => `every tile ${p[0]}`,
  fivehands: (p, m) => `grid ${m}, choice cards ${p.at(-1)}`,
};
const said = (g, w, h) => {
  const s = report[`${g}-start-${w}x${h}`].sizes, by = Object.keys(s).sort((a, b) => parseInt(a) - parseInt(b)), common = Object.keys(s).sort((a, b) => s[b] - s[a])[0];
  return SAYS[g](by, common).replace(/(\d+)x(\d+)/g, "$1 × $2 px");
};
const font = readFileSync(join(here, "../../../../../../public/fonts/archivo-var-latin.woff2")).toString("base64");
for (const g of games) {
  const page = await browser.newPage({ viewport: { width: 100, height: 100 }, deviceScaleFactor: 1.8 });
  const uri = (s, w, h) => `data:image/jpeg;base64,${readFileSync(join(root, g, `${g}-${s}-${w}x${h}.jpg`)).toString("base64")}`;
  await page.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0;padding:26px 30px;background:#101311;color:#F3F1EA;font:500 15px/1.3 Archivo,sans-serif;width:max-content}h1{font-size:28px;margin:0 0 6px}p{margin:14px 0 10px;font-size:17px}div{display:flex;gap:14px}figure{margin:0}figure:nth-child(3),figure:nth-child(6){margin-left:18px}img{display:block;border-radius:6px}figcaption{margin-top:7px}</style><h1>${NAMES[g]}</h1>${SIZES.map(([w, h]) => `<p><b>${w} × ${h}</b> &nbsp; ${said(g, w, h)}</p><div>${STATES.map(([s, t]) => `<figure><img src="${uri(s, w, h)}" width="${Math.round(w * 0.74)}"><figcaption>${t}</figcaption></figure>`).join("")}</div>`).join("")}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await (await page.$("body")).screenshot({ path: join(root, g, `${g}-sheet.jpg`), type: "jpeg", quality: 90 });
  await page.close();
  for (const [w, h] of SIZES) console.log(NAMES[g], `${w}x${h}:`, said(g, w, h));
}
await browser.close();
const file = join(here, "measure.json"), all = { ...(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}), ...report };
writeFileSync(file, `{\n${Object.keys(all).sort().map((k) => ` ${JSON.stringify(k)}: ${JSON.stringify(all[k])}`).join(",\n")}\n}\n`);
for (const k of Object.keys(report).sort()) if (report[k].taps || report[k].faults.length) console.log(k, JSON.stringify(report[k].taps ?? {}), report[k].faults.join("; "));
const bad = Object.values(report).filter((r) => r.faults.length).length;
console.log(`${Object.keys(report).length} stills, ${bad} with faults`);
if (bad) process.exitCode = 1;
