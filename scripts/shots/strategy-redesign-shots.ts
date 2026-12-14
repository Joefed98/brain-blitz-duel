/**
 * Strategy redesign gallery (mockups only, docs/mockups/strategy-redesign/): checks every page and draws the review
 * pictures. Not a CI check and nothing in src/ uses it.
 *
 *   bun scripts/shots/strategy-redesign-shots.ts [--round=2|--round=3|--round=4] [--check-only] [--no-anim]
 *
 * --round=2 checks and draws round 2 (docs/mockups/strategy-redesign/round-2/, pictures to
 * screenshots/strategy-redesign/round-2/, with today's captures copied in as today-*).
 * --round=3 checks and draws round 3 (round-3/, pictures to screenshots/strategy-redesign/round-3/), including one
 * picture sheet a game (sheet-<game>.webp: today beside round 3 at 390×844, plus a 375×667 shot, on dark).
 * --round=4 the same for round 4 (Tilt and Rainbow Bridge only; sheets with today, play, win and loss at both sizes).
 *
 * Every gallery page and every screen loads in headless Chromium at 375×667 and 390×844 (each iframe too) and fails on
 * a page error, a console error, any request that isn't a local file, text under 10 px, or text cut with "…".
 * Then the stills (deviceScaleFactor 2) and the motion clips (animated WebP) go to screenshots/strategy-redesign/,
 * converted and joined by scripts/shots/strategy-redesign-webp.py (python3 with Pillow).
 */
import { chromium, type Frame, type Page } from "playwright";
import { mkdirSync, rmSync, existsSync, readdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const ROOT = resolve(import.meta.dir, "../..");
const args = new Set(process.argv.slice(2));
const R2 = args.has("--round=2"), R3 = args.has("--round=3"), R4 = args.has("--round=4");
const ROUND = R4 ? "round-4" : R3 ? "round-3" : R2 ? "round-2" : "";
const DIR = join(ROOT, "docs/mockups/strategy-redesign", ROUND);
const OUT = join(ROOT, "screenshots/strategy-redesign", ROUND);
const TMP = join(tmpdir(), "strategy-redesign-frames" + (ROUND ? "-" + ROUND : ""));
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const url = (p: string) => "file://" + join(DIR, p);

const PAGES1 = ["index.html", "tilt.html", "gemstone.html", "coral-pop.html", "rainbow-bridge.html", "finishes.html"];
const SCREENS1 = [
  "tilt.html?view=a", "tilt.html?view=b", "tilt.html?view=a&finish=win", "tilt.html?view=a&finish=lose",
  "gemstone.html", "gemstone.html?finish=win", "gemstone.html?finish=lose",
  "coralpop.html", "coralpop.html?step=1", "coralpop.html?step=2", "coralpop.html?step=3", "coralpop.html?finish=win", "coralpop.html?finish=lose",
  "rainbow.html", "rainbow.html?finish=win", "rainbow.html?finish=lose",
].map((s) => "screens/" + s);

/* text under 10 px, "…", or text cut by its box: checked in a frame */
const textAudit = () => {
  const bad: string[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, txt = (n.textContent || "").trim();
    if (!txt) continue;
    const el = n.parentElement!;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 10) bad.push(`text ${fs}px: "${txt}"`);
    if (txt.includes("…")) bad.push(`ellipsis: "${txt}"`);
    if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) bad.push(`cut with …: "${txt}"`);
    if (cs.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1 && el.tagName !== "MAIN" && !el.classList.contains("row")) bad.push(`cut: "${txt}"`);
  }
  return bad;
};

async function audit(page: Page, target: string, w: number, h: number) {
  const problems: string[] = [];
  const onErr = (e: Error) => problems.push("page error: " + e.message);
  const onConsole = (m: { type(): string; text(): string }) => { if (m.type() === "error") problems.push("console: " + m.text()); };
  const onReq = (r: { url(): string }) => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) problems.push("network: " + u); };
  const onFail = (r: { url(): string }) => problems.push("failed to load: " + r.url());
  page.on("pageerror", onErr); page.on("console", onConsole); page.on("request", onReq); page.on("requestfailed", onFail);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(url(target), { waitUntil: "load" });
  await page.waitForTimeout(target.startsWith("screens/") ? 2600 : 4500);
  for (const f of page.frames()) if (f.url().includes("/screens/")) await f.waitForFunction(ready, null, { timeout: 20000 }).catch(() => problems.push("never ready: " + f.url()));
  const frames: Frame[] = page.frames();
  for (const f of frames) {
    try { for (const b of await f.evaluate(textAudit)) problems.push(`${f === page.mainFrame() ? "" : "[" + f.url().split("/strategy-redesign/")[1] + "] "}${b}`); }
    catch (e) { problems.push("audit failed: " + (e as Error).message); }
  }
  page.off("pageerror", onErr); page.off("console", onConsole); page.off("request", onReq); page.off("requestfailed", onFail);
  return problems;
}

/* a visible juice word must never sit over the header or the HUD row */
const juiceOverChrome = () => {
  const chrome = [...document.querySelectorAll(".gf-head, .hud")].map((e) => e.getBoundingClientRect());
  const bad: string[] = [];
  for (const j of document.querySelectorAll<HTMLElement>(".juice")) {
    if (+getComputedStyle(j).opacity < 0.05 || !j.textContent) continue;
    const r = j.getBoundingClientRect();
    for (const c of chrome) if (r.left < c.right && r.right > c.left && r.top < c.bottom - 1 && r.bottom > c.top + 1) bad.push(`juice "${j.textContent}" over the header or HUD`);
  }
  return bad;
};
const frameProblems: string[] = [];
const checkFrame = async (page: Page, what: string) => { for (const b of await page.evaluate(juiceOverChrome)) frameProblems.push(`${what}: ${b}`); };

type Still = { name: string; src: string; t: number | ((d: DOMStringMap) => number) };
const STILLS1: Still[] = [
  { name: "tilt-a-play", src: "screens/tilt.html?view=a", t: 9 },
  { name: "tilt-b-play", src: "screens/tilt.html?view=b", t: 9 },
  { name: "tilt-win-ring", src: "screens/tilt.html?view=a&finish=win", t: (d) => +d.rollEnd! + 0.6 },
  { name: "tilt-win-banked", src: "screens/tilt.html?view=a&finish=win", t: (d) => +d.rollEnd! + 3.2 },
  { name: "tilt-lose-lip", src: "screens/tilt.html?view=a&finish=lose", t: (d) => +d.rollEnd! + 0.35 },
  { name: "tilt-lose-banked", src: "screens/tilt.html?view=a&finish=lose", t: (d) => +d.rollEnd! + 3.2 },
  { name: "gemstone-play", src: "screens/gemstone.html", t: 2.3 },
  { name: "gemstone-win-shower", src: "screens/gemstone.html?finish=win", t: (d) => +d.playEnd! + 1.0 },
  { name: "gemstone-win-banked", src: "screens/gemstone.html?finish=win", t: (d) => +d.playEnd! + 3.4 },
  { name: "gemstone-lose-frozen", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 1.4 },
  { name: "gemstone-lose-banked", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 3.4 },
  { name: "coralpop-step1", src: "screens/coralpop.html?step=1", t: 0.3 },
  { name: "coralpop-step2", src: "screens/coralpop.html?step=2", t: 0.25 },
  { name: "coralpop-step3", src: "screens/coralpop.html?step=3", t: 0.2 },
  { name: "coralpop-play", src: "screens/coralpop.html", t: 2.75 },
  { name: "coralpop-win-burst", src: "screens/coralpop.html?finish=win", t: 1.75 },
  { name: "coralpop-win-banked", src: "screens/coralpop.html?finish=win", t: 5.5 },
  { name: "coralpop-lose-line", src: "screens/coralpop.html?finish=lose", t: 3.05 },
  { name: "coralpop-lose-banked", src: "screens/coralpop.html?finish=lose", t: 5.5 },
  { name: "rainbow-drawing", src: "screens/rainbow.html", t: 1.6 },
  { name: "rainbow-under-par", src: "screens/rainbow.html", t: 3.1 },
  { name: "rainbow-pot", src: "screens/rainbow.html", t: (d) => +d.potAt! + 0.3 },
  { name: "rainbow-win-pot", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 0.35 },
  { name: "rainbow-win-banked", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 2.6 },
  { name: "rainbow-lose-short", src: "screens/rainbow.html?finish=lose", t: (d) => +d.potAt! - 0.7 },
  { name: "rainbow-lose-banked", src: "screens/rainbow.html?finish=lose", t: (d) => +d.potAt! + 2.6 },
];
/* motion clips: [name, screen, from s, to s, fps] at 375×667 */
const CLIPS1: [string, string, number, number, number][] = [
  ["tilt-a-lean", "screens/tilt.html?view=a", 2, 8, 12],
  ["tilt-b-lean", "screens/tilt.html?view=b", 2, 8, 12],
  ["tilt-win", "screens/tilt.html?view=a&finish=win", 0, 6.4, 10],
  ["tilt-lose", "screens/tilt.html?view=a&finish=lose", 0, 7.6, 10],
  ["gemstone-play", "screens/gemstone.html", 0, 5, 10],
  ["gemstone-win", "screens/gemstone.html?finish=win", 0, 5.4, 10],
  ["gemstone-lose", "screens/gemstone.html?finish=lose", 0, 6, 10],
  ["coralpop-play", "screens/coralpop.html", 0, 4.2, 10],
  ["coralpop-win", "screens/coralpop.html?finish=win", 0.8, 5.2, 10],
  ["coralpop-lose", "screens/coralpop.html?finish=lose", 1.2, 5.2, 10],
  ["rainbow-play", "screens/rainbow.html", 0.3, 6.6, 10],
  ["rainbow-win", "screens/rainbow.html?finish=win", 0, 5.8, 10],
  ["rainbow-lose", "screens/rainbow.html?finish=lose", 0, 6.4, 10],
];

/* round 2: today beside the upgrade */
const PAGES2 = ["index.html", "tilt.html", "gemstone.html", "coral-pop.html", "rainbow-bridge.html", "finishes.html"];
const SCREENS2 = [
  "tilt.html", "tilt.html?finish=win", "tilt.html?finish=lose",
  "gemstone.html", "gemstone.html?finish=win", "gemstone.html?finish=lose",
  "coralpop.html", "coralpop.html?step=1", "coralpop.html?step=2", "coralpop.html?step=3", "coralpop.html?finish=win", "coralpop.html?finish=lose",
  "rainbow.html", "rainbow.html?zoom=out", "rainbow.html?finish=win", "rainbow.html?finish=lose",
].map((s) => "screens/" + s);
const STILLS2: Still[] = [
  { name: "tilt-play", src: "screens/tilt.html", t: 9 },
  { name: "tilt-win-ring", src: "screens/tilt.html?finish=win", t: (d) => +d.rollEnd! + 0.6 },
  { name: "tilt-win-banked", src: "screens/tilt.html?finish=win", t: (d) => +d.rollEnd! + 3.2 },
  { name: "tilt-lose-lip", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 0.3 },
  { name: "tilt-lose-thud", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 1.15 },
  { name: "tilt-lose-banked", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 3.4 },
  { name: "gemstone-play", src: "screens/gemstone.html", t: 2.3 },
  { name: "gemstone-win-shower", src: "screens/gemstone.html?finish=win", t: (d) => +d.playEnd! + 1.0 },
  { name: "gemstone-win-banked", src: "screens/gemstone.html?finish=win", t: (d) => +d.playEnd! + 3.4 },
  { name: "gemstone-lose-frozen", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 1.4 },
  { name: "gemstone-lose-banked", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 3.4 },
  { name: "coralpop-step1", src: "screens/coralpop.html?step=1", t: 0.3 },
  { name: "coralpop-step2", src: "screens/coralpop.html?step=2", t: 0.25 },
  { name: "coralpop-step3", src: "screens/coralpop.html?step=3", t: 0.2 },
  { name: "coralpop-play", src: "screens/coralpop.html", t: 2.75 },
  { name: "coralpop-win-burst", src: "screens/coralpop.html?finish=win", t: 1.75 },
  { name: "coralpop-win-banked", src: "screens/coralpop.html?finish=win", t: 5.5 },
  { name: "coralpop-lose-line", src: "screens/coralpop.html?finish=lose", t: 3.05 },
  { name: "coralpop-lose-banked", src: "screens/coralpop.html?finish=lose", t: 5.5 },
  { name: "rainbow-play", src: "screens/rainbow.html", t: 1.6 },
  { name: "rainbow-zoom-out", src: "screens/rainbow.html?zoom=out", t: 1.6 },
  { name: "rainbow-win-pot", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 0.35 },
  { name: "rainbow-win-banked", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 2.6 },
  { name: "rainbow-lose-clip", src: "screens/rainbow.html?finish=lose", t: (d) => +d.hitAt! + 0.25 },
  { name: "rainbow-lose-splash", src: "screens/rainbow.html?finish=lose", t: (d) => +d.splashAt! + 0.45 },
  { name: "rainbow-lose-banked", src: "screens/rainbow.html?finish=lose", t: (d) => +d.splashAt! + 2.6 },
];
const CLIPS2: [string, string, number, number, number][] = [
  ["tilt-lean", "screens/tilt.html", 2, 8, 12],
  ["tilt-win", "screens/tilt.html?finish=win", 0, 6.4, 10],
  ["tilt-lose", "screens/tilt.html?finish=lose", 0, 7.6, 10],
  ["gemstone-win", "screens/gemstone.html?finish=win", 0, 5.4, 10],
  ["gemstone-lose", "screens/gemstone.html?finish=lose", 0, 6, 10],
  ["coralpop-play", "screens/coralpop.html", 0, 4.2, 10],
  ["coralpop-win", "screens/coralpop.html?finish=win", 0.8, 5.2, 10],
  ["coralpop-lose", "screens/coralpop.html?finish=lose", 1.2, 5.2, 10],
  ["rainbow-win", "screens/rainbow.html?finish=win", 0, 5.8, 10],
  ["rainbow-lose", "screens/rainbow.html?finish=lose", 0, 7, 10],
];
/* round 3: Joe's fixes on Gemstone and Coral Pop, one more round of Tilt and Rainbow Bridge */
const PAGES3 = ["index.html", "sheet-tilt.html", "sheet-gemstone.html", "sheet-coralpop.html", "sheet-rainbow.html"];
const SCREENS3 = [
  "tilt.html", "tilt.html?finish=win", "tilt.html?finish=lose",
  "gemstone.html", "gemstone.html?finish=win", "gemstone.html?finish=lose",
  "coralpop.html", "coralpop.html?finish=win", "coralpop.html?finish=lose",
  "rainbow.html", "rainbow.html?finish=win", "rainbow.html?finish=lose",
].map((s) => "screens/" + s);
const STILLS3: Still[] = [
  { name: "tilt-play", src: "screens/tilt.html", t: 3 },
  { name: "tilt-win-ring", src: "screens/tilt.html?finish=win", t: (d) => +d.rollEnd! + 0.6 },
  { name: "tilt-lose-pit", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 1.0 },
  { name: "tilt-lose-banked", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 3.4 },
  { name: "gemstone-callout", src: "screens/gemstone.html", t: 2.6 },
  { name: "gemstone-lose-sweep", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 0.8 },
  { name: "gemstone-lose-frozen", src: "screens/gemstone.html?finish=lose", t: (d) => +d.playEnd! + 2.2 },
  { name: "coralpop-win-burst", src: "screens/coralpop.html?finish=win", t: 1.8 },
  { name: "coralpop-win-chests", src: "screens/coralpop.html?finish=win", t: 3.3 },
  { name: "coralpop-win-colour", src: "screens/coralpop.html?finish=win", t: 4.2 },
  { name: "coralpop-win-banked", src: "screens/coralpop.html?finish=win", t: 5.9 },
  { name: "rainbow-play", src: "screens/rainbow.html", t: 1.6 },
  { name: "rainbow-win-pot", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 0.35 },
  { name: "rainbow-lose-splash", src: "screens/rainbow.html?finish=lose", t: (d) => +d.splashAt! + 0.45 },
];
const CLIPS3: [string, string, number, number, number][] = [
  ["tilt-lean", "screens/tilt.html", 2, 8, 12],
  ["tilt-lose", "screens/tilt.html?finish=lose", 0, 7.6, 10],
  ["gemstone-callout", "screens/gemstone.html", 1.6, 4.4, 10],
  ["gemstone-lose", "screens/gemstone.html?finish=lose", 2.4, 7, 10],
  ["coralpop-win", "screens/coralpop.html?finish=win", 0.8, 6.2, 10],
  ["rainbow-birds", "screens/rainbow.html", 0.3, 3.3, 12],
];
const SHEETS3 = ["tilt", "gemstone", "coralpop", "rainbow"];
/* round 4: Tilt and Rainbow Bridge only */
const PAGES4 = ["index.html", "sheet-tilt.html", "sheet-rainbow.html"];
const SCREENS4 = ["tilt.html", "tilt.html?finish=win", "tilt.html?finish=lose", "rainbow.html", "rainbow.html?finish=win", "rainbow.html?finish=lose"].map((s) => "screens/" + s);
const STILLS4: Still[] = [
  { name: "tilt-play", src: "screens/tilt.html", t: 3 },
  { name: "tilt-win-ring", src: "screens/tilt.html?finish=win", t: (d) => +d.rollEnd! + 0.6 },
  { name: "tilt-lose-pit", src: "screens/tilt.html?finish=lose", t: (d) => +d.rollEnd! + 1.0 },
  { name: "rainbow-play", src: "screens/rainbow.html", t: 1.6 },
  { name: "rainbow-win-pot", src: "screens/rainbow.html?finish=win", t: (d) => +d.potAt! + 0.35 },
  { name: "rainbow-lose-splash", src: "screens/rainbow.html?finish=lose", t: (d) => +d.splashAt! + 0.45 },
];
const CLIPS4: [string, string, number, number, number][] = [
  ["tilt-lean", "screens/tilt.html", 2, 8, 12],
  ["rainbow-birds", "screens/rainbow.html", 0.3, 3.3, 12],
];
const SHEETS4 = ["tilt", "rainbow"];
const PAGES = R4 ? PAGES4 : R3 ? PAGES3 : R2 ? PAGES2 : PAGES1, SCREENS = R4 ? SCREENS4 : R3 ? SCREENS3 : R2 ? SCREENS2 : SCREENS1;
const STILLS = R4 ? STILLS4 : R3 ? STILLS3 : R2 ? STILLS2 : STILLS1, CLIPS = R4 ? CLIPS4 : R3 ? CLIPS3 : R2 ? CLIPS2 : CLIPS1;
/* ready, and (pages that load art) the art in */
const ready = () => document.documentElement.dataset.ready === "1" && (!document.documentElement.dataset.needsArt || document.documentElement.dataset.art === "1");

// The pre-installed Chromium when the project's Playwright pins another build.
const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }));
let failures = 0;
{
  const page = await browser.newPage();
  for (const target of [...PAGES, ...SCREENS]) for (const [w, h] of SIZES) {
    const p = await audit(page, target, w, h);
    console.log(`${p.length ? "FAIL" : "ok  "} ${target} ${w}x${h}${p.length ? "\n      " + p.join("\n      ") : ""}`);
    if (p.length) failures++;
  }
  await page.close();
}
if (!args.has("--check-only")) {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(join(TMP, "stills"), { recursive: true });
  mkdirSync(OUT, { recursive: true });
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    for (const s of STILLS) {
      await page.goto(url(s.src + (s.src.includes("?") ? "&" : "?") + "t=0"), { waitUntil: "load" });
      await page.waitForFunction(ready, null, { timeout: 20000 });
      const t = typeof s.t === "number" ? s.t : s.t(await page.evaluate(() => ({ ...document.documentElement.dataset })));
      await page.evaluate((t) => { (window as any).K.frozen = t; (window as any).K.redraw(); }, t);
      await page.waitForTimeout(80);
      await checkFrame(page, `${s.name} ${w}x${h}`);
      await page.screenshot({ path: join(TMP, "stills", `${s.name}-${w}x${h}.png`) });
    }
    await page.close();
  }
  if (!args.has("--no-anim")) {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 1 });
    for (const [name, src, from, to, fps] of CLIPS) {
      mkdirSync(join(TMP, "clips", name), { recursive: true });
      await page.goto(url(src + (src.includes("?") ? "&" : "?") + "t=0"), { waitUntil: "load" });
      await page.waitForFunction(ready, null, { timeout: 20000 });
      let i = 0;
      for (let t = from; t <= to + 1e-6; t += 1 / fps) {
        await page.evaluate((t) => { (window as any).K.frozen = t; (window as any).K.redraw(); }, t);
        await checkFrame(page, `${name} t=${t.toFixed(2)}`);
        await page.screenshot({ path: join(TMP, "clips", name, `${String(i++).padStart(4, "0")}.png`) });
      }
    }
    await page.close();
  }
  if (R3 || R4) {
    /* the picture sheets: the #sheet element of each sheet page, every phone frozen by its own ?t= */
    const page = await browser.newPage({ viewport: { width: 2300, height: 1200 }, deviceScaleFactor: 2 });
    for (const g of R4 ? SHEETS4 : SHEETS3) {
      await page.goto(url(`sheet-${g}.html`), { waitUntil: "load" });
      await page.addStyleTag({ content: "main{max-width:none!important;width:max-content} .scroll{overflow:visible!important}" });
      for (const f of page.frames()) if (f.url().includes("/screens/")) await f.waitForFunction(ready, null, { timeout: 20000 });
      await page.waitForTimeout(600);
      await page.locator("#sheet").screenshot({ path: join(TMP, "stills", `sheet-${g}.png`) });
    }
    await page.close();
  }
  execFileSync("python3", ["-I", join(ROOT, "scripts/shots/strategy-redesign-webp.py"), TMP, OUT], { stdio: "inherit" });
  if (R2 || R3 || R4) for (const f of readdirSync(join(ROOT, "docs/mockups/strategy-redesign/round-2/assets/today-shots")).filter((f) => !R4 || /^(tilt|rainbow)-/.test(f))) copyFileSync(join(ROOT, "docs/mockups/strategy-redesign/round-2/assets/today-shots", f), join(OUT, "today-" + f));
}
await browser.close();
const juiceFaults = [...new Set(frameProblems)];
if (juiceFaults.length) { failures++; console.log("FAIL juice words over the chrome\n      " + juiceFaults.join("\n      ")); }
console.log(failures ? `\n${failures} page loads failed` : "\nEvery page and screen loaded clean at 375×667 and 390×844.");
process.exit(failures ? 1 : 0);
