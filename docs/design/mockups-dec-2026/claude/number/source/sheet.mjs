/**
 * The sheets: `node sheet.mjs <game…>` lays out ../<game>/*.png as ../<game>/sheet.png, and `node sheet.mjs palettes` Kakuro's three palettes.
 * Every picture is the rendered frame itself; the small words round it are the sheet's, not the game's. `--last=<dir>` adds last week's screen for comparison.
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { CSS } from "./kit.mjs";

const require = createRequire(import.meta.url), { chromium } = require("playwright");
const DIR = fileURLToPath(new URL("..", import.meta.url));
const NAMES = { balance: "Counterweight", checkout: "Checkout", kakuro: "Kakuro", numline: "Ballpark", numpyramid: "Integer Pyramid", target: "Exact" };
const LOSS = { balance: "Loss: a beam tips", checkout: "Loss: the lamp goes down", kakuro: "Loss: only right runs stay", numline: "Time-out: unplaced ones fade", numpyramid: "Loss: only true sums light", target: "Loss: the closest, and the gap" };
const args = process.argv.slice(2), last = args.find((q) => q.startsWith("--last="))?.slice(7), games = args.filter((q) => !q.startsWith("--"));
const uri = (f) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const shot = (f, w, h, cap) => `<figure style="width:${w}px"><img src="${uri(f)}" width="${w}" height="${h}"><figcaption>${cap}</figcaption></figure>`;
const STYLE = `${CSS}body{background:#E9EAEE;color:#1B1E27}#s{display:inline-block;padding:44px}h1{font-size:46px;font-weight:850;margin:0 0 4px}h2{font-size:24px;font-weight:700;margin:0 0 22px;color:#565C6C}.two{display:flex;gap:64px;align-items:flex-start}.row{display:flex;gap:20px;margin-bottom:30px}figure{margin:0}img{display:block;border-radius:14px}figcaption{font-size:19px;font-weight:650;margin-top:9px;color:#3D4250}`;

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
async function snap(html, out, dpr) {
  const p = await browser.newPage({ deviceScaleFactor: dpr, viewport: { width: 4000, height: 1200 } });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${STYLE}</style><div id="s">${html}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await p.locator("#s").screenshot({ path: out });
  await p.close();
  console.log(out);
}
for (const game of games) {
  if (game === "palettes") {
    const caps = { green: "A · Green and cream", navy: "B · Navy, white and gold", charcoal: "C · Charcoal, warm white and teal" };
    const row = (w, h) => `<div class="row">${Object.entries(caps).map(([k, c]) => shot(`${DIR}kakuro/palette-${k}-${w}x${h}.png`, w, h, c)).join("")}</div>`;
    await snap(`<h1>Kakuro: three palettes</h1><h2>One mid-play screen, same squares, same keys. Pick one.</h2>${row(390, 844)}${row(375, 667)}`, `${DIR}kakuro/palettes.png`, 2);
    continue;
  }
  const block = (w, h) => {
    const at = (f, cap) => { const p = `${DIR}${game}/${f}-${w}x${h}.png`; return existsSync(p) ? shot(p, w, h, cap) : ""; };
    const was = last && existsSync(`${last}/${game}-${w}nb.png`) ? shot(`${last}/${game}-${w}nb.png`, w, h, "Last week's page, for comparison") : "";
    const fin = game === "numline" ? ["The finish", "Close ones ring gold", "The average, on the ruler"] : ["Win 1", "Win 2", "Win 3"];
    return `<div><h2>${w} × ${h}</h2><div class="row">${at("start", "Start · Normal")}${at("mid", "Mid-play · Normal")}${was}</div><div class="row">${[1, 2, 3].map((i) => at(`win-${i}`, fin[i - 1])).join("")}</div><div class="row">${[1, 2, 3].map((i) => at(`loss-${i}`, i === 1 ? LOSS[game] : `${game === "numline" ? "Time-out" : "Loss"} ${i}`)).join("")}</div><div class="row">${at("easy", "Easy, the smallest")}${at("hard", "Hard")}${at("expert", "Expert, the largest")}</div></div>`;
  };
  await snap(`<h1>${NAMES[game]}</h1>${game === "numpyramid" ? "<h2>Rules still being tested</h2>" : ""}<div class="two">${block(390, 844)}${block(375, 667)}</div>`, `${DIR}${game}/sheet.png`, 1.25);
}
await browser.close();
