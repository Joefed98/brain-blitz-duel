/**
 * The v5 tile comparison (stage 12 T1 review, 4 Dec 2026; a design tool, not a check): each listed game three ways
 * side by side, at 160 px (the card) and 104 px (the Games grid on a phone), on a dark and a light page:
 *   A  the first T1 look (902d26e9): its images, fade, 8.5 % inset and name steps;
 *   B  today's (161625fe): public/tiles, the live frame's fade and name fit;
 *   C  the middle way: the picture down to just above the name, fading into a taller dark gradient band; today's
 *      name fit. Its images come from `TILE_V5_VARIANT=c TILE_V5_OUT=<dir> bun scripts/shots/tile-scenes.ts <types…>`.
 *
 *   bun scripts/shots/tile-v5-compare.ts --a=<dir> --c=<dir> [--out=<dir>] [types…]   writes <out>/tiles-v5-compare-{dark,light}.webp
 */
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { MOTIF_PARTS } from "../../src/design/game-motifs/motifs.data";
import { TILE_NAME_BREAKS, TILE_NAME_STEPS } from "../../src/design/components/GameTile";
import { puzzleName } from "../../src/lib/duel/catalogue";
import { motifFamily } from "../../src/lib/gameFrame/motif";

const args = process.argv.slice(2);
const flag = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? null;
const OUT = resolve(flag("out") ?? "docs/design/tiles-v5");
const A_DIR = flag("a")!;
const C_DIR = flag("c")!;
const listed = args.filter((a) => !a.startsWith("--"));
const types = listed.length ? listed : ["wordsmith", "balance", "sudoku", "tubes", "wordsearch", "checkout", "measure", "bridges"];
const BRIGHT: Record<string, string> = {
  word: "#4D8CFF", number: "#3DDC84", speed: "#FF8A3D", attention: "#FF6BD6", pattern: "#B26BFF", logic: "#2ED3B7",
};
/** 902d26e9's name steps (three lines allowed, no 10 px floor). */
const A_STEPS = [[1, 1], [1, 0.92], [1, 0.86], [1, 0.8], [2, 0.92], [2, 0.84], [2, 0.76], [2, 0.68], [2, 0.6], [3, 0.6]];
const FRAMES = {
  a: { fade: "linear-gradient(180deg, rgb(4 6 12 / 0), rgb(4 6 12 / 0.55) 45%, rgb(4 6 12 / 0.86))", h: "46%", inset: "8.5cqw", floor: "0px", steps: A_STEPS },
  b: { fade: /--jz-tile-fade:\s*([^;]+);/.exec(readFileSync("src/design/tokens.css", "utf8"))![1]!, h: "46%", inset: "7cqw", floor: "10px", steps: TILE_NAME_STEPS },
  // C: a taller band the picture fades into (no hard stop).
  c: { fade: "linear-gradient(180deg, rgb(4 6 12 / 0), rgb(4 6 12 / 0.45) 30%, rgb(4 6 12 / 0.82) 62%, rgb(4 6 12 / 0.94))", h: "60%", inset: "7cqw", floor: "10px", steps: TILE_NAME_STEPS },
} as const;
const LABELS = { a: "A · earlier (902d26e9)", b: "B · today (161625fe)", c: "C · middle way" };

const motif = (type: string) =>
  `<svg class="mo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${(MOTIF_PARTS[type as keyof typeof MOTIF_PARTS] ?? [])
    .map(([d, eo]) => (eo ? `<path fill-rule="evenodd" d="${d}"/>` : `<path d="${d}"/>`))
    .join("")}</svg>`;
const img = (file: string) => `data:image/webp;base64,${readFileSync(file).toString("base64")}`;
const named = (name: string, breaks: boolean) =>
  name
    .split(/(\s+)/)
    .map((w) => {
      const at = breaks ? TILE_NAME_BREAKS[w] : undefined;
      if (!at) return w;
      const [x, y] = at.split("|");
      return `${x}<span class="hy"></span><wbr>${y}`;
    })
    .join("");
const tile = (type: string, v: keyof typeof FRAMES, size: number) => {
  const f = FRAMES[v];
  const src = img(join(v === "a" ? A_DIR : v === "b" ? "public/tiles" : C_DIR, `${type}.webp`));
  return `<figure class="t" data-type="${type}" data-v="${v}" data-steps='${JSON.stringify(f.steps)}' style="--s:${size}px;--fam:${BRIGHT[motifFamily(type) ?? "word"]};--fade:${f.fade};--fh:${f.h};--in:${f.inset};--floor:${f.floor}"><img src="${src}" alt=""><span class="scrim"></span>
   <span class="foot"><span class="st"><i class="on"></i><i></i><i></i></span><span class="nm" data-lines="1">${named(puzzleName(type), v !== "a")}<span class="ms">⁠${motif(type)}</span></span></span></figure>`;
};

const html = (skin: "dark" | "light") => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(file://${resolve("public/fonts/archivo-var-latin.woff2")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}
body{margin:0;padding:20px;width:1040px;font:600 13px Archivo,sans-serif;background:${skin === "dark" ? "#04060C" : "#F3F4F8"};color:${skin === "dark" ? "#B5C6DD" : "#4A5370"}}
.r{display:grid;grid-template-columns:110px repeat(3,1fr);gap:16px;align-items:end;margin-bottom:14px}
.h{font-weight:800;font-size:14px;color:${skin === "dark" ? "#F4F6FC" : "#14182A"}}
.c{display:flex;gap:8px;align-items:flex-end}
.t{position:relative;margin:0;width:var(--s);height:var(--s);border-radius:calc(var(--s)*.16);overflow:hidden;background:#000;container-type:inline-size;flex:none;box-shadow:0 4px 10px -3px rgba(${skin === "dark" ? "0,0,0,.65" : "20,28,60,.3"})}
.t::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.14)}
.t img{position:absolute;inset:0;width:100%;height:100%}
.scrim{position:absolute;inset:auto 0 0 0;height:var(--fh);background:var(--fade)}
.foot{position:absolute;left:var(--in);right:var(--in);bottom:7.5cqw;display:flex;flex-direction:column;align-items:flex-start;gap:2.5cqw}
.nm{max-width:100%;font-family:Archivo;font-stretch:var(--st,125%);font-weight:800;font-size:max(var(--floor),calc(9.2cqw * var(--sc,1)));line-height:1.06;letter-spacing:.01em;text-transform:uppercase;color:#F4F6FC;text-shadow:0 1px 8px rgba(0,0,0,.55);white-space:nowrap}
.nm:not([data-lines="1"]){white-space:normal;text-wrap:balance}
.hy[data-on]::after{content:"-"}
.ms{white-space:nowrap}
.mo{display:inline-block;width:max(8px,7cqw);height:max(8px,7cqw);margin-left:.3em;vertical-align:-.04em;color:var(--fam);filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.st{display:flex;gap:1px}.st i{width:max(9px,7.5cqw);height:max(9px,7.5cqw);clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);background:rgba(238,242,255,.32)}.st i.on{background:#E2C07A}
</style></head><body>
<div class="r"><span></span>${(["a", "b", "c"] as const).map((v) => `<span class="h">${LABELS[v]}</span>`).join("")}</div>
${types
  .map((t) => `<div class="r"><span class="h">${puzzleName(t)}</span>${(["a", "b", "c"] as const).map((v) => `<div class="c">${tile(t, v, 160)}${tile(t, v, 104)}</div>`).join("")}</div>`)
  .join("")}</body></html>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", process.env.CHROMIUM_PATH].find((p): p is string => Boolean(p && existsSync(p))) });
for (const skin of ["dark", "light"] as const) {
  const file = join(OUT, `tiles-v5-compare-${skin}.html`);
  writeFileSync(file, html(skin));
  const page = await browser.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(`file://${file}`);
  await page.evaluate(() => document.fonts.ready);
  // Each frame's own name fit (A: 902d26e9's steps; B and C: GameTile's TileName today).
  const report = await page.evaluate(() => {
    const out: string[] = [];
    for (const fig of document.querySelectorAll<HTMLElement>(".t")) {
      const el = fig.querySelector<HTMLElement>(".nm")!;
      const steps = JSON.parse(fig.dataset["steps"]!) as [number, number, number?][];
      const fits = (lines: number) => {
        if (lines === 1) {
          const r = document.createRange();
          r.selectNodeContents(el);
          return r.getBoundingClientRect().width <= el.getBoundingClientRect().width + 0.5;
        }
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 0;
        return el.scrollWidth <= el.clientWidth + 0.5 && el.scrollHeight <= lh * lines + 1;
      };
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
        if (fits(lines)) break;
      }
      out.push(`${fig.dataset["v"]} ${fig.dataset["type"]} ${fig.getBoundingClientRect().width}px: ${el.dataset["lines"]} line(s) at ${parseFloat(getComputedStyle(el).fontSize).toFixed(1)}px`);
    }
    return out;
  });
  if (skin === "dark") console.log(report.join("\n"));
  const shot = await loadImage(await page.screenshot({ fullPage: true }));
  const canvas = createCanvas(shot.width, shot.height);
  canvas.getContext("2d").drawImage(shot, 0, 0);
  writeFileSync(join(OUT, `tiles-v5-compare-${skin}.webp`), await canvas.encode("webp", 84));
  await page.close();
  if (!process.env["KEEP_HTML"]) unlinkSync(file);
}
await browser.close();
console.log(`wrote ${join(OUT, "tiles-v5-compare-dark.webp")} and tiles-v5-compare-light.webp (${types.length} games)`);
