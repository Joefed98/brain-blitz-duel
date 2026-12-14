/**
 * The Action redesign gallery (mockups only): loads every page in docs/mockups/action-redesign/ in headless Chromium,
 * checks it and draws the review pictures into screenshots/action-redesign/.
 *
 *   bun scripts/shots/action-redesign-gallery.ts            check, then pictures
 *   bun scripts/shots/action-redesign-gallery.ts --check    check only
 *   bun scripts/shots/action-redesign-gallery.ts --only=01-orbit
 *   bun scripts/shots/action-redesign-gallery.ts --round=2  round 2 (round-2/ in both folders)
 *   bun scripts/shots/action-redesign-gallery.ts --round=3  round 3: one picture sheet a moment (today beside round 3),
 *                                                           the 375 × 667 phone once, and each page's detail panels
 *   bun scripts/shots/action-redesign-gallery.ts --round=4  round 4 (Iron Wall, Roofbound and their finishes), as round 3;
 *                                                           a page with no sheet (the finishes) gets a picture a phone
 *   bun scripts/shots/action-redesign-gallery.ts --round=5  round 5 (Iron Wall and Roofbound fixes), as round 4
 *
 * The check fails on: a console error or page error, any request that is not a local file (nothing may load from
 * the network), any text under 10 px (DOM or canvas: every canvas string goes through AR.text, which logs it), any
 * text cut with "…" or overflowing its box, and a player object under 8 % of the phone's width (the arcade art
 * standard; scenes report it through AR.obj; in round 3 Grappler's and Moon Climb's heroes are exempt, at today's size
 * by Joe's call). Pictures are PNG from Chromium, converted to WebP by Pillow.
 */
import { chromium, type Page } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const roundArg = args.find((a) => a.startsWith("--round="))?.slice(8);
const round = roundArg === "5" ? 5 : roundArg === "4" ? 4 : roundArg === "3" ? 3 : roundArg === "2" ? 2 : 1;
const ROOT = resolve(import.meta.dir, "../..");
const SUB = round === 1 ? "" : `round-${round}`;
const DIR = join(ROOT, "docs/mockups/action-redesign", SUB);
const OUT = join(ROOT, "screenshots/action-redesign", SUB);
const TMP = join(OUT, ".png");
const checkOnly = args.includes("--check");
const only = args.find((a) => a.startsWith("--only="))?.slice(7);

/* Pages, and the moments (seconds on the page clock) each phone is drawn at. */
type Shot = { page: string; times: { t: number; tag: string }[]; extras?: string[]; small?: number };
const PAGES_1: Shot[] = [
  { page: "01-orbit", times: [{ t: 1.5, tag: "flight" }, { t: 4.0, tag: "orbit" }, { t: 11.45, tag: "low-fuel" }, { t: 11.75, tag: "refuel" }] },
  { page: "02-iron-wall", times: [{ t: 1.2, tag: "aim" }, { t: 2.35, tag: "hit" }, { t: 5.2, tag: "weak-spot" }] },
  { page: "03-grappler", times: [{ t: 1.2, tag: "swing" }, { t: 2.6, tag: "slide-vine" }, { t: 3.3, tag: "landed" }, { t: 3.45, tag: "camera-move" }] },
  { page: "04-moon-climb", times: [{ t: 0.6, tag: "grab-vine" }, { t: 1.8, tag: "climb" }, { t: 3.35, tag: "ice" }] },
  { page: "05-high-rise", times: [{ t: 0.7, tag: "swing-next-gold" }, { t: 3.5, tag: "gold-landing" }, { t: 6.55, tag: "gold-perfect" }] },
  { page: "06-roofbound", times: [{ t: 0.55, tag: "run" }, { t: 0.99, tag: "flip" }, { t: 4.3, tag: "lava" }, { t: 5.5, tag: "roof-spikes" }] },
  { page: "07-finishes", times: [{ t: 2.4, tag: "moment" }, { t: 3.9, tag: "payoff" }, { t: 6.8, tag: "run-banked" }] },
  { page: "index", times: [] },
];
/* Round 2: each page beside today's game. */
const PAGES_2: Shot[] = [
  { page: "01-orbit", times: [{ t: 1.2, tag: "flight" }, { t: 3.6, tag: "orbit" }, { t: 11.45, tag: "low-fuel" }] },
  { page: "02-iron-wall", times: [{ t: 0.9, tag: "aim" }, { t: 2.0, tag: "hit" }, { t: 3.05, tag: "muzzle-flash" }, { t: 5.2, tag: "weak-spot" }] },
  { page: "03-grappler", times: [{ t: 1.2, tag: "swing" }, { t: 2.6, tag: "slide-vine" }, { t: 3.3, tag: "landed" }, { t: 3.45, tag: "camera-move" }] },
  { page: "04-moon-climb", times: [{ t: 0.6, tag: "grab-vine" }, { t: 1.8, tag: "climb" }, { t: 3.35, tag: "ice" }] },
  { page: "05-high-rise", times: [{ t: 0.7, tag: "swing-next-gold" }, { t: 3.5, tag: "gold-landing" }, { t: 6.55, tag: "gold-perfect" }] },
  { page: "06-roofbound", times: [{ t: 0.6, tag: "run" }, { t: 1.75, tag: "to-wall" }, { t: 3.0, tag: "on-wall" }, { t: 4.6, tag: "lava" }] },
  { page: "07-finishes", times: [{ t: 2.4, tag: "moment" }, { t: 3.9, tag: "payoff" }, { t: 6.8, tag: "run-banked" }] },
  { page: "index", times: [] },
];
/* Round 3: a sheet a moment (today on the left, round 3 at 390 × 844 and 375 × 667 beside it), the 375 phone alone
   at `small`, and the detail panels (`extras`) once. High Rise is signed off in round 2. */
const PAGES_3: Shot[] = [
  { page: "01-orbit", times: [{ t: 6.3, tag: "flight" }, { t: 4.0, tag: "orbit" }, { t: 7.3, tag: "catch" }], small: 6.3, extras: ["#rk"] },
  { page: "02-iron-wall", times: [{ t: 1.2, tag: "aim" }, { t: 3.2, tag: "enemy-fire" }, { t: 5.8, tag: "weak-spot-hit" }], small: 1.2, extras: [".tk"] },
  { page: "03-grappler", times: [{ t: 1.3, tag: "swing" }, { t: 2.6, tag: "slide-vine" }, { t: 3.4, tag: "landed" }, { t: 3.6, tag: "camera-move" }], small: 1.3 },
  { page: "04-moon-climb", times: [{ t: 0.6, tag: "grab-vine" }, { t: 1.8, tag: "climb" }, { t: 3.35, tag: "ice" }], small: 1.8, extras: ["#boxcheck"] },
  { page: "05-roofbound", times: [{ t: 0.9, tag: "run" }, { t: 1.6, tag: "to-wall" }, { t: 2.9, tag: "on-wall" }, { t: 4.6, tag: "lava" }], small: 0.9 },
  { page: "index", times: [] },
];
/* Round 4: Iron Wall and Roofbound only (the other four signed off), and their win and loss finishes. */
const PAGES_4: Shot[] = [
  { page: "02-iron-wall", times: [{ t: 1.2, tag: "aim" }, { t: 3.2, tag: "enemy-fire" }, { t: 5.8, tag: "weak-spot-hit" }], small: 1.2, extras: [".tk"] },
  { page: "05-roofbound", times: [{ t: 0.6, tag: "run" }, { t: 1.5, tag: "hazards-ahead" }, { t: 1.7, tag: "to-wall" }, { t: 2.8, tag: "lava-on-side-wall" }, { t: 3.75, tag: "back-to-floor" }, { t: 4.3, tag: "spikes-on-side-wall" }], small: 1.5 },
  { page: "07-finishes", times: [{ t: 2.4, tag: "moment" }, { t: 3.9, tag: "payoff" }, { t: 6.8, tag: "run-banked" }] },
  { page: "index", times: [] },
];
/* Round 5: Iron Wall (Normal and Hard) and Roofbound (run, lava on a side wall), with the Captain close-up. */
const PAGES_5: Shot[] = [
  { page: "02-iron-wall", times: [{ t: 1.2, tag: "aim" }], small: 1.2 },
  { page: "05-roofbound", times: [{ t: 0.6, tag: "run" }, { t: 2.8, tag: "lava-on-side-wall" }], small: 0.6, extras: [".tk"] },
  { page: "index", times: [] },
];
const PAGES = round === 5 ? PAGES_5 : round === 4 ? PAGES_4 : round === 3 ? PAGES_3 : round === 2 ? PAGES_2 : PAGES_1;
const EXEMPT = round === 3 ? /^(grap|moon)-/ : /^$/;

const problems: string[] = [];
const fail = (page: string, msg: string) => problems.push(`${page}: ${msg}`);

async function textCheck(page: Page, name: string, at: string) {
  const bad = await page.evaluate((exempt: string) => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = walker.nextNode())) {
      const s = (n.textContent || "").trim();
      if (!s) continue;
      const el = n.parentElement!;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (cs.display === "none" || cs.visibility === "hidden" || r.width === 0 || r.height === 0) continue;
      const fs = parseFloat(cs.fontSize);
      if (fs < 10) out.push(`text under 10 px (${fs}px): "${s.slice(0, 40)}"`);
      if (s.includes("…")) out.push(`text cut with "…": "${s.slice(0, 40)}"`);
      if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) out.push(`text ellipsised: "${s.slice(0, 40)}"`);
      if (cs.whiteSpace === "nowrap" && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") out.push(`text overflows its box: "${s.slice(0, 40)}"`);
      // a single-line chip cut by its phone: the text's own box must sit inside the phone screen it belongs to
      const ph = el.closest(".ph");
      if (ph) {
        const range = document.createRange();
        range.selectNodeContents(n);
        const tr = range.getBoundingClientRect();
        const pr = ph.getBoundingClientRect();
        if (tr.width > 0 && (tr.left < pr.left - 0.5 || tr.right > pr.right + 0.5)) out.push(`text runs off the phone: "${s.slice(0, 40)}"`);
      }
    }
    const ct = (window as unknown as { __canvasText?: Map<string, { s: string; size: number }> }).__canvasText;
    if (ct) for (const { s, size } of ct.values()) {
      if (size < 10) out.push(`canvas text under 10 px (${size}px): "${s}"`);
      if (s.includes("…")) out.push(`canvas text cut with "…": "${s}"`);
    }
    const objs = (window as unknown as { __objects?: Record<string, { w: number; share: number }> }).__objects || {};
    for (const [k, v] of Object.entries(objs)) if (v.share < 0.08 && !new RegExp(exempt).test(k)) out.push(`player object ${k} is ${(v.share * 100).toFixed(1)} % of the width (under 8 %)`);
    return out;
  }, EXEMPT.source);
  for (const b of new Set(bad)) fail(name, `${b} (at ${at})`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(TMP, { recursive: true });
  const browser = await chromium.launch();
  for (const spec of PAGES) {
    if (only && spec.page !== only) continue;
    const file = join(DIR, spec.page + ".html");
    if (!existsSync(file)) { fail(spec.page, "page missing"); continue; }
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error") fail(spec.page, "console error: " + m.text()); });
    page.on("pageerror", (e) => fail(spec.page, "page error: " + e.message));
    page.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) fail(spec.page, "network request: " + r.url()); });
    page.on("requestfailed", (r) => fail(spec.page, "request failed: " + r.url()));
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const archivo = await page.evaluate(() => document.fonts.check("700 16px Archivo"));
    if (!archivo) fail(spec.page, "Archivo did not load");
    await textCheck(page, spec.page, "load");
    const hasPhones = await page.evaluate(() => !!(window as unknown as { __freeze?: unknown }).__freeze);
    if (!hasPhones || spec.times.length === 0) {
      if (!checkOnly) await page.screenshot({ path: join(TMP, `${spec.page}.png`), fullPage: true });
      await ctx.close();
      continue;
    }
    for (const { t, tag } of spec.times) {
      await page.evaluate((tt) => (window as unknown as { __freeze: (t: number) => void }).__freeze(tt), t);
      await textCheck(page, spec.page, `t=${t}`);
      if (checkOnly) continue;
      if (round >= 3) {
        const sheets = await page.evaluate(() => [...document.querySelectorAll(".sheet")].map((e) => e.id));
        for (const id of sheets) await page.locator("#" + id).screenshot({ path: join(TMP, `${spec.page}--${id}--${tag}.png`) });
        if (sheets.length) continue;
      }
      const ids = await page.evaluate(() => [...document.querySelectorAll(".ph")].map((e) => e.id).filter(Boolean));
      for (const id of ids) {
        const el = page.locator("#" + id);
        await el.screenshot({ path: join(TMP, `${spec.page}--${id}--${tag}.png`) });
      }
    }
    if (!checkOnly && round >= 3) {
      if (spec.small != null) {
        await page.evaluate((tt) => (window as unknown as { __freeze: (t: number) => void }).__freeze(tt), spec.small);
        const ids = await page.evaluate(() => [...document.querySelectorAll(".ph")].map((e) => e.id).filter((i) => i.endsWith("-375")));
        for (const id of ids) await page.locator("#" + id).screenshot({ path: join(TMP, `${spec.page}--${id}.png`) });
      }
      for (const sel of spec.extras || []) {
        const el = page.locator(sel).first();
        const nm = sel.replace(/[^a-z0-9]/gi, "");
        await el.screenshot({ path: join(TMP, `${spec.page}--detail-${nm}.png`) });
      }
    }
    if (!checkOnly) {
      await page.evaluate((tt) => (window as unknown as { __freeze: (t: number) => void }).__freeze(tt), spec.times[0].t);
      await page.screenshot({ path: join(TMP, `${spec.page}--page.png`), fullPage: true });
    }
    await ctx.close();
  }
  await browser.close();
  if (!checkOnly) {
    execFileSync("python3", ["-I", "-c", `
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(src, f)).convert('RGB')
    if max(im.size) > 16000:
        k = 16000 / max(im.size)
        im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(dst, f[:-4] + '.webp'), 'WEBP', quality=84, method=6)
`, TMP, OUT]);
    rmSync(TMP, { recursive: true, force: true });
    console.log(`pictures: ${readdirSync(OUT).filter((f) => f.endsWith(".webp")).length} in ${OUT.slice(ROOT.length + 1)}/`);
  }
  if (problems.length) {
    console.error(problems.map((p) => "  ✗ " + p).join("\n"));
    console.error(`action-redesign-gallery: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(`action-redesign-gallery: every page loads with no errors, no network, no text under 10 px or cut, objects ≥ 8 %${round === 3 ? " (Grappler and Moon Climb heroes at today's size, exempt)" : ""}`);
}
main();
