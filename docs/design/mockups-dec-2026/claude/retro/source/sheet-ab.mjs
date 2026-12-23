/** Round 2's gate C / D sheet: the same moment of Hover drawn twice. (The earlier pairs are kept as pictures: `round-2/ab-sheet.webp` for the ship and the pickups, `round-2/hover/gate-ab-sheet.webp` for gates A and B.) node …/source/sheet-ab.mjs */
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), TWO = resolve(HERE, "../round-2"), FONT = readFileSync(resolve(HERE, "../../../../../..", "public/fonts/archivo-var-latin.woff2")).toString("base64");
const src = (p) => { const f = existsSync(`${p}.png`) ? `${p}.png` : `${p}.webp`; return `data:image/${f.split(".").pop()};base64,${readFileSync(f).toString("base64")}`; };
const P = [["hover", "Hover · the gates", [["C", "Glass tube", "mid-tube-gate"], ["D", "Today's live gate", "mid-live-gate"]]]];
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), p = await browser.newPage({ viewport: { width: 884, height: 800 }, deviceScaleFactor: 2 });
await p.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${FONT});font-weight:100 900;font-stretch:62% 125%}body{margin:0;padding:34px 40px 38px;background:#0b0d18;color:#fff;font-family:Archivo;display:flex;gap:60px}h2{font-size:27px;font-weight:800;margin:0 0 4px}p{font-size:15px;color:#aeb4d6;margin:0 0 18px}.r{display:flex;gap:24px}img{display:block;width:390px;border-radius:10px}.k{font-size:19px;font-weight:700;margin-bottom:10px;display:flex;gap:12px;align-items:baseline}.k b{font-size:30px;color:#ffd23a}</style>${P.map(([id, t, L]) => `<section><h2>${t}</h2><p>390 × 844 phone · play area 390 × 792 px</p><div class="r">${L.map(([l, n, s]) => `<div><div class="k"><b>${l}</b>${n}</div><img src="${src(join(TWO, id, `${s}-390x844`))}"></div>`).join("")}</div></section>`).join("")}`);
await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: join(TWO, "hover", "gate-cd-sheet.png"), fullPage: true }); await browser.close();
