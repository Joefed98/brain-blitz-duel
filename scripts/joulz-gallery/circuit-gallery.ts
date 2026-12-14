/**
 * Circuit Duel's gallery pictures (docs/mockups/joulz-games-gallery/circuit/): every mockup moment photographed from
 * render.html at 375 × 667 and 390 × 844 (device pixel ratio 2), the pages checked, and the contact sheet (TODAY beside
 * the mockup, both sizes, every moment, labelled). Fails on a console or page error, any network request off file://,
 * canvas or page text under 10 px, any text cut with "…", or (round 3) any wire outside its tile: circuit-wires.ts's
 * geometry, pixel and pulse tests over every wire shape at every tile size. Not an app check.
 *
 *   bun scripts/joulz-gallery/circuit-gallery.ts [--root=<repo or out dir>] [--check]
 *
 * TODAY's frames come from scripts/joulz-gallery/circuit-today.ts (the real stage) in circuit/today/.
 */
import { mkdirSync, existsSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { wireContainment } from "./circuit-wires";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = resolve(opt("root") ?? ".");
const CHECK = args.includes("--check");
const DOCS = `${ROOT}/docs/mockups/joulz-games-gallery/circuit`;
const SHOTS = `${ROOT}/screenshots/joulz-games-gallery/circuit`;
const SHEET = `${ROOT}/screenshots/joulz-games-gallery/circuit-sheet.png`;
mkdirSync(SHOTS, { recursive: true });

/** Each moment: its picture name, the scene and time in render.html, TODAY's frame, and its label on the sheet. */
interface Moment { name: string; scene: string; t?: string; today: string; label: string; noToday?: boolean }
const MOMENTS: Moment[] = [
  { name: "01-live", scene: "live", today: "live", label: "Live play" },
  { name: "02-overdrive", scene: "overdrive", today: "overdrive", label: "Overdrive held" },
  { name: "03-burnout", scene: "burnout", today: "burnout", label: "A burn-out" },
  { name: "04a-win-moment-bolts", scene: "win", t: "moment", today: "win", label: "WIN, option A (bolts): still live at the buzzer" },
  { name: "05a-win-payoff-bolts", noToday: true, scene: "win", t: "payoff", today: "win", label: "WIN, option A (bolts): the payoff" },
  { name: "04b-win-moment-calm", scene: "winCalm", t: "moment", today: "win", label: "WIN, option B (no bolts): still live at the buzzer" },
  { name: "05b-win-payoff-calm", noToday: true, scene: "winCalm", t: "payoff", today: "win", label: "WIN, option B (no bolts): the payoff" },
  { name: "06-win-banked", noToday: true, scene: "win", t: "banked", today: "win", label: "WIN: run banked" },
  { name: "07-loss-moment", scene: "loss", t: "moment", today: "loss", label: "LOSS: the last spark" },
  { name: "08-loss-payoff", noToday: true, scene: "loss", t: "payoff", today: "loss", label: "LOSS: the payoff" },
  { name: "09-loss-banked", noToday: true, scene: "loss", t: "banked", today: "loss", label: "LOSS: run banked" },
  { name: "10-reveal-win", scene: "revealWin", today: "reveal", label: "Reveal: the win run" },
  { name: "11-reveal-loss", scene: "revealLoss", today: "reveal-loss", label: "Reveal: the loss run" },
];
const SIZES = [[375, 667], [390, 844]] as const;
const PAGES = ["index.html", "01-play.html", "02-finishes.html", "03-reveal.html", "../index.html"];

const { chromium } = await import("playwright");
let browser;
try {
  browser = await chromium.launch();
} catch {
  browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
}
const fails: string[] = [];

const wires = await wireContainment(browser, DOCS);
fails.push(...wires.fails);
console.log(`wires: ${wires.shapes} shapes × ${wires.sizes} tile sizes, ${wires.samples} stroke samples, ${wires.pixels} outside pixels looked at, ${wires.pulses} pulse positions: ${wires.fails.length ? `${wires.fails.length} FAIL` : "all inside"}`);

function watch(page: import("playwright").Page, what: string) {
  page.on("console", (m) => { if (m.type() === "error") fails.push(`${what}: console error ${m.text()}`); });
  page.on("pageerror", (e) => fails.push(`${what}: page error ${e}`));
  page.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) fails.push(`${what}: network request ${r.url()}`); });
}

/** Text checks: canvas text from CD.text's registry and every visible DOM text node. */
async function textCheck(page: import("playwright").Page, what: string) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    const reg = (window as unknown as { __canvasText?: Map<string, { s: string; size: number }> }).__canvasText;
    reg?.forEach(({ s, size }) => {
      if (size < 10) out.push(`canvas "${s}" at ${size}px`);
      if (s.includes("…") || s.includes("...")) out.push(`canvas "${s}" cut`);
    });
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      const s = (n.textContent ?? "").trim();
      if (!el || !s || el.closest("script,style")) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (parseFloat(cs.fontSize) < 10) out.push(`text "${s.slice(0, 30)}" at ${cs.fontSize}`);
      if (s.includes("…")) out.push(`text "${s.slice(0, 40)}" has an ellipsis`);
      if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) out.push(`text "${s.slice(0, 30)}" cut`);
    }
    return out;
  });
  for (const b of bad) fails.push(`${what}: ${b}`);
}

for (const m of MOMENTS) {
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    watch(page, `${m.name} ${w}`);
    const still = m.t ? `&t=${m.t}` : "";
    await page.goto(`${pathToFileURL(`${DOCS}/render.html`).href}?s=${m.scene}&w=${w}&h=${h}`);
    await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true);
    if (m.t) await page.evaluate((k) => {
      const w = window as unknown as { CD: { FINISH_STILLS: Record<string, number> }; __freeze: (t: number) => void };
      w.__freeze(w.CD.FINISH_STILLS[k]!);
    }, m.t);
    void still;
    await page.waitForTimeout(150);
    await textCheck(page, `${m.name} ${w}`);
    if (!CHECK) await page.screenshot({ path: `${SHOTS}/${m.name}-${w}.png` });
    await page.close();
  }
}

for (const name of PAGES.filter((n) => existsSync(`${DOCS}/${n}`) || (fails.push(`${n}: missing`), false))) {
  const page = await browser.newPage({ viewport: { width: 1720, height: 1000 }, deviceScaleFactor: 1 });
  watch(page, name);
  await page.goto(pathToFileURL(`${DOCS}/${name}`).href);
  await page.waitForTimeout(800);
  await page.evaluate(() => (window as unknown as { __freeze?: (t: number) => void }).__freeze?.(2.2));
  await textCheck(page, name);
  const missing = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute("src")));
  for (const src of missing) fails.push(`${name}: image did not load ${src}`);
  await page.close();
}

/* The contact sheet: one row a moment, label, then TODAY 375 · MOCKUP 375 · TODAY 390 · MOCKUP 390, at half size. */
if (!CHECK) {
  const K = 0.5;
  const colW = [375 * K, 375 * K, 390 * K, 390 * K];
  const rowH = 844 * K + 40;
  const labelW = 190;
  const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(`${DOCS}/assets/tokens.css`).href}">
  <style>body{margin:0;background:#04060C;color:#EEF2FF;font-family:Archivo,sans-serif}
  .s{padding:24px 24px 12px;width:max-content}
  h1{font:800 26px/32px Archivo;font-stretch:115%;margin:0 0 4px} p{font:600 15px/20px Archivo;color:#B5C6DD;margin:0 0 18px}
  .r{display:flex;gap:16px;align-items:flex-start;margin:0 0 18px;padding:12px;background:#090D1A;border-radius:14px}
  .l{width:${labelW}px;font:800 17px/22px Archivo;padding-top:18px} .l small{display:block;font:600 13px/18px Archivo;color:#8F9BBF;margin-top:4px}
  .c{display:flex;flex-direction:column;gap:6px} .c span{font:700 13px/18px Archivo;color:#8F9BBF;white-space:nowrap} .c span b{color:#E2C07A}
  .c img{display:block;border-radius:12px;box-shadow:0 0 0 1px #223058}
  .n{display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;box-sizing:border-box;border-radius:12px;box-shadow:0 0 0 1px #223058;font:600 13px/18px Archivo;color:#8F9BBF}</style></head><body><div class="s">
  <h1>Circuit Duel · today beside the mockup (round 3)</h1><p>Normal, deal 1583049006: the great bot's run (198) and the average bot's (38, three burn-outs), the same runs in both. Mockups only.</p>
  ${MOMENTS.map((m) => `<div class="r"><div class="l">${m.label}<small>${m.name}</small></div>${SIZES.flatMap(([w, h], i) => [
    m.noToday
      ? `<div class="c"><span>Today ${w} × ${h}</span><div class="n" style="width:${colW[i * 2]}px;height:${h * K}px">No payoff today: the banner stays until the stage submits, then the reveal opens.</div></div>`
      : `<div class="c"><span>Today ${w} × ${h}</span><img src="${pathToFileURL(`${DOCS}/today/today-${m.today}-${w}.png`).href}" width="${colW[i * 2]}" height="${h * K}"></div>`,
    `<div class="c"><span><b>Mockup</b> ${w} × ${h}</span><img src="${pathToFileURL(`${SHOTS}/${m.name}-${w}.png`).href}" width="${colW[i * 2 + 1]}" height="${h * K}"></div>`,
  ]).join("")}</div>`).join("")}
  </div></body></html>`;
  const tmp = `${SHOTS}/.sheet.html`;
  writeFileSync(tmp, html);
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1.5 });
  await page.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const el = await page.$(".s");
  await el!.screenshot({ path: SHEET });
  void rowH;
  await page.close();
  rmSync(tmp);
  console.log(`wrote ${MOMENTS.length * 2} pictures to ${SHOTS} and the sheet ${SHEET}`);
}
await browser.close();
if (!existsSync(`${DOCS}/today/today-live-390.png`)) fails.push("TODAY frames missing: run scripts/joulz-gallery/circuit-today.ts");
if (fails.length) {
  console.log(`FAIL (${fails.length})\n${fails.join("\n")}`);
  process.exit(1);
}
console.log("OK: no errors, no network, no text under 10 px, nothing cut, every wire inside its tile");
