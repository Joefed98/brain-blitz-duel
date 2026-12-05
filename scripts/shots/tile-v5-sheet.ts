/**
 * The v5 tile contact sheet (stage 12 T1; a design tool, not a check): every listed game's tile image
 * (public/tiles/<type>.webp) in the live tile frame at 160 px (the card) and 104 px (the Games grid on a phone),
 * dark and light, with today's image beside it when `--before=<dir>` holds the older files.
 *
 *   bun scripts/shots/tile-v5-sheet.ts [types…] [--before=<dir>] [--out=<dir>] [--name=tiles-v5]   writes <out>/<name>-{dark,light}.webp
 *
 * No types: every game in a puzzle category. The frame here is a copy of GameTile's card CSS for judging the art, with
 * the card's own name fit (TILE_NAME_STEPS, TILE_NAME_BREAKS, the 10 px floor); the app's own frame is GameTile
 * (src/design/components/GameTile.tsx). It prints each name's fit and the gap between the art's fade and the band.
 */
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { MOTIF_PARTS } from "../../src/design/game-motifs/motifs.data";
import { TILE_NAME_BREAKS, TILE_NAME_STEPS } from "../../src/design/components/GameTile";
import { ACTIVE_PUZZLE_TYPES, puzzleDef, puzzleName } from "../../src/lib/duel/catalogue";
import { CONTENT_END } from "./tile-scenes/v5";
import { motifFamily } from "../../src/lib/gameFrame/motif";

const args = process.argv.slice(2);
const OUT = resolve(args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/tiles-v5");
const BEFORE = args.find((a) => a.startsWith("--before="))?.slice(9) ?? null;
const NAME = args.find((a) => a.startsWith("--name="))?.slice(7) ?? "tiles-v5";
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
const named = (name: string) =>
  name
    .split(/(\s+)/)
    .map((w) => {
      const at = TILE_NAME_BREAKS[w];
      if (!at) return w;
      const [a, b] = at.split("|");
      return `${a}<span class="hy"></span><wbr>${b}`;
    })
    .join("");
const tile = (type: string, src: string, size: number) =>
  `<figure class="t" data-type="${type}" style="--s:${size}px;--fam:${BRIGHT[motifFamily(type) ?? "word"]}"><img src="${src}" alt=""><span class="scrim"></span>
   <span class="foot"><span class="st"><i class="on"></i><i></i><i></i></span><span class="nm" data-lines="1">${named(puzzleName(type))}<span class="ms">\u2060${motif(type)}</span></span></span></figure>`;
const tileFade = /--jz-tile-fade:\s*([^;]+);/.exec(readFileSync("src/design/tokens.css", "utf8"))![1]!;

const html = (skin: "dark" | "light") => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(${img === undefined ? "" : "file://" + resolve("public/fonts/archivo-var-latin.woff2")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}
body{margin:0;padding:20px;width:1180px;font:600 12px Archivo,sans-serif;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};color:${skin === "dark" ? "#B5C6DD" : "#4A5370"}}
.g{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.c{display:flex;gap:10px;align-items:flex-end}
.t{position:relative;margin:0;width:var(--s);height:var(--s);border-radius:calc(var(--s)*.16);overflow:hidden;background:#000;container-type:inline-size;flex:none;box-shadow:0 4px 10px -3px rgba(${skin === "dark" ? "0,0,0,.65" : "20,28,60,.3"})}
.t::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.14)}
.t img{position:absolute;inset:0;width:100%;height:100%}
.scrim{position:absolute;inset:auto 0 0 0;height:60%;background:${tileFade}}
.foot{position:absolute;left:7cqw;right:7cqw;bottom:7.5cqw;display:flex;flex-direction:column;align-items:flex-start;gap:2.5cqw}
.nm{max-width:100%;font-family:Archivo;font-stretch:var(--st,125%);font-weight:800;font-size:max(10px,calc(9.2cqw * var(--sc,1)));line-height:1.06;letter-spacing:.01em;text-transform:uppercase;color:#F4F6FC;text-shadow:0 1px 8px rgba(0,0,0,.55);white-space:nowrap}
.nm:not([data-lines="1"]){white-space:normal;text-wrap:balance}
.hy[data-on]::after{content:"-"}
.ms{white-space:nowrap}
.mo{display:inline-block;width:max(8px,7cqw);height:max(8px,7cqw);margin-left:.3em;vertical-align:-.04em;color:var(--fam);filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.st{display:flex;gap:1px}.st i{width:max(9px,7.5cqw);height:max(9px,7.5cqw);clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);background:rgba(238,242,255,.32)}.st i.on{background:#E2C07A}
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
  const file = join(OUT, `${NAME}-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1220, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  // The card's own fit (GameTile's TileName), then a report: each name's lines and size, and the band's clearance.
  const report = await page.evaluate(
    ({ steps, artEnd }) => {
      const out: string[] = [];
      for (const fig of document.querySelectorAll<HTMLElement>(".t")) {
        const el = fig.querySelector<HTMLElement>(".nm")!;
        const fits = (lines: number) => {
          if (lines === 1) {
            const r = document.createRange();
            r.selectNodeContents(el);
            return r.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5;
          }
          const lh = parseFloat(getComputedStyle(el).lineHeight) || 0;
          return el.scrollWidth <= el.clientWidth + 0.5 && el.scrollHeight <= lh * lines + 1;
        };
        let ok = false;
        for (const [lines, scale, stretch] of steps) {
          el.dataset["lines"] = String(lines);
          el.style.setProperty("--sc", String(scale));
          if (stretch) el.style.setProperty("--st", `${stretch}%`);
          else el.style.removeProperty("--st");
          for (const hy of el.querySelectorAll<HTMLElement>(".hy")) {
            delete hy.dataset["on"];
            const next = hy.nextSibling?.nextSibling;
            if (!next || !next.textContent) continue;
            const r = document.createRange();
            r.setStart(next, 0);
            r.setEnd(next, 1);
            if (r.getBoundingClientRect().top > hy.getBoundingClientRect().top + 2) hy.dataset["on"] = "";
          }
          if (fits(lines)) {
            ok = true;
            break;
          }
        }
        const box = fig.getBoundingClientRect();
        const size = box.width;
        const foot = fig.querySelector(".foot")!.getBoundingClientRect();
        const clear = foot.top - box.top - (artEnd / 104) * size;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (fig.closest(".c")) out.push(`${fig.dataset["type"]} ${size}px: ${el.dataset["lines"]} line(s) at ${px.toFixed(1)}px${el.style.getPropertyValue("--st") ? ` wdth ${el.style.getPropertyValue("--st")}` : ""}${ok ? "" : ` DOES NOT FIT (${el.scrollWidth}/${el.clientWidth} wide, ${el.scrollHeight} tall)`}; band clear of the art by ${clear.toFixed(1)}px`);
      }
      return out;
    },
    { steps: TILE_NAME_STEPS as unknown as [number, number, number?][], artEnd: CONTENT_END },
  );
  if (skin === "dark") console.log(report.join("\n"));
  // WebP (the PNG of 51 tiles at 2× is about 10 MB).
  const shot = await loadImage(await page.screenshot({ fullPage: true }));
  const canvas = createCanvas(shot.width, shot.height);
  canvas.getContext("2d").drawImage(shot, 0, 0);
  writeFileSync(join(OUT, `${NAME}-${skin}.webp`), await canvas.encode("webp", 82));
  await page.close();
  if (!process.env["KEEP_HTML"]) unlinkSync(file);
}
await browser.close();
console.log(`wrote ${join(OUT, `${NAME}-dark.webp`)} and ${NAME}-light.webp (${types.length} games)`);
