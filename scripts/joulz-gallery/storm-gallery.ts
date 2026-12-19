/**
 * The Storm's gallery pictures (docs/mockups/joulz-games-gallery/storm/; a tool, not a check). Loads phone.html for
 * every moment at 375 × 667 and 390 × 844 (device scale 2) in headless Chromium, fails on a page error, a network
 * request off the page's folder or text cut with "…", and writes `screenshots/joulz-games-gallery/storm/<moment>-<size>.png`.
 * Then the contact sheet `screenshots/joulz-games-gallery/storm-sheet.png`: every moment, TODAY beside the mockup at both sizes.
 * TODAY's pictures come from scripts/joulz-gallery/storm-today.ts (copied here as today-<moment>-<size>.png by --today=<dir>).
 *
 *   bun scripts/joulz-gallery/storm-gallery.ts [--today=<storm-today.ts output dir>] [--t=1.2]
 */
import { existsSync, mkdirSync, copyFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = resolve(arg("root") ?? ".");
const PAGE = resolve(ROOT, "docs/mockups/joulz-games-gallery/storm/phone.html");
const OUT = resolve(ROOT, "screenshots/joulz-games-gallery/storm");
const T = Number(arg("t") ?? 1.2);
mkdirSync(OUT, { recursive: true });
export const MOMENTS = ["start", "lane-warning", "strike", "closing-ring", "storm5", "win-moment", "win-payoff", "win-banked", "loss-moment", "loss-payoff", "loss-banked", "reveal-win", "reveal-loss"];
const SIZES = [[375, 667], [390, 844]] as const;
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {}).catch(() => chromium.launch());
let bad = 0;
for (const m of MOMENTS) {
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => { bad++; console.log(`FAIL ${m} ${w}x${h}: ${e}`); });
    p.on("request", (r) => { if (!r.url().startsWith("file:")) { bad++; console.log(`FAIL network ${r.url()}`); } });
    await p.goto(`${pathToFileURL(PAGE).href}?m=${m}&w=${w}&h=${h}&t=${T}`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    const cut = await p.evaluate(() => [...document.querySelectorAll("*")].filter((e) => e.children.length === 0 && /…/.test(e.textContent ?? "") || (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 1 && getComputedStyle(e).overflow === "hidden").map((e) => e.className || e.tagName));
    if (cut.length) { bad++; console.log(`FAIL cut text ${m} ${w}x${h}: ${cut.join(", ")}`); }
    await p.screenshot({ path: `${OUT}/${m}-${w}x${h}.png` });
    await ctx.close();
  }
  console.log(m);
}
const today = arg("today");
if (today) for (const name of ["start", "lane-warning", "strike", "closing-ring", "storm5", "win", "loss", "reveal-win", "reveal-loss", "reveal"])
  for (const [w, h] of SIZES) {
    const f = resolve(today, `storm-${name}-${w}x${h}.png`);
    if (existsSync(f)) copyFileSync(f, `${OUT}/today-${name}-${w}x${h}.png`);
  }
// The contact sheet: two blocks of rows (play and the reveal | the finishes), each row Today and Mockup at 375 × 667 and 390 × 844.
{
  const TODAY_OF: Record<string, string> = { "win-moment": "win", "win-payoff": "win", "win-banked": "win", "loss-moment": "loss", "loss-payoff": "loss", "loss-banked": "loss" };
  const TITLE: Record<string, string> = {
    start: "The start · 2.4 s", "lane-warning": "A lane warning · 11.5 s", strike: "The strike, a close call · 12.0 s", "closing-ring": "A closing ring · 21.5 s",
    storm5: "STORM 5, twin lanes · 80.2 s", "reveal-win": "Reveal · outlasted", "reveal-loss": "Reveal · struck down",
    "win-moment": "Win · the moment (90 s)", "win-payoff": "Win · the payoff", "win-banked": "Win · RUN BANKED",
    "loss-moment": "Loss · the moment (third hit)", "loss-payoff": "Loss · the payoff", "loss-banked": "Loss · RUN BANKED",
  };
  const K = 0.62;
  const cell = (label: string, file: string, w: number, h: number) =>
    `<div class="c"><div class="l">${label}</div>${existsSync(`${OUT}/${file}`) ? `<img src="storm/${file}" style="width:${Math.round(w * K)}px;height:${Math.round(h * K)}px">` : `<div class="none" style="width:${Math.round(w * K)}px;height:${Math.round(h * K)}px">no capture</div>`}</div>`;
  const row = (m: string) => {
    const t = TODAY_OF[m] ?? m;
    return `<div class="r"><div class="t">${TITLE[m]}</div><div class="cs">${cell("Today 375 × 667", `today-${t}-375x667.png`, 375, 667)}${cell("Mockup 375 × 667", `${m}-375x667.png`, 375, 667)}${cell("Today 390 × 844", `today-${t}-390x844.png`, 390, 844)}${cell("Mockup 390 × 844", `${m}-390x844.png`, 390, 844)}</div></div>`;
  };
  const left = ["start", "lane-warning", "strike", "closing-ring", "storm5", "reveal-win", "reveal-loss"];
  const right = ["win-moment", "win-payoff", "win-banked", "loss-moment", "loss-payoff", "loss-banked"];
  const html = `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Archivo; src: url("../../docs/mockups/joulz-games-gallery/storm/assets/fonts/archivo-var-latin.woff2"); font-weight: 100 900; }
    body { margin: 0; padding: 28px; background: #04060C; color: #EEF2FF; font-family: Archivo, sans-serif; }
    h1 { font: 900 34px/40px Archivo; margin: 0 0 4px; } p { font: 500 17px/24px Archivo; color: #B5C6DD; margin: 0 0 20px; }
    .blocks { display: flex; gap: 36px; align-items: flex-start; } .r { margin: 0 0 22px; }
    .t { font: 800 19px/24px Archivo; margin: 0 0 6px; color: #E2C07A; } .cs { display: flex; gap: 10px; align-items: flex-start; }
    .l { font: 700 13px/18px Archivo; color: #8F9BBF; margin: 0 0 4px; } img { display: block; border-radius: 10px; box-shadow: 0 0 0 1px #223058; }
    .none { display: grid; place-items: center; border-radius: 10px; box-shadow: 0 0 0 1px #223058; color: #8F9BBF; font: 600 13px Archivo; }
  </style><h1>The Storm · gallery round</h1><p>TODAY (the real stage, scripts/joulz-gallery/storm-today.ts) beside the MOCKUP, at 375 × 667 and 390 × 844. Mockups only: docs/mockups/joulz-games-gallery/storm/.</p>
  <div class="blocks"><div>${left.map(row).join("")}</div><div>${right.map(row).join("")}</div></div>`;
  const sheetHtml = resolve(OUT, "../storm-sheet.html");
  writeFileSync(sheetHtml, html);
  const ctx = await browser.newContext({ viewport: { width: 2400, height: 1000 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(sheetHtml).href);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const width = await p.evaluate(() => document.querySelector(".blocks")!.getBoundingClientRect().right + 28);
  await p.setViewportSize({ width: Math.ceil(width), height: 1000 });
  await p.screenshot({ path: resolve(OUT, "../storm-sheet.png"), fullPage: true });
  await ctx.close();
  (await import("node:fs")).unlinkSync(sheetHtml);
}
await browser.close();
console.log(bad ? `${bad} failure(s)` : "ok");
process.exit(bad ? 1 : 0);
