/**
 * The motif contact sheet: every active game's motif at 48 and 16 px in its family colour, grouped by family, on the dark
 * page (the bright colours) and the light page (the deeper inks, --jz-motif-<family>). A design tool, never imported by the app.
 *
 *   bun docs/design/game-motifs/sheet.ts      writes sheet-dark.png and sheet-light.png here
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { MOTIF_PARTS } from "../../../src/design/game-motifs/motifs.data";
import { ACTIVE_PUZZLE_TYPES, puzzleName } from "../../../src/lib/duel/catalogue";
import { MOTIF_FAMILIES, motifFamily } from "../../../src/lib/gameFrame/motif";

const HERE = import.meta.dir;
const tokens = readFileSync(join(HERE, "../../../src/design/tokens.css"), "utf8");
const lightBlock = /:root\[data-theme="light"\] \{([\s\S]*?)\n\}/.exec(tokens)![1]!;
const val = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim();
const BRIGHT: Record<string, string> = {};
for (const f of MOTIF_FAMILIES) {
  const src = ["retro", "action", "sports", "cards", "strategy"].includes(f) ? `--group-${f}` : `--category-${f}`;
  let v = val(tokens, src)!;
  if (v.startsWith("var(")) v = val(tokens, v.slice(4, -1))!;
  BRIGHT[f] = v;
}
const svg = (t: string, px: number) =>
  `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="currentColor">${MOTIF_PARTS[t as keyof typeof MOTIF_PARTS]
    .map(([d, eo]) => (eo ? `<path fill-rule="evenodd" d="${d}"/>` : `<path d="${d}"/>`))
    .join("")}</svg>`;
const html = (skin: "dark" | "light") => {
  const fams = MOTIF_FAMILIES.map((f) => {
    const colour = skin === "dark" ? BRIGHT[f] : val(lightBlock, `--jz-motif-${f}`)!;
    const games = ACTIVE_PUZZLE_TYPES.filter((t) => motifFamily(t) === f);
    return `<section><h2 style="color:${colour}">${f} · ${games.length}</h2><div class="g">${games
      .map((t) => `<div class="c" style="color:${colour}">${svg(t, 48)}<span class="s">${svg(t, 16)}</span><b>${puzzleName(t)}</b></div>`)
      .join("")}</div></section>`;
  }).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(../../../public/fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}
body{margin:0;padding:24px;width:1120px;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};font:600 11px/1.2 Archivo,sans-serif;color:${skin === "dark" ? "#B5C6DD" : "#4A5370"}}
h1{font:800 22px/1.2 Archivo;margin:0 0 12px;color:${skin === "dark" ? "#EEF2FF" : "#0B1020"}}
h2{font:800 13px/1 Archivo;letter-spacing:.08em;text-transform:uppercase;margin:16px 0 8px}
.g{display:flex;flex-wrap:wrap;gap:8px}
.c{width:96px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px;border-radius:12px;background:${skin === "dark" ? "#090D1A" : "#FFFFFF"}}
.c b{font-weight:600;color:${skin === "dark" ? "#B5C6DD" : "#4A5370"};text-align:center}
</style></head><body><h1>Game motifs, ${ACTIVE_PUZZLE_TYPES.length} active games (${skin}; 48 px and 16 px)</h1>${fams}</body></html>`;
};
const browser = await chromium.launch({ executablePath: ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", process.env.CHROMIUM_PATH].find((p): p is string => Boolean(p && existsSync(p))) });
for (const skin of ["dark", "light"] as const) {
  const file = join(HERE, `sheet-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1168, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(HERE, `sheet-${skin}.png`), fullPage: true });
  await page.close();
}
await browser.close();
console.log("wrote sheet-dark.png and sheet-light.png");
