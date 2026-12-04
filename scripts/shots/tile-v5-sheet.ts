/**
 * The v5 tile contact sheet (stage 12 T1; a design tool, not a check): every listed game's tile image
 * (public/tiles/<type>.webp) in the live tile frame at 160 px (the card) and 104 px (the Games grid on a phone),
 * dark and light, with today's image beside it when `--before=<dir>` holds the older files.
 *
 *   bun scripts/shots/tile-v5-sheet.ts [types…] [--before=<dir>] [--out=<dir>]     writes <out>/tiles-v5-{dark,light}.webp
 *
 * No types: every game in a puzzle category. The frame here is a copy of GameTile's card CSS for judging the art;
 * the app's own frame is GameTile (src/design/components/GameTile.tsx).
 */
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { MOTIF_PARTS } from "../../src/design/game-motifs/motifs.data";
import { ACTIVE_PUZZLE_TYPES, puzzleDef, puzzleName } from "../../src/lib/duel/catalogue";
import { motifFamily } from "../../src/lib/gameFrame/motif";

const args = process.argv.slice(2);
const OUT = resolve(args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/tiles-v5");
const BEFORE = args.find((a) => a.startsWith("--before="))?.slice(9) ?? null;
const listed = args.filter((a) => !a.startsWith("--"));
const types = listed.length ? listed : ACTIVE_PUZZLE_TYPES.filter((t) => puzzleDef(t).category !== "arcade");
const BRIGHT: Record<string, string> = {
  word: "#4D8CFF", number: "#3DDC84", speed: "#FF8A3D", attention: "#FF6BD6", pattern: "#B26BFF", logic: "#2ED3B7",
  retro: "#36E2F5", action: "#FF4D4D", sports: "#4CC24A", cards: "#FF5C93", strategy: "#8E80FF",
};
const motif = (type: string) =>
  `<svg class="mo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${(MOTIF_PARTS[type as keyof typeof MOTIF_PARTS] ?? [])
    .map(([d, eo]) => (eo ? `<path fill-rule="evenodd" d="${d}"/>` : `<path d="${d}"/>`))
    .join("")}</svg>`;
const img = (file: string) => `data:image/webp;base64,${readFileSync(file).toString("base64")}`;
const tile = (type: string, src: string, size: number) =>
  `<figure class="t" style="--s:${size}px;--fam:${BRIGHT[motifFamily(type) ?? "word"]}"><img src="${src}" alt=""><span class="scrim"></span>
   <span class="foot"><span class="st"><i class="on"></i><i></i><i></i></span><span class="nm">${puzzleName(type)}${motif(type)}</span></span></figure>`;

const html = (skin: "dark" | "light") => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(${img === undefined ? "" : "file://" + resolve("public/fonts/archivo-var-latin.woff2")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}
body{margin:0;padding:20px;width:1180px;font:600 12px Archivo,sans-serif;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};color:${skin === "dark" ? "#B5C6DD" : "#4A5370"}}
.g{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.c{display:flex;gap:10px;align-items:flex-end}
.t{position:relative;margin:0;width:var(--s);height:var(--s);border-radius:calc(var(--s)*.16);overflow:hidden;background:#000;container-type:inline-size;flex:none;box-shadow:0 4px 10px -3px rgba(${skin === "dark" ? "0,0,0,.65" : "20,28,60,.3"})}
.t::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.14)}
.t img{position:absolute;inset:0;width:100%;height:100%}
.scrim{position:absolute;inset:auto 0 0 0;height:46%;background:linear-gradient(180deg,rgba(4,6,12,0),rgba(4,6,12,.55) 45%,rgba(4,6,12,.86))}
.foot{position:absolute;left:8.5cqw;right:8.5cqw;bottom:7.5cqw;display:flex;flex-direction:column;gap:2cqw}
.nm{font-family:Archivo;font-stretch:125%;font-weight:800;font-size:9.2cqw;line-height:1.05;text-transform:uppercase;color:#F4F6FC;text-shadow:0 1px 8px rgba(0,0,0,.55);text-wrap:balance}
.mo{display:inline-block;width:7cqw;height:7cqw;margin-left:2cqw;vertical-align:-.05em;color:var(--fam);filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.st{display:flex;gap:1px}.st i{width:7cqw;height:7cqw;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);background:rgba(238,242,255,.32)}.st i.on{background:#E2C07A}
.old{width:104px;height:104px;border-radius:16px;flex:none}
b{display:block;margin-top:4px;font-weight:600}
</style></head><body><div class="g">${types
  .map((t) => {
    const now = img(join("public/tiles", `${t}.webp`));
    const old = BEFORE && existsSync(join(BEFORE, `${t}.webp`)) ? `<img class="old" src="${img(join(BEFORE, `${t}.webp`))}" alt="">` : "";
    return `<div><div class="c">${old}${tile(t, now, 160)}${tile(t, now, 104)}</div><b>${t}</b></div>`;
  })
  .join("")}</div></body></html>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", process.env.CHROMIUM_PATH].find((p): p is string => Boolean(p && existsSync(p))) });
for (const skin of ["dark", "light"] as const) {
  const file = join(OUT, `tiles-v5-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1220, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  // WebP (the PNG of 51 tiles at 2× is about 10 MB).
  const shot = await loadImage(await page.screenshot({ fullPage: true }));
  const canvas = createCanvas(shot.width, shot.height);
  canvas.getContext("2d").drawImage(shot, 0, 0);
  writeFileSync(join(OUT, `tiles-v5-${skin}.webp`), await canvas.encode("webp", 82));
  await page.close();
  unlinkSync(file);
}
await browser.close();
console.log(`wrote ${join(OUT, "tiles-v5-dark.webp")} and tiles-v5-light.webp (${types.length} games)`);
