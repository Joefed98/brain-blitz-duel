/**
 * Draws the frames: node render.mjs <game> [frame,frame…] [--out=<dir>] [--dpr=2]
 * Frames land in ../<game>/<frame>-<w>x<h>.png. It also reads every text in every frame and reports any under 10 px or off the screen.
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { page, phone, SIZES } from "./kit.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [game, only] = args.filter((a) => !a.startsWith("--"));
const { FRAMES } = await import(`./${game}.mjs`);
const out = opt("out") ?? fileURLToPath(new URL(`../${game}/`, import.meta.url));
const sizes = opt("size") ? [opt("size").split("x").map(Number)] : SIZES;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const ctx = await browser.newContext({ deviceScaleFactor: Number(opt("dpr") ?? 2), viewport: { width: 400, height: 860 } });
const jobs = Object.keys(FRAMES).filter((k) => !only || only.split(",").includes(k)).flatMap((k) => sizes.map((s) => [k, s]));
let bad = 0;
await Promise.all([0, 1, 2].map(async () => {
  const p = await ctx.newPage();
  for (let job; (job = jobs.shift()); ) {
    const [name, [w, h]] = job;
    const { art, time } = FRAMES[name](w, h);
    await p.setContent(page(phone(game, w, h, time, art)));
    await p.evaluate(() => document.fonts.ready);
    const issues = await p.evaluate(([W, H]) => [...document.querySelectorAll("#p svg text")].flatMap((t) => {
      const r = t.getBoundingClientRect(), m = t.getScreenCTM(), px = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b);
      const faint = t.closest("[data-ghost]");
      return faint || (px >= 9.99 && r.left >= -0.5 && r.right <= W + 0.5 && r.bottom <= H + 0.5) ? [] : [`${t.textContent} ${px.toFixed(1)}px @${r.left | 0},${r.top | 0}`];
    }), [w, h]);
    if (issues.length) (bad++, console.log(`${game} ${name} ${w}x${h}:`, issues.join("; ")));
    await p.locator("#p").screenshot({ path: `${out}/${name}-${w}x${h}.png` });
  }
}));
await browser.close();
console.log(`${game}: done, ${bad} frames with text problems`);
