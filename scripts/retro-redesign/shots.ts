/**
 * Retro redesign gallery, round 5 (mockups only): loads every page in docs/mockups/retro-redesign/ in headless
 * Chromium, checks it (the game frames first, then the review pages that show them), and writes the screenshots to screenshots/retro-redesign/round-5/: per game today | upgrade
 * (390 × 844 each), the upgrade alone at 375 × 667 and 390 × 844, and its win and loss finish frames.
 *
 *   bun scripts/retro-redesign/shots.ts [page-substring …]
 *
 * For every page it fails on: a page error or console error, a request that leaves the folder (anything not file:),
 * DOM text under 10 px, text cut with "…" (the character, or text-overflow: ellipsis on an element whose text
 * overflows) and a horizontal overflow of the screen. Every play frame (not the finishes) must also report its play area's
 * outer edges as window.__play = { l, r } (CSS px), and those margins must match: |l - (W - r)| <= 2 at both sizes. Canvas text is game art; the pages draw it at 10 px or more
 * (Retro.ptext clamps it).
 */
import { chromium, type Page } from "playwright";
import { mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const DIR = resolve("docs/mockups/retro-redesign");
const OUT = resolve("screenshots/retro-redesign/round-5");
mkdirSync(OUT, { recursive: true });
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const only = process.argv.slice(2);

const pages = readdirSync(DIR).filter((f) => /^\d\d-.*\.html$/.test(f)).sort();
const reviewPages = ["index.html", ...pages];

type Kind = "phone" | "compare" | "closeup";
type Shot = { file: string; query: string; name: string; kind: Kind };
// Which frames to photograph: the play moment (frozen with ?t=) and each finish's moment.
const MOMENTS: Record<string, { play: number; win: number; loss: number }> = {
  "01-hover": { play: 3400, win: 1300, loss: 1300 },
  "02-breaker": { play: 2600, win: 1200, loss: 1100 },
  "03-pinball": { play: 4200, win: 1500, loss: 1500 },
  "04-blockzone": { play: 3600, win: 900, loss: 1400 },
  "05-rally": { play: 2760, win: 950, loss: 1100 },
  "06-tempo": { play: 5200, win: 700, loss: 1500 },
  "07-meteor": { play: 3300, win: 1250, loss: 1100 },
  "08-spacewalk": { play: 3300, win: 1300, loss: 1300 },
  "09-wavefront": { play: 2400, win: 900, loss: 1100 },
  "10-fission": { play: 2700, win: 700, loss: 1100 },
};

const shots: Shot[] = [];
for (const f of pages) {
  const id = f.replace(/\.html$/, "");
  if (only.length && !only.some((o) => id.includes(o))) continue;
  const m = MOMENTS[id];
  if (!m) continue;
  shots.push({ file: f, query: `compare=1&t=${m.play}`, name: `${id}-today-vs-upgrade`, kind: "compare" });
  shots.push({ file: f, query: `phone=1&t=${m.play}`, name: `${id}-upgrade`, kind: "phone" });
  shots.push({ file: f, query: `phone=1&end=win&t=${m.win}`, name: `${id}-win`, kind: "phone" });
  shots.push({ file: f, query: `phone=1&end=loss&t=${m.loss}`, name: `${id}-loss`, kind: "phone" });
}
// Close-ups of the hero ship and cannon beside today's (Joe's round-5 ask): 780 × 420.
for (const id of ["09-wavefront", "10-fission"]) {
  if (only.length && !only.some((o) => id.includes(o))) continue;
  shots.push({ file: `${id}.html`, query: "closeup=1", name: `${id}-closeup`, kind: "closeup" });
}
// One RUN BANKED frame for a win and one for a loss (every game's band is the same).
if (!only.length || only.some((o) => "01-hover".includes(o))) {
  shots.push({ file: "01-hover.html", query: "phone=1&end=win&t=5200", name: "00-run-banked-win", kind: "phone" });
  shots.push({ file: "01-hover.html", query: "phone=1&end=loss&t=5200", name: "00-run-banked-loss", kind: "phone" });
}

async function audit(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const vw = document.documentElement.clientWidth;
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const px = parseFloat(cs.fontSize);
      const text = el.textContent!.trim().slice(0, 40);
      if (px < 10) out.push(`text under 10 px (${px}px): "${text}"`);
      if (el.textContent!.includes("…")) out.push(`ellipsis character: "${text}"`);
      if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) out.push(`text cut with ellipsis: "${text}"`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 1 || r.left < -1)) out.push(`off screen sideways: "${text}"`);
    }
    return out;
  });
}

const browser = await chromium.launch();
let fails = 0;
for (const s of shots) {
  const sizes: [number, number][] = s.kind === "closeup" ? [[780, 420]] : s.kind === "compare" ? [[812, 880]] : /-(win|loss)$|run-banked/.test(s.name) ? [[390, 844]] : SIZES;
  for (const [w, h] of sizes) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(`pageerror ${e.message}`));
    page.on("console", (m) => m.type() === "error" && errs.push(`console ${m.text()}`));
    page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push(`network ${r.url()}`));
    await page.goto(`file://${DIR}/${s.file}?${s.query}`);
    await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, null, { timeout: 15000 });
    await page.waitForTimeout(s.kind === "compare" ? 500 : 150);
    const issues = [...errs, ...(await audit(page))];
    if (s.kind === "phone" && /-upgrade$/.test(s.name)) {
      const play = await page.evaluate(() => (window as unknown as { __play?: { l: number; r: number } }).__play);
      if (!play) issues.push("no window.__play: the page does not report its play area");
      else {
        const left = play.l, right = w - play.r;
        console.log(`     centring ${s.name} ${w}x${h}: left ${left.toFixed(1)} px, right ${right.toFixed(1)} px`);
        if (Math.abs(left - right) > 2) issues.push(`play area off centre: left ${left.toFixed(1)} px, right ${right.toFixed(1)} px`);
      }
    }
    const file = s.kind !== "phone" || sizes.length === 1 ? `${s.name}.png` : `${s.name}-${w}x${h}.png`;
    await page.screenshot({ path: `${OUT}/${file}` });
    console.log(`${issues.length ? "FAIL" : "ok  "} ${file}${issues.length ? `\n   ${issues.join("\n   ")}` : ""}`);
    fails += issues.length ? 1 : 0;
    await page.close();
  }
}
// Then the gallery index and the review (deck) pages: they show the frames and images written above.
for (const f of reviewPages) {
  if (only.length && !only.some((o) => f.includes(o))) continue;
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(`pageerror ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errs.push(`console ${m.text()}`));
  page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push(`network ${r.url()}`));
  await page.goto(`file://${DIR}/${f}`);
  await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, null, { timeout: 15000 });
  await page.waitForTimeout(800);
  const issues = [...errs, ...(await audit(page))];
  await page.screenshot({ path: `${OUT}/${f === "index.html" ? "00-index" : f.replace(".html", "")}-review.png`, fullPage: true });
  console.log(`${issues.length ? "FAIL" : "ok  "} review ${f}${issues.length ? `\n   ${issues.join("\n   ")}` : ""}`);
  fails += issues.length ? 1 : 0;
  await page.close();
}

await browser.close();
console.log(fails ? `${fails} failing` : "all pages pass");
process.exit(fails ? 1 : 0);
