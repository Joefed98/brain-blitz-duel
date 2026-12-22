/** One sheet per game from the finished pictures: bun docs/design/mockups-dec-2026/claude/strategy/src/sheet.ts <today dir> [game…] */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { SHEETS } from "./sheets.data";

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [today, ...only] = process.argv.slice(2);
const font = resolve(HERE, "../../../../..", "public/fonts/archivo-var-latin.woff2");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const pic = (p: string, type: string) =>
  `data:image/${type};base64,${readFileSync(p).toString("base64")}`;
const FRAMES = [
  ["start", "Start"],
  ["mid", "Mid-play"],
  ["win-1", "Win, beginning"],
  ["win-2", "Win, peak"],
  ["win-3", "Win, end"],
  ["loss-1", "Loss, beginning"],
  ["loss-2", "Loss, peak"],
  ["loss-3", "Loss, end"],
] as const;
const face = readFileSync(font).toString("base64");
await Promise.all(
  Object.entries(SHEETS)
    .filter(([id]) => !only.length || only.includes(id))
    .map(async ([id, s]) => {
      const card = (src: string, cap: string, w: number) =>
        `<figure style="width:${w}px"><img src="${src}"><figcaption>${cap}</figcaption></figure>`;
      const row = (size: string, w: number, first: string, extra = "") =>
        `<div class="row">${first}${FRAMES.map(([f, cap]) => card(pic(`${HERE}/${id}/${f}-${size}.webp`, "webp"), cap, w)).join("")}${extra}</div>`;
      const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px 40px;width:max-content}
h1{font-size:46px;font-weight:800;letter-spacing:-.01em}.what{font-size:23px;line-height:1.4;font-weight:500;color:#D5DCF5;margin:10px 0 0;max-width:2000px}
h2{font-size:22px;font-weight:700;margin:32px 0 14px;color:#F2C96B}h2 span{color:#AEB9DC;font-weight:500}
.row{display:flex;gap:18px;align-items:flex-start}figure img{width:100%;display:block;border-radius:14px}figcaption{font-size:18px;font-weight:600;color:#C5CEEC;margin-top:10px}.today{margin-right:22px}.today figcaption{color:#F2C96B}</style>
<h1>${s.name}</h1><p class="what">${s.what}</p>
<h2>390 × 844 <span>Play area ${s.play[0]}</span></h2>${row("390x844", 300, `<div class="today">${card(pic(`${today}/${id}-390x844-play-after.png`, "png"), "Today", 300)}</div>`, s.extra ? card(pic(`${HERE}/${id}/${s.extra[0]}-390x844.webp`, "webp"), s.extra[1], 300) : "")}
<h2>375 × 667 <span>Play area ${s.play[1]}</span></h2>${row("375x667", 300, `<div class="today" style="width:300px"></div>`)}`;
      const page = await browser.newPage({
        deviceScaleFactor: 1.5,
        viewport: { width: 1200, height: 800 },
      });
      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await (await page.$("body"))!.screenshot({
        path: `${HERE}/${id}/sheet.jpg`,
        type: "jpeg",
        quality: 90,
      });
      console.log(`sheet ${id}`);
    }),
);
await browser.close();
