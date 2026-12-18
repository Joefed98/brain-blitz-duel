/**
 * Joulz games gallery, Charge & Bank: the mockup pictures and the contact sheet (a tool, not a check). Loads each mockup
 * phone alone (`<page>?phone=<moment>&w=&h=&t=`) in headless Chromium at device scale 2, freezes it at the moment's
 * frames and saves screenshots/joulz-games-gallery/chargebank/<moment>[-<frame>]-<w>x<h>.png; then draws the contact
 * sheet (TODAY beside MOCKUP, both sizes, every moment, labelled) to screenshots/joulz-games-gallery/chargebank-sheet.png.
 * Fails (non-zero) on a page error, a network request off the page's folder, canvas or page text under 10 px, or any "…".
 * Run after bun scripts/joulz-gallery/chargebank-today.ts (TODAY's frames) and chargebank-runs.ts (the reveal's runs).
 *
 *   bun scripts/joulz-gallery/chargebank-mockups.ts [--root=<repo or out dir>]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = resolve(arg("root") ?? ".");
const DOCS = `${ROOT}/docs/mockups/joulz-games-gallery/chargebank`;
const SHOTS = `${ROOT}/screenshots/joulz-games-gallery/chargebank`;
mkdirSync(SHOTS, { recursive: true });
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/* moment → [page, frames [name, t]]: the same frames as CB.FRAMES in assets/cb.js. */
const MOMENTS: [string, string, [string, number][]][] = [
  ["calm", "01-play.html", [["", 0.3]]],
  ["warning", "01-play.html", [["", 0.55]]],
  ["clutch", "01-play.html", [["", 0.62 * 2.4]]],
  ["wipe", "01-play.html", [["", 0.34 * 2.4]]],
  ["win", "02-finishes.html", [["moment", 1.25], ["payoff", 3.9], ["run-banked", 7.1]]],
  ["loss", "02-finishes.html", [["moment", 1.9], ["payoff", 3.7], ["run-banked", 7.1]]],
  ["reveal", "03-reveal.html", [["", 0]]],
  ["reveal-wipe", "03-reveal.html", [["", 0]]],
];
const TODAY_KEY: Record<string, string> = { calm: "calm", warning: "warning", clutch: "clutch", wipe: "wipe", win: "buzzer", loss: "buzzer", reveal: "reveal", "reveal-wipe": "reveal-wipe" };
const SIZES = [[390, 844], [375, 667]] as const;

const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const problems: string[] = [];
const made: { m: string; f: string; w: number; h: number; file: string }[] = [];
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  for (const [m, page, frames] of MOMENTS) {
    for (const [f, t] of frames) {
      const p = await ctx.newPage();
      p.on("pageerror", (e) => problems.push(`${m} ${w}: page error ${e}`));
      p.on("request", (r) => { if (!r.url().startsWith(pathToFileURL(DOCS).href)) problems.push(`${m} ${w}: network ${r.url()}`); });
      await p.goto(`${pathToFileURL(`${DOCS}/${page}`).href}?phone=${m}&w=${w}&h=${h}&t=${t}`);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250);
      await p.evaluate((tt) => (window as unknown as { __freeze: (t: number) => void }).__freeze(tt), t);
      await p.waitForTimeout(80);
      const texts = (await p.evaluate(() => (window as unknown as { __canvasText: { s: string; size: number }[] }).__canvasText)) ?? [];
      for (const x of texts) {
        if (x.size < 10) problems.push(`${m} ${w}: canvas text "${x.s}" at ${x.size}px`);
        if (x.s.includes("…")) problems.push(`${m} ${w}: canvas text cut "${x.s}"`);
      }
      const dom = await p.evaluate(() => {
        const bad: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(".ph *")) {
          if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
          if (parseFloat(cs.fontSize) < 10) bad.push(`"${el.textContent}" at ${cs.fontSize}`);
          if (el.textContent!.includes("…")) bad.push(`cut "${el.textContent}"`);
          if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") bad.push(`overflows "${el.textContent}"`);
        }
        return bad;
      });
      for (const b of dom) problems.push(`${m} ${w}: ${b}`);
      const file = `${m}${f ? `-${f}` : ""}-${w}x${h}.png`;
      await p.locator(".ph").screenshot({ path: `${SHOTS}/${file}` });
      made.push({ m, f, w, h, file });
      await p.close();
    }
  }
  await ctx.close();
}

const haveToday = existsSync(`${SHOTS}/today/today-calm-390x844.png`);
if (!haveToday) console.log("no TODAY frames yet: sheet skipped (run chargebank-today.ts first)");
/* The contact sheet: one row per moment frame, TODAY | MOCKUP at 390 × 844, then TODAY | MOCKUP at 375 × 667. */
const LABEL: Record<string, string> = {
  calm: "Calm · charging", warning: "Warning · two lights", clutch: "Clutch bank", wipe: "Surge · wiped",
  win: "Win · vault sealed", loss: "Loss · caught holding", reveal: "Reveal · strong run", "reveal-wipe": "Reveal · a wipe",
};
const img = (file: string) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;
const rows = !haveToday ? "" : MOMENTS.flatMap(([m, , frames]) => frames.map(([f]) => {
  const cells = SIZES.map(([w, h]) => {
    const today = `${SHOTS}/today/today-${TODAY_KEY[m]}-${w}x${h}.png`;
    const mock = `${SHOTS}/${m}${f ? `-${f}` : ""}-${w}x${h}.png`;
    const s = 0.6;
    return `<div class="c"><div class="l">TODAY · ${w}×${h}</div><img src="${img(today)}" style="width:${w * s}px;height:${h * s}px"></div>` +
      `<div class="c"><div class="l g">MOCKUP · ${w}×${h}</div><img src="${img(mock)}" style="width:${w * s}px;height:${h * s}px"></div>`;
  }).join("");
  return `<div class="r"><div class="t">${LABEL[m]}${f ? `<br><small>${f.replace("-", " ")}</small>` : ""}</div>${cells}</div>`;
})).join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Archivo; src: url("${pathToFileURL(`${DOCS}/assets/fonts/archivo-var-latin.woff2`).href}") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
body { margin: 0; background: #04060C; color: #EEF2FF; font-family: Archivo, sans-serif; padding: 20px; width: max-content; }
h1 { font: 800 26px/32px Archivo; margin: 0 0 4px; } p { font: 600 15px/20px Archivo; color: #8F9BBF; margin: 0 0 14px; }
.r { display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-top: 1px solid #223058; }
.t { width: 130px; font: 800 16px/21px Archivo; } .t small { font: 600 13px/18px Archivo; color: #8F9BBF; text-transform: capitalize; }
.c { display: flex; flex-direction: column; gap: 4px; } .l { font: 700 12px/16px Archivo; letter-spacing: .06em; color: #8F9BBF; } .l.g { color: #E2C07A; }
img { display: block; border-radius: 10px; box-shadow: 0 0 0 1px #223058; }
</style></head><body><h1>Charge &amp; Bank · TODAY beside MOCKUP</h1><p>Joulz games gallery, mockups only · every moment at 390 × 844 and 375 × 667 · TODAY is the real stage (scripts/joulz-gallery/chargebank-today.ts)</p>${rows}</body></html>`;
const sheetHtml = `${SHOTS}/../.chargebank-sheet.html`;
if (haveToday) {
  writeFileSync(sheetHtml, html);
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(sheetHtml).href);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${SHOTS}/../chargebank-sheet.png`, fullPage: true });
  await ctx.close();
  (await import("node:fs")).unlinkSync(sheetHtml);
}
await browser.close();
console.log(`${made.length} pictures, sheet written`);
if (problems.length) { console.log(problems.join("\n")); process.exit(1); }
console.log("no problems");
