/**
 * Step 1 of the second half (17 Dec 2026), a tool: today's first-half Three Cups stage beside its signed-off mockup
 * (the Attention gallery, signed 14 Dec, draft PR 719's docs/mockups/attention-galleries/three-cups.html — pass its
 * checkout), at 375×667 and 390×844.
 *
 * Today's frames are the real stage on the merged tree (scripts/shots/cups-step1-today-page.tsx) on a deal from the real
 * generator, with real taps. The stage has no game frame and no finish yet, so the "win" is today's last round picked
 * right and the "loss" is a wrong pick.
 *
 *   bun scripts/shots/cups-step1-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026>
 *
 * Writes screenshots/step1-dec-2026/three-cups-<state>-<size>.png (today | mockup) and three-cups-sheet-<size>.png.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { generateCups } from "../../src/lib/duel/cups.server";
import { CUPS_INTRO_MS, CUPS_LOWER_MS, CUPS_SHOW_MS, cupsAnswerOf, cupsOpenMs, type CupsPuzzleData } from "../../src/lib/duel/cups";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/step1-dec-2026");
const RAW = resolve(OUT, "raw");
const att = process.argv.find((a) => a.startsWith("--attention="))?.slice(12);
if (!att || !existsSync(resolve(att, "docs/mockups/attention-galleries/three-cups.html"))) throw new Error("pass --attention=<checkout of claude/attention-gallery-dec-2026>");
const ATT = resolve(att, "docs/mockups/attention-galleries");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(RAW, { recursive: true });

const SEED = 41;
const from = (p: CupsPuzzleData, r: number): CupsPuzzleData => {
  const q = { ...p, rounds: p.rounds.slice(r) };
  delete (q as { timeLimitMs?: number }).timeLimitMs;
  return q;
};
const easy = generateCups(SEED, "easy");
const normal = generateCups(SEED, "normal");
const expert = generateCups(SEED, "expert");
const exp5 = from(expert, 6); // the first five-cup round
const last = from(normal, normal.rounds.length - 1);
const swapAt = (p: CupsPuzzleData, k: number) => CUPS_INTRO_MS + CUPS_SHOW_MS + CUPS_LOWER_MS + Math.floor(p.rounds[0]!.swapMs * k) - 100;

type Shot = { state: string; label: string; puzzle: CupsPuzzleData; agoMs: number; tap?: "right" | "wrong"; mock: string; wait?: number };
const SHOTS: Shot[] = [
  { state: "easy", label: "Easy, the charge shown (3 cups)", puzzle: easy, agoMs: CUPS_INTRO_MS + 500, mock: "level=easy&state=show" },
  { state: "normal", label: "Normal, mid-swap", puzzle: normal, agoMs: swapAt(normal, 1.5), mock: "level=normal&state=swap" },
  { state: "expert", label: "Expert, the pick (5 cups)", puzzle: exp5, agoMs: cupsOpenMs(CUPS_INTRO_MS, exp5.rounds[0]!) + 100, mock: "level=expert&state=pick" },
  { state: "win", label: "Win (today: last pick right)", puzzle: last, agoMs: cupsOpenMs(CUPS_INTRO_MS, last.rounds[0]!) - 300, tap: "right", mock: "level=normal&state=win", wait: 1600 },
  { state: "loss", label: "Loss (today: a wrong pick)", puzzle: normal, agoMs: cupsOpenMs(CUPS_INTRO_MS, normal.rounds[0]!) - 300, tap: "wrong", mock: "level=normal&state=loss", wait: 1400 },
];

const { origin, close } = await newGamesPage("/cups-step1.html", "scripts/shots/cups-step1-today-page.tsx");
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

async function today(shot: Shot, w: number, h: number, file: string) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`page error ${shot.state} ${w}x${h}:`, String(e)));
  await pg.addInitScript((s: unknown) => ((window as unknown as { __step1: unknown }).__step1 = s), { puzzle: shot.puzzle, startedAgoMs: shot.agoMs });
  await pg.goto(`${origin}/cups-step1.html`, { waitUntil: "load", timeout: 120_000 });
  await pg.waitForSelector("[data-cups-stage]", { timeout: 60_000 });
  if (shot.tap) {
    await pg.waitForSelector('[data-cups-stage][data-phase="pick"]', { timeout: 60_000 });
    const r0 = shot.puzzle.rounds[0]!;
    const slot = shot.tap === "right" ? cupsAnswerOf(r0) : (cupsAnswerOf(r0) + 1) % r0.cups;
    const box = (await pg.locator(`[data-cups-cup][data-slot="${slot}"]`).boundingBox())!;
    await pg.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await pg.waitForSelector(`[data-cups-hint][data-tone="${shot.tap === "right" ? "good" : "warn"}"]`, { timeout: 10_000 });
    await pg.waitForTimeout(250);
  }
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: file });
  await ctx.close();
}

async function mock(q: string, w: number, h: number, file: string, wait = 0) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`mockup page error ${q}:`, String(e)));
  await pg.goto(`${pathToFileURL(resolve(ATT, "three-cups.html")).href}?${q}`);
  await pg.waitForFunction(() => (window as unknown as { __agReady?: boolean }).__agReady === true, null, { timeout: 30_000 });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(wait || 300);
  await pg.screenshot({ path: file });
  await ctx.close();
}

const comp = await browser.newPage({ deviceScaleFactor: 1 });
async function compose(html: string, file: string) {
  const page = resolve(RAW, "compose.html");
  writeFileSync(page, `<!doctype html><html><head><style>
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: system-ui, sans-serif; }
    h1 { margin: 18px 24px 0; font-size: 28px; } h1 small { font-size: 18px; color: #BDBDCC; font-weight: 500; margin-left: 10px; }
    .grid { display: grid; gap: 18px 28px; padding: 16px 24px 24px; }
    .pair { display: flex; gap: 10px; } .cell { display: flex; flex-direction: column; gap: 6px; }
    .tag { font-size: 18px; font-weight: 800; } .tag.t { color: #BDBDCC; } .tag.m { color: #F2C75C; }
    .st { font-size: 20px; font-weight: 800; margin: 6px 0; }
    img { display: block; border-radius: 14px; box-shadow: 0 0 0 2px #2A2A36; }
  </style></head><body>${html}</body></html>`);
  await comp.setViewportSize({ width: 1600, height: 900 });
  await comp.goto(pathToFileURL(page).href);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}

const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const cells: string[] = [];
  for (const shot of SHOTS) {
    const t = resolve(RAW, `three-cups-today-${shot.state}-${w}x${h}.png`);
    const m = resolve(RAW, `three-cups-mock-${shot.state}-${w}x${h}.png`);
    await today(shot, w, h, t);
    await mock(shot.mock, w, h, m, shot.wait);
    const pair = `<div class="pair"><div class="cell"><span class="tag t">Today (merged)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `three-cups-${shot.state}-${w}x${h}.png`);
    await compose(`<h1>Three Cups · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
  }
  const f = resolve(OUT, `three-cups-sheet-${w}x${h}.png`);
  await compose(`<h1>Three Cups: today beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
  written.push(f);
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
