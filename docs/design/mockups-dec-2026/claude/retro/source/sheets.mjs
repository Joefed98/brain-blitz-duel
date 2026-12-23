/** Lays the finished frames out: one sheet per game, and Hover's gate options on their own. node …/source/sheets.mjs [--round=2|3] [game…] */
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), R3 = process.argv.includes("--round=3"), R2 = R3 || process.argv.includes("--round=2"), OUT = resolve(HERE, "..", R3 ? "round-3" : R2 ? "round-2" : "."), FONT = readFileSync(resolve(HERE, "../../../../../..", "public/fonts/archivo-var-latin.woff2")).toString("base64");
const STD = [["start", "Start"], ["mid", "Mid-play"], ["win1", "Win · beginning"], ["win2", "Win · peak"], ["win3", "Win · end"], ["loss1", "Loss · beginning"], ["loss2", "Loss · peak"], ["loss3", "Loss · end"]];
const area = "Play area 390 × 792 px", small = "Play area 375 × 615 px";
const G = {
  goldrush: ["Gold Rush", STD, `${area} · mine 390 × 749, tiles 43`, `${small} · mine 375 × 573, tiles 42`],
  touchdown: ["Touchdown", [...STD.slice(0, 5), ["crash1", "Crash · beginning"], ["crash2", "Crash · peak"], ["crash3", "Crash · end"], ["fuel1", "Out of fuel · beginning"], ["fuel2", "Out of fuel · peak"], ["fuel3", "Out of fuel · end"]], area, small],
  blockfall: ["Blockzone", STD, `${area} · well 370 × 740, blocks 37`, `${small} · well 300 × 600, blocks 30`],
  breaker: ["Breaker", STD, area, small], snake: ["Meteor", STD, area, small], hover: ["Hover", [STD[0], ["cruise", "Cruising"], ["mid", "Boosting"], ...STD.slice(2)], area, small],
  gates: ["Hover · gate options", [["gate-a", "A · Glass tube"], ["gate-b", "B · Neon hoop"], ["gate-c", "C · Laser"]], area, small],
};
if (R2) { G.hover[1] = STD; delete G.gates; }
if (R3) { G.goldrush[2] = `${area} · tiles 43, Normal, 80 rows deep (18 on screen)`; G.goldrush[3] = `${small} · tiles 42 (15 on screen)`; delete G.blockfall; }
const names = process.argv.slice(2).filter((a) => !a.startsWith("--")), browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const id of names.length ? names : Object.keys(G)) {
  const [title, frames, a, b] = G[id], dir = id === "gates" ? "hover" : id, fw = id === "gates" ? 390 : 270, img = (s, z) => { const png = join(OUT, dir, `${s}-${z}.png`), type = existsSync(png) ? "png" : "webp"; return `data:image/${type};base64,${readFileSync(png.replace(/png$/, type)).toString("base64")}`; };
  const row = (z, note, w) => `<h2>${z.replace("x", " × ")}<span>${note}</span></h2><div class="r">${frames.map(([s, l]) => `<figure><img src="${img(s, z)}" style="width:${w}px"><figcaption>${l}</figcaption></figure>`).join("")}</div>`;
  const page = await browser.newPage({ viewport: { width: frames.length * (fw + 18) + 62, height: 800 }, deviceScaleFactor: 2 });
  await page.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${FONT});font-weight:100 900;font-stretch:62% 125%}body{margin:0;padding:32px 40px 36px;background:#0b0d18;color:#fff;font-family:Archivo}h1{font-size:34px;font-weight:800;margin:0 0 6px}h2{font-size:18px;font-weight:700;margin:22px 0 12px}h2 span{font-weight:500;color:#aeb4d6;margin-left:14px}.r{display:flex;gap:18px;align-items:flex-start}figure{margin:0}img{display:block;border-radius:10px}figcaption{font-size:14px;font-weight:600;color:#d8dcf4;margin-top:8px}</style><h1>${title}${R3 ? " · round 3" : R2 ? " · round 2" : ""}</h1>${row("390x844", a, fw)}${row("375x667", b, (fw * 375) / 390)}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.screenshot({ path: join(OUT, dir, id === "gates" ? "gate-options-sheet.png" : `${id}-sheet.png`), fullPage: true }); await page.close(); console.log("sheet", id);
}
await browser.close();
