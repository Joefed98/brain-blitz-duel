// Draws the Snap or Trio gallery: every mockup screen at 375x667 and 390x844 (@2x) into screenshots/<game>-gallery/, then one
// contact sheet per game (today beside each mockup). Serve the repo root first (python3 -m http.server 8123), and draw
// "today" first (tools/today.mjs, needs the Vite dev server), then:
//   node docs/mockups/snap-gallery/tools/shoot.mjs snap|trio [--url=http://127.0.0.1:8123]
// It fails on a page error, a request leaving the page's server, text under 10 px, text cut with an ellipsis or clipped,
// text drawn past the screen's edge and (Trio) any card under 44 px.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.resolve("package.json"));
const { chromium } = require("playwright");

const game = process.argv[2];
if (!["snap", "trio"].includes(game)) { console.log("usage: shoot.mjs snap|trio"); process.exit(2); }
const base = (process.argv.find((a) => a.startsWith("--url=")) ?? "--url=http://127.0.0.1:8123").slice(6);
const dir = `docs/mockups/${game}-gallery`, out = `screenshots/${game}-gallery`;
fs.mkdirSync(out, { recursive: true });
const SIZES = [[375, 667], [390, 844]];

const SHOTS = game === "snap"
  ? [
      ["early", "s=play&at=early"], ["late", "s=play&at=late"], ["sweep15", "s=sweep&p=0.15"], ["sweep50", "s=sweep&p=0.5"],
      ["sweep85", "s=sweep&p=0.85"], ["win", "s=win"], ["loss", "s=loss"], ["reveal", "s=reveal"],
    ]
  : ["easy", "normal"].flatMap((lv) => ["play", "select", "found", "lock", "late", "win", "loss", "reveal"].map((s) => [`${lv}-${s}`, `s=${s}&lv=${lv}`])).concat([["legend", "s=legend"]]);

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const problems = [];
for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`console ${m.type()}: ${m.text()}`); });
  page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("data:")) problems.push(`outside request: ${r.url()}`); });
  for (const [id, query] of SHOTS) {
    await page.goto(`${base}/${dir}/${game}.html?${query}`);
    await page.waitForSelector("body[data-ready]");
    await page.waitForTimeout(120);
    const bad = await page.evaluate(({ w, h, game }) => {
      const o = [];
      for (const el of document.querySelectorAll("body *")) {
        const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
        if (!t) continue;
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        if (cs.visibility === "hidden" || r.width === 0 || cs.display === "none") continue;
        if (parseFloat(cs.fontSize) < 10) o.push(`"${t.slice(0, 18)}" is ${cs.fontSize}`);
        if (t.includes("…") || t.includes("...")) o.push(`"${t.slice(0, 18)}" has an ellipsis`);
        if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") o.push(`"${t.slice(0, 18)}" is cut`);
        if (r.right > w + 0.5 || r.left < -0.5) o.push(`"${t.slice(0, 18)}" is off the screen (${Math.round(r.left)}..${Math.round(r.right)})`);
      }
      for (const el of document.querySelectorAll("svg text")) {
        const fs = parseFloat(el.getAttribute("font-size") || getComputedStyle(el).fontSize), sc = el.getScreenCTM ? el.getScreenCTM().a : 1;
        if (fs * sc < 10) o.push(`svg "${el.textContent.slice(0, 12)}" is ${(fs * sc).toFixed(1)}px`);
        const r = el.getBoundingClientRect(); if (r.right > w + 0.5 || r.left < -0.5) o.push(`svg "${el.textContent.slice(0, 12)}" is off the screen`);
      }
      if (game === "trio") for (const c of document.querySelectorAll(".tc")) { const r = c.getBoundingClientRect(); if (r.width < 44 || r.height < 44) o.push(`a card is ${Math.round(r.width)}x${Math.round(r.height)}`); }
      return o;
    }, { w, h, game });
    for (const b of bad) problems.push(`${id} ${w}x${h}: ${b}`);
    await page.screenshot({ path: `${out}/${id}-${w}x${h}.jpg`, type: "jpeg", quality: 88 });
  }
  await page.close();
}

/* ---- the contact sheet ---- */
const img = (src, w, h, label, cls = "") => `<figure class="${cls}"><figcaption>${label}</figcaption><img src="../../../${src}" width="${w}" height="${h}"></figure>`;
const todayDir = `docs/mockups/${game}-gallery/today`;
const pair = (todayFile, shot, size, label, mockLabel) => {
  const [w, h] = size, k = w === 390 ? 0.62 : 0.66, dw = Math.round(w * k), dh = Math.round(h * k);
  return `<div class="pair">${img(`${todayDir}/${todayFile}-${w}x${h}.jpg`, dw, dh, `Today · ${label}`, "today")}${img(`${out}/${shot}-${w}x${h}.jpg`, dw, dh, mockLabel ?? `Mockup · ${label}`)}</div>`;
};
const solo = (shot, size, label) => { const [w, h] = size, k = w === 390 ? 0.62 : 0.66; return img(`${out}/${shot}-${w}x${h}.jpg`, Math.round(w * k), Math.round(h * k), label); };
const row = (title, html) => `<h3>${title}</h3><div class="row">${html}</div>`;
const L = [390, 844], S = [375, 667];
let body = "";
if (game === "snap") {
  body += row("390×844 · Snap has one level, so the nearest to Easy and Expert are the slow start and the fast finish of one run · today beside the mockup",
    pair("snap-early", "early", L, "slow start (card 8, 1.3 s a card)") + pair("snap-late", "late", L, "fast finish (card 53, 0.7 s a card)") + pair("snap-rule", "sweep50", L, "the rule changes", "Mockup · the rule changes (a sweep)"));
  body += row("390×844 · the rule change as a sweep across the table and the rule rail (three frames), then the finishes", solo("sweep15", L, "Sweep · 15 %") + solo("sweep50", L, "Sweep · 50 %") + solo("sweep85", L, "Sweep · 85 %") + solo("win", L, "WIN · the deck lights up with your average") + solo("loss", L, "LOSS · the missed card, frozen red"));
  body += row("390×844 · the answer reveal", pair("snap-reveal", "reveal", L, "reveal", "Mockup · reveal with the run drawn"));
  body += row("375×667 · today beside the mockup", pair("snap-early", "early", S, "slow start") + pair("snap-late", "late", S, "fast finish") + pair("snap-reveal", "reveal", S, "reveal"));
  body += row("375×667 · finishes", solo("win", S, "WIN") + solo("loss", S, "LOSS") + solo("sweep50", S, "Sweep · 50 %"));
} else {
  for (const lv of ["easy", "normal"]) {
    const Lv = lv === "easy" ? "Easy" : "Normal (the hardest level)";
    body += row(`390×844 · ${Lv} · today beside the mockup`, pair(`trio-${lv}-early`, `${lv}-play`, L, "mid round") + pair(`trio-${lv}-lock`, `${lv}-lock`, L, "a wrong claim", "Mockup · the table locked") + pair(`trio-${lv}-late`, `${lv}-late`, L, "past the goal", "Mockup · past the goal"));
    body += row(`390×844 · ${Lv} · the claim and the finishes`, solo(`${lv}-select`, L, "A trio picked") + solo(`${lv}-found`, L, "The trio lights up") + solo(`${lv}-win`, L, "WIN · the gold thread") + solo(`${lv}-loss`, L, "LOSS · the trio left on the table") + pair(`trio-${lv}-reveal`, `${lv}-reveal`, L, "reveal", "Mockup · reveal with the run drawn"));
  }
  body += row("375×667 · today beside the mockup · Easy, then Normal", pair("trio-easy-early", "easy-play", S, "Easy") + pair("trio-easy-lock", "easy-lock", S, "Easy lock", "Mockup · Easy lock") + pair("trio-normal-early", "normal-play", S, "Normal") + pair("trio-normal-lock", "normal-lock", S, "Normal lock", "Mockup · Normal lock"));
  body += row("375×667 · finishes and the colour-blind check (all nine shape and fill cards in one colour)", solo("normal-win", S, "WIN") + solo("normal-loss", S, "LOSS") + solo("easy-win", S, "Easy WIN") + solo("normal-reveal", S, "Reveal") + solo("legend", S, "One colour: still distinct"));
}
const title = game === "snap" ? "Snap · gallery round (mockups only)" : "Trio · gallery round (mockups only)";
fs.writeFileSync(`${dir}/sheet.html`, `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${title}</title><link rel="icon" href="data:,"><link rel="stylesheet" href="assets/tokens.css"><style>
body{margin:0;background:#04060C;color:#F5F7FC;font-family:Archivo,system-ui,sans-serif;padding:22px 26px;-webkit-font-smoothing:antialiased}
h1{font:800 30px/34px Archivo;font-stretch:112%;margin:0 0 4px}h1 b{color:#E2C07A}
p{color:#B5C6DD;font:500 14px/20px Archivo;margin:0 0 6px;max-width:1500px}
h3{font:700 13px/16px Archivo;letter-spacing:.1em;text-transform:uppercase;color:#8F9BBF;margin:20px 0 8px}
.row{display:flex;gap:16px;align-items:flex-start}
.pair{display:flex;gap:6px;padding:8px;border-radius:16px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px #223058}
figure{margin:0;display:flex;flex-direction:column;gap:6px}
figcaption{font:700 12px/14px Archivo;color:#F5F7FC;max-width:240px}
.today figcaption{color:#8F9BBF}
img{display:block;border-radius:14px;box-shadow:0 0 0 1.5px #223058}
.today img{opacity:.96}</style></head><body>
<h1>${game === "snap" ? "Snap" : "Trio"} <b>·</b> gallery round</h1>
<p>${game === "snap" ? "Cards are the real deal for seed 10003 (the first half's generateSnap) and the real great-player run; the pictures are the mockup, and today's stage is the first half's real Snap stage, unregistered, drawn in the app's game frame." : "Tables are the real deals for seed 10003 (the first half's generateTrio) and the real kit runs; the pictures are the mockup, and today's stage is the first half's real Trio stage, unregistered, drawn in the app's game frame. Trio has Easy and Normal only, so Normal stands for Expert."} Rules, deal and scoring are unchanged.</p>
${body}</body></html>`);
const sp = await browser.newPage({ viewport: { width: 1860, height: 900 }, deviceScaleFactor: game === "trio" ? 2 : 1 }); // Trio's sheet at 2x, so the marks stay crisp
await sp.goto(`${base}/${dir}/sheet.html`);
await sp.waitForLoadState("networkidle");
await sp.waitForTimeout(500);
await sp.screenshot({ path: `${out}/sheet-${game}.png`, fullPage: true });
await browser.close();
const uniq = [...new Set(problems)];
if (uniq.length) { console.log("PROBLEMS\n" + uniq.join("\n")); process.exitCode = 1; } else console.log(`ok: ${SHOTS.length * SIZES.length} pictures and ${out}/sheet-${game}.png`);
