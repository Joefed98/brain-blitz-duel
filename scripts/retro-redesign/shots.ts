/**
 * Retro redesign gallery (mockups only): loads every page in docs/mockups/retro-redesign/ in headless Chromium,
 * checks it, and writes the screenshots to screenshots/retro-redesign/.
 *
 *   bun scripts/retro-redesign/shots.ts [page-substring …]
 *
 * For every page it fails on: a page error or console error, a request that leaves the folder (anything not file:),
 * DOM text under 10 px, text cut with "…" (the character, or text-overflow: ellipsis on an element whose text
 * overflows) and a horizontal overflow of the screen. Canvas text is game art; the pages draw it at 10 px or more
 * (Retro.ptext clamps it).
 */
import { chromium, type Page } from "playwright";
import { mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const DIR = resolve("docs/mockups/retro-redesign");
const OUT = resolve("screenshots/retro-redesign");
mkdirSync(OUT, { recursive: true });
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const only = process.argv.slice(2);

type Shot = { file: string; query: string; name: string };
const pages = readdirSync(DIR).filter((f) => /^\d\d-.*\.html$/.test(f)).sort();
const reviewPages = ["index.html", ...pages];

// Which frames to photograph: a moment per page (and per direction), frozen with ?t=.
const MOMENTS: Record<string, { dir?: string; t: number; tag?: string }[]> = {
  "01-hover": [{ t: 3400 }],
  "02-breaker": [{ t: 2600 }],
  "03-pinball": [{ t: 4200 }],
  "04-blockzone": [{ t: 800, tag: "play" }, { t: 3600, tag: "b2b" }],
  "05-rally": [{ dir: "A", t: 2900 }, { dir: "B", t: 2900 }],
  "06-tempo": [{ dir: "A", t: 2600 }, { dir: "A", t: 5200, tag: "fever" }, { dir: "B", t: 2600 }, { dir: "B", t: 5200, tag: "fever" }],
  "07-meteor": [{ t: 3300 }, { t: 4050, tag: "gold-eaten" }],
  "08-spacewalk": [{ t: 3300 }, { t: 8700, tag: "docked" }],
  "09-wavefront": [{ t: 2400, tag: "waves" }, { t: 8600, tag: "boss" }],
  "10-fission": [{ t: 1300, tag: "split" }, { t: 2750, tag: "miss" }],
};
const GAMES = ["hover", "breaker", "pinball", "blockzone", "rally", "tempo", "meteor", "spacewalk", "wavefront", "fission"];

const shots: Shot[] = [];
for (const f of pages) {
  const id = f.replace(/\.html$/, "");
  if (only.length && !only.some((o) => id.includes(o))) continue;
  if (id === "11-finishes") {
    for (const g of GAMES)
      for (const end of ["win", "loss"]) {
        shots.push({ file: f, query: `phone=1&game=${g}&end=${end}&t=1400`, name: `${id}-${g}-${end}-moment` });
        shots.push({ file: f, query: `phone=1&game=${g}&end=${end}&t=5200`, name: `${id}-${g}-${end}-banked` });
      }
    continue;
  }
  for (const m of MOMENTS[id] ?? [{ t: 3000 }]) {
    const tag = [m.dir ? `dir${m.dir}` : "", m.tag ?? ""].filter(Boolean).join("-");
    shots.push({ file: f, query: `phone=1${m.dir ? `&dir=${m.dir}` : ""}&t=${m.t}`, name: `${id}${tag ? `-${tag}` : ""}` });
  }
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
// The gallery index and the review (deck) pages first: they load each phone frame as an iframe.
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

for (const s of shots)
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(`pageerror ${e.message}`));
    page.on("console", (m) => m.type() === "error" && errs.push(`console ${m.text()}`));
    page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push(`network ${r.url()}`));
    await page.goto(`file://${DIR}/${s.file}?${s.query}`);
    await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, null, { timeout: 15000 });
    await page.waitForTimeout(150);
    const issues = [...errs, ...(await audit(page))];
    await page.screenshot({ path: `${OUT}/${s.name}-${w}x${h}.png` });
    console.log(`${issues.length ? "FAIL" : "ok  "} ${s.name} ${w}x${h}${issues.length ? `\n   ${issues.join("\n   ")}` : ""}`);
    fails += issues.length ? 1 : 0;
    await page.close();
  }
await browser.close();
console.log(fails ? `${fails} failing` : "all pages pass");
process.exit(fails ? 1 : 0);
