/**
 * Before and after for the 16 motifs redrawn on Joe's review of #579 (4 Dec 2026): each game's first drawing (commit 515f5f2c)
 * beside its redraw, at 48 and 16 px, on the dark page (the bright colours) and the light page (the deeper inks). A design tool,
 * never imported by the app.
 *
 *   bun docs/design/game-motifs/before-after.ts      writes before-after-dark.png and before-after-light.png here
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { puzzleName } from "../../../src/lib/duel/catalogue";
import { motifFamily } from "../../../src/lib/gameFrame/motif";

const HERE = import.meta.dir;
const BEFORE = "515f5f2c";
export const REDRAWN = ["tilt", "pool", "homerun", "flip", "spotdiff", "pairmatch", "pyramid", "mahjong", "strikeout", "freekick", "rally", "unblock", "blockparty", "shikaku", "sudoku", "codeword"];
const tokens = readFileSync(join(HERE, "../../../src/design/tokens.css"), "utf8");
const lightBlock = /:root\[data-theme="light"\] \{([\s\S]*?)\n\}/.exec(tokens)![1]!;
const val = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim();
function colour(type: string, skin: "dark" | "light"): string {
  const f = motifFamily(type)!;
  if (skin === "light") return val(lightBlock, `--jz-motif-${f}`)!;
  let v = val(tokens, ["retro", "action", "sports", "cards", "strategy"].includes(f) ? `--group-${f}` : `--category-${f}`)!;
  if (v.startsWith("var(")) v = val(tokens, v.slice(4, -1))!;
  return v;
}
const sized = (src: string, px: number) => src.trim().replace(/<svg [^>]*?viewBox/, `<svg width="${px}" height="${px}" viewBox`);
const old = (t: string) => execFileSync("git", ["show", `${BEFORE}:docs/design/game-motifs/svg/${t}.svg`], { encoding: "utf8" });
const now = (t: string) => readFileSync(join(HERE, "svg", `${t}.svg`), "utf8");
const pair = (src: string) => `<span class="m">${sized(src, 48)}${sized(src, 16)}</span>`;

const html = (skin: "dark" | "light") => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(../../../public/fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}
body{margin:0;padding:24px;width:1040px;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};font:600 12px/1.2 Archivo,sans-serif;color:${skin === "dark" ? "#B5C6DD" : "#4A5370"}}
h1{font:800 20px/1.2 Archivo;margin:0 0 4px;color:${skin === "dark" ? "#EEF2FF" : "#0B1020"}}
p{margin:0 0 14px}
.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.c{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:12px;background:${skin === "dark" ? "#090D1A" : "#FFFFFF"}}
.r{display:flex;align-items:center;justify-content:space-between}
.m{display:flex;align-items:flex-end;gap:6px}
.a{opacity:.55;font-size:16px}
b{font-weight:700;color:${skin === "dark" ? "#EEF2FF" : "#0B1020"}}
</style></head><body><h1>The 16 redrawn motifs, before → after (${skin})</h1><p>Each at 48 px and 16 px, in its family colour. Before: commit ${BEFORE}.</p>
<div class="g">${REDRAWN.map((t) => `<div class="c" style="color:${colour(t, skin)}"><b>${puzzleName(t)}</b><div class="r">${pair(old(t))}<span class="a">→</span>${pair(now(t))}</div></div>`).join("")}</div></body></html>`;

const browser = await chromium.launch({ executablePath: ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", process.env.CHROMIUM_PATH].find((p): p is string => Boolean(p && existsSync(p))) });
for (const skin of ["dark", "light"] as const) {
  const file = join(HERE, `before-after-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1088, height: 400 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(HERE, `before-after-${skin}.png`), fullPage: true });
  await page.close();
  unlinkSync(file);
}
await browser.close();
console.log("wrote before-after-dark.png and before-after-light.png");
