/**
 * The motif's place on a game tile, a mock-up for T1 (Joe's note, 4 Dec 2026): not the top-right corner but in the bottom
 * name row, a small logo just to the right of the game's name in its family colour, smaller than the plan's chip. The name
 * keeps its size; a long name ends in an ellipsis and the motif stays. Drawn at 104 px and the shelf card's 160 px, on the
 * dark and the light page. The six short-named tiles are the approved v5 renders; the four long names use today's tile art
 * (T1 re-renders every tile). A design tool, never imported by the app.
 *
 *   bun docs/design/game-motifs/tile-mockup/shots.ts      writes tiles-dark.png, tiles-light.png and mockup.html here
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

import { MOTIF_PARTS } from "../../../../src/design/game-motifs/motifs.data";
import { puzzleName } from "../../../../src/lib/duel/catalogue";
import { motifFamily } from "../../../../src/lib/gameFrame/motif";

const HERE = import.meta.dir;
const ROOT = join(HERE, "../../../..");
const BRIGHT: Record<string, string> = {
  word: "#4D8CFF", number: "#3DDC84", speed: "#FF8A3D", attention: "#FF6BD6", pattern: "#B26BFF", logic: "#2ED3B7",
  retro: "#36E2F5", action: "#FF4D4D", sports: "#4CC24A", cards: "#FF5C93", strategy: "#8E80FF",
};
const TILES: { type: string; img: string; stars: number }[] = [
  { type: "sudoku", img: "img/v5-sudoku.webp", stars: 2 },
  { type: "pool", img: "img/v5-pool.webp", stars: 1 },
  { type: "breaker", img: "img/v5-breaker.webp", stars: 3 },
  { type: "skyline", img: "img/v5-skyline.webp", stars: 0 },
  { type: "chain", img: "../../../../public/tiles/chain.webp", stars: 1 },
  { type: "mahjong", img: "../../../../public/tiles/mahjong.webp", stars: 2 },
  { type: "numpyramid", img: "../../../../public/tiles/numpyramid.webp", stars: 0 },
  { type: "tents", img: "../../../../public/tiles/tents.webp", stars: 3 },
];

const motif = (type: string) =>
  `<svg class="mo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${MOTIF_PARTS[type as keyof typeof MOTIF_PARTS]
    .map(([d, eo]) => (eo ? `<path fill-rule="evenodd" d="${d}"/>` : `<path d="${d}"/>`))
    .join("")}</svg>`;
const star = (on: boolean) => `<i class="${on ? "on" : ""}"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8Z"/></svg></i>`;
const tile = (t: (typeof TILES)[number], size: number) =>
  `<figure class="t" style="--s:${size}px;--cat:${BRIGHT[motifFamily(t.type)!]}">
    <img src="${t.img}" alt="">
    <span class="scrim"></span>
    <span class="st">${[0, 1, 2].map((i) => star(i < t.stars)).join("")}</span>
    <span class="row"><span class="nm">${puzzleName(t.type)}</span>${motif(t.type)}</span>
  </figure>`;

const html = (skin: "dark" | "light") => `<!doctype html><html><head><meta charset="utf-8">
<style>
@font-face{font-family:Archivo;src:url(../../../../public/fonts/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}
body{margin:0;padding:28px;font:500 14px/1.4 Archivo,sans-serif;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};color:${skin === "dark" ? "#EEF2FF" : "#0B1020"};width:1040px}
h1{font:800 22px/1.2 Archivo;font-stretch:110%;margin:0 0 4px}
p{margin:0 0 18px;color:${skin === "dark" ? "#B5C6DD" : "#4A5370"};max-width:880px}
h2{font:700 13px/1 Archivo;letter-spacing:.08em;text-transform:uppercase;color:${skin === "dark" ? "#8F9BBF" : "#6B7390"};margin:22px 0 10px}
.r{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}
.t{position:relative;margin:0;width:var(--s);height:var(--s);border-radius:calc(var(--s)*.16);overflow:hidden;background:#000;container-type:inline-size;box-shadow:0 4px 10px -3px rgba(${skin === "dark" ? "0,0,0,.65" : "20,28,60,.3"})}
.t::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.12)}
.t img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.scrim{position:absolute;inset:auto 0 0 0;height:42%;background:linear-gradient(180deg,rgba(4,6,12,0),rgba(4,6,12,.55) 45%,rgba(4,6,12,.86))}
/* The name row: the name at the v5 size, the motif just after it, smaller than the plan's 15cqw chip (7cqw, about the
   name's cap height), in the family colour; the name gives way first (ellipsis), the motif never does. */
.row{position:absolute;left:8.5cqw;right:8.5cqw;bottom:8cqw;display:flex;align-items:center;gap:2cqw;min-width:0}
.nm{flex:0 1 auto;min-width:0;font-family:Archivo;font-stretch:125%;font-weight:800;font-size:9.2cqw;line-height:1;letter-spacing:.01em;text-transform:uppercase;color:#F4F6FC;text-shadow:0 1px 8px rgba(0,0,0,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mo{flex:none;width:7cqw;height:7cqw;color:var(--cat);filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.st{position:absolute;left:8.5cqw;bottom:20.5cqw;display:flex;gap:1px}
.st i{display:block}.st svg{display:block;width:8cqw;height:8cqw;fill:rgba(238,242,255,.32)}.st i.on svg{fill:#E2C07A}
.cap{font-size:12px;margin-top:6px;color:${skin === "dark" ? "#8F9BBF" : "#6B7390"}}
</style></head><body>
<h1>The motif on a game tile (mock-up for T1, ${skin})</h1>
<p>Joe's note: the motif sits in the bottom name row, just to the right of the name, as a small logo in the family colour, not in the top-right corner. The name keeps its v5 size; a long name ends in an ellipsis and the motif stays. Short names on the v5 renders, long names on today's tile art.</p>
<h2>Card size, 160 px</h2>
<div class="r">${TILES.map((t) => tile(t, 160)).join("")}</div>
<h2>104 px (the Games grid on a phone)</h2>
<div class="r">${TILES.map((t) => tile(t, 104)).join("")}</div>
<h2>Close-up, 208 px</h2>
<div class="r">${[TILES[0]!, TILES[4]!, TILES[5]!].map((t) => tile(t, 208)).join("")}</div>
</body></html>`;

const browser = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", process.env.CHROMIUM_PATH].find((p): p is string => Boolean(p && existsSync(p))),
});
for (const skin of ["dark", "light"] as const) {
  const file = join(HERE, `mockup-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1096, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(HERE, `tiles-${skin}.png`), fullPage: true });
  await page.close();
}
await browser.close();
console.log("wrote tiles-dark.png, tiles-light.png", readFileSync(join(ROOT, "package.json")).length > 0 ? "" : "");
