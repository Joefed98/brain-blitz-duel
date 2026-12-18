// One contact sheet per game: the nine pictures at 390×844 on the top row and at 375×667 under it, each with its caption
// (from the page's "// captions:" header). Writes screenshots/new-games-dec-2026/<id>-sheet.png.
//
//   node docs/mockups/new-games-dec-2026/src/sheet.mjs [id…]
import { createRequire } from "node:module";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, STATES, STATE_NAMES } from "./games.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "../../../../screenshots/new-games-dec-2026");
const want = process.argv.slice(2);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
const SCALE = 0.62; // CSS px per picture px at 1×: 390 → 242
const GAP = 14;
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const g of GAMES) {
  if (want.length && !want.includes(g.id)) continue;
  const dir = join(OUT, g.id);
  if (!existsSync(join(dir, `${g.id}-start-390x844.png`))) { console.log(`${g.id}: no pictures yet`); continue; }
  const src = readFileSync(join(SRC, "pages", g.id + ".js"), "utf8");
  const caps = JSON.parse((src.match(/^\/\/ captions: (.*)$/m) || [, "{}"])[1]);
  const img = (st, w, h) => `data:image/png;base64,${readFileSync(join(dir, `${g.id}-${st}-${w}x${h}.png`)).toString("base64")}`;
  const row = (w, h, label) => `<div class="lab">${label}</div><div class="row">${STATES.map((st, i) => `${st === "easy" ? '<div class="div"></div>' : ""}<figure><div class="t ${i >= STATES.indexOf("easy") ? "lv" : ""}">${STATE_NAMES[st]}</div><img src="${img(st, w, h)}" width="${Math.round(w * SCALE)}" height="${Math.round(h * SCALE)}"><figcaption>${esc(caps[st] || "")}</figcaption></figure>`).join("")}</div>`;
  const W = STATES.length * (Math.round(390 * SCALE) + GAP) + GAP + 20;
  const html = `<style>
  body{margin:0;background:#06080f;color:#eef2ff;font-family:"Archivo",system-ui,sans-serif;padding:22px ${GAP}px 24px}
  h1{margin:0 0 2px;font-size:34px;font-weight:800}h1 small{font-size:16px;font-weight:600;color:#8f9bbf;margin-left:12px}
  p.g{margin:0 0 14px;font-size:16px;color:#b5c6dd}
  .lab{font-size:14px;font-weight:700;color:#8f9bbf;letter-spacing:1px;margin:10px 0 6px}
  .row{display:flex;gap:${GAP}px;align-items:flex-start}.div{width:1px;align-self:stretch;background:#e2c07a55;margin:0 4px}
  figure{margin:0}.t{font-size:15px;font-weight:800;text-align:center;margin-bottom:5px;color:#b5c6dd;text-transform:uppercase;letter-spacing:.6px}.t.lv{color:#e2c07a}
  img{display:block;border-radius:14px}figcaption{margin-top:6px;font-size:13px;line-height:16px;font-weight:600;color:#b5c6dd;width:${Math.round(390 * SCALE)}px}
  </style><h1>${esc(g.name)}<small>${esc(g.kind)}</small></h1><p class="g">${esc(g.goal)}</p>${row(390, 844, "390 × 844")}${row(375, 667, "375 × 667")}`;
  const pg = await browser.newPage({ viewport: { width: W, height: 200 }, deviceScaleFactor: 1 });
  await pg.setContent(html);
  await pg.waitForTimeout(300);
  const buf = await pg.screenshot({ fullPage: true });
  writeFileSync(join(OUT, `${g.id}-sheet.png`), buf);
  await pg.close();
  console.log(`${g.id}-sheet.png`);
}
await browser.close();
