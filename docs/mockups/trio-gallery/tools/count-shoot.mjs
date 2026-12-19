// Round 3 (Joe, 18 Dec 2026): draws count.html at 375x667 and 390x844 (@2x), the 81-card deck, and one sheet.
// Serve the repo root (python3 -m http.server 8123), then: node docs/mockups/trio-gallery/tools/count-shoot.mjs
// Fails on a page error, text under 10 px, a card under 44 px, or a mark under 20 px.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(path.resolve("package.json"))("playwright");
const base = "http://127.0.0.1:8123", dir = "docs/mockups/trio-gallery", out = "screenshots/trio-gallery";
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const problems = [], sizes = {};
for (const [w, h] of [[375, 667], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  for (const lv of ["easy", "normal", "hard", "expert"]) for (const s of ["play", "found"]) {
    await page.goto(`${base}/${dir}/count.html?lv=${lv}&s=${s}`);
    await page.waitForSelector("body[data-ready]");
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => {
      const o = [], c = document.querySelector(".tc").getBoundingClientRect(), m = document.querySelector(".tc svg.m").getBoundingClientRect();
      for (const el of document.querySelectorAll("body *")) { const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim(); if (t && parseFloat(getComputedStyle(el).fontSize) < 10) o.push(`"${t}" under 10 px`); }
      if (c.width < 44 || c.height < 44) o.push(`card ${c.width}x${c.height}`);
      if (m.width < 20) o.push(`mark ${m.width} px`);
      return { o, card: `${Math.round(c.width)}×${Math.round(c.height)}`, mark: Math.round(m.width) };
    });
    r.o.forEach((x) => problems.push(`${lv}-${s} ${w}x${h}: ${x}`));
    sizes[`${lv} ${w}x${h}`] = `card ${r.card}, mark ${r.mark} px`;
    await page.screenshot({ path: `${out}/count-${lv}-${s}-${w}x${h}.jpg`, type: "jpeg", quality: 90 });
  }
  await page.close();
}
const dp = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 2 });
await dp.goto(`${base}/${dir}/count.html?s=deck`); await dp.waitForSelector("body[data-ready]");
await dp.screenshot({ path: `${out}/count-deck.png`, fullPage: true });
const im = (f, w, h, cap) => `<figure><figcaption>${cap}</figcaption><img src="../../../${out}/${f}" width="${w}" height="${h}"></figure>`;
const LV = { easy: "Easy · 3 features, goal 6", normal: "Normal · 4 features, goal 10", hard: "Hard · 4 features, goal 12", expert: "Expert · 9 cards, goal 10" };
let body = `<h1>Trio <b>·</b> round 3: the count</h1><p>Each card now shows one, two or three of its shape, stacked. Same shapes, fills, colours and look as round 2. Tables are real seeded deals (Easy re-read with fill as its third feature and the count fixed at one). Sizes: ${Object.entries(sizes).map(([k, v]) => `${k} ${v}`).join("; ")}.</p>`;
body += `<h3>The 81 cards (Easy's 27 ringed in gold)</h3><img src="../../../${out}/count-deck.png" width="1000">`;
for (const [w, h] of [[375, 667], [390, 844]]) {
  const k = w === 375 ? 0.62 : 0.56;
  body += `<h3>${w}×${h} · a board at each level, then the trio found</h3><div class="row">`;
  for (const lv of Object.keys(LV)) body += `<div class="pair">${im(`count-${lv}-play-${w}x${h}.jpg`, Math.round(w * k), Math.round(h * k), LV[lv])}${im(`count-${lv}-found-${w}x${h}.jpg`, Math.round(w * k), Math.round(h * k), "Trio found")}</div>`;
  body += "</div>";
}
const css = `body{margin:0;background:#04060C;color:#F5F7FC;font-family:Archivo,system-ui,sans-serif;padding:22px 26px}h1{font:800 30px/34px Archivo;margin:0 0 4px}h1 b{color:#E2C07A}p{color:#B5C6DD;font:500 14px/20px Archivo;max-width:1500px}h3{font:700 13px/16px Archivo;letter-spacing:.1em;text-transform:uppercase;color:#8F9BBF;margin:20px 0 8px}.row{display:flex;gap:14px}.pair{display:flex;gap:6px;padding:8px;border-radius:16px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px #223058}figure{margin:0;display:flex;flex-direction:column;gap:6px}figcaption{font:700 12px/14px Archivo}img{display:block;border-radius:12px}`;
fs.writeFileSync(`${dir}/count-sheet.html`, `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Trio round 3</title><link rel="icon" href="data:,"><link rel="stylesheet" href="assets/tokens.css"><style>${css}</style></head><body>${body}</body></html>`);
const sp = await browser.newPage({ viewport: { width: 2160, height: 900 }, deviceScaleFactor: 1 });
await sp.goto(`${base}/${dir}/count-sheet.html`); await sp.waitForTimeout(600);
await sp.screenshot({ path: `${out}/sheet-trio-count.png`, fullPage: true });
await browser.close();
console.log(JSON.stringify(sizes, null, 1));
if (problems.length) { console.log("PROBLEMS\n" + problems.join("\n")); process.exit(1); }
console.log("ok");
