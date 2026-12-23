/** The design review's fixes: each game's mid-play, current beside fixed, at both phone sizes. node …/source/sheet-fix.mjs */
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), RETRO = resolve(HERE, ".."), FONT = readFileSync(resolve(HERE, "../../../../../..", "public/fonts/archivo-var-latin.woff2")).toString("base64");
const src = (p) => { const f = existsSync(`${p}.png`) ? `${p}.png` : `${p}.webp`; return `data:image/${f.split(".").pop()};base64,${readFileSync(f).toString("base64")}`; };
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const [id, name] of [["goldrush", "Gold Rush"], ["touchdown", "Touchdown"]]) {
  const p = await browser.newPage({ viewport: { width: 1738, height: 800 }, deviceScaleFactor: 2 });
  await p.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${FONT});font-weight:100 900;font-stretch:62% 125%}body{margin:0;padding:34px 40px 38px;background:#0b0d18;color:#fff;font-family:Archivo}h1{font-size:30px;font-weight:800;margin:0 0 20px}h2{font-size:19px;font-weight:700;margin:0 0 14px}h2 span{color:#aeb4d6;font-weight:500;margin-left:10px;font-size:16px}.s{display:flex;gap:56px}.r{display:flex;gap:24px}img{display:block;border-radius:10px;margin-bottom:10px}b{font-size:16px}</style><h1>${name} · design review fixes</h1><div class="s">${[[390, 844], [375, 667]].map(([w, h]) => `<section><h2>${w} × ${h}<span>Play area ${w} × ${h - 52} px</span></h2><div class="r">${[["round-3", "Current"], ["review-fix", "Fixed"]].map(([d, t]) => `<div><img style="width:${w}px" src="${src(join(RETRO, d, id, `mid-${w}x${h}`))}"><b>${t}</b></div>`).join("")}</div></section>`).join("")}</div>`);
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: join(RETRO, "review-fix", id, `${id}-sheet.png`), fullPage: true }); await p.close();
}
await browser.close();
