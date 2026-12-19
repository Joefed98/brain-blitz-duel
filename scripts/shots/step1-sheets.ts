/**
 * Step 1 of the second half (17 Dec 2026), a tool: today's first-half stage beside its signed-off mockup, at 375×667
 * and 390×844, for Crowns (id queens; Crowns gallery, signed 14 Dec, docs/mockups/crowns-gallery/) and Common Ground
 * (the Attention gallery, signed 14 Dec, draft PR 719's docs/mockups/attention-galleries/ — pass its checkout).
 *
 * Today's frames are the real stages on the merged tree (scripts/shots/step1-today-page.tsx), given real taps. The
 * stages have no game frame and no finish yet, so a "win" is today's board once the goal is met and a "loss" is today's
 * board locked at the end of time.
 *
 *   bun scripts/shots/step1-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026>
 *
 * Writes screenshots/step1-dec-2026/<game>-<state>-<size>.png (today | mockup) and <game>-sheet-<size>.png.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { commonSymbol, type CommonGroundLevel } from "../../src/lib/duel/commonGround";
import { generateCommonGround } from "../../src/lib/duel/commonGround.server";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/step1-dec-2026");
const RAW = resolve(OUT, "raw");
const att = process.argv.find((a) => a.startsWith("--attention="))?.slice(12);
if (!att || !existsSync(resolve(att, "docs/mockups/attention-galleries/common-ground.html"))) throw new Error("pass --attention=<checkout of claude/attention-gallery-dec-2026>");
const ATT = resolve(att, "docs/mockups/attention-galleries");
const CROWNS = resolve("docs/mockups/crowns-gallery");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const SIZES = [[375, 667], [390, 844]] as const;
mkdirSync(RAW, { recursive: true });

type Board = { size: number; perLine: 1 | 2; regions: number[]; solution: number[]; timeLimitMs: number };
const boards = JSON.parse(readFileSync(resolve(CROWNS, "src/boards.json"), "utf8")) as Record<string, Board>;
const crownsPuzzle = (lv: string) => {
  const b = boards[lv]!;
  return { type: "queens", queensRev: 1, ...(lv === "normal" ? {} : { level: lv }), timeLimitMs: b.timeLimitMs, levelFullByS: 40, size: b.size, perLine: b.perLine, regions: b.regions };
};

// [state, today: level + what to do, mockup URL]
type Shot = { state: string; label: string; level: string; act: string; mock: string; wait?: number };
const CROWNS_SHOTS: Shot[] = [
  { state: "easy", label: "Easy 5×5", level: "easy", act: "mid", mock: "crowns.html?s=easy" },
  { state: "normal", label: "Normal 7×7", level: "normal", act: "mid", mock: "crowns.html?s=normal" },
  { state: "hard", label: "Hard 9×9", level: "hard", act: "mid", mock: "crowns.html?s=hard" },
  { state: "expert", label: "Expert 10×10, 2 a line", level: "expert", act: "mid", mock: "crowns.html?s=expert" },
  { state: "win", label: "Win (Normal)", level: "normal", act: "win", mock: "crowns.html?s=win&t=99" },
  { state: "loss", label: "Loss (Normal, time)", level: "normal", act: "loss", mock: "crowns.html?s=loss&t=99" },
];
const CG_SHOTS: Shot[] = [
  { state: "easy", label: "Easy, 6 a card", level: "easy", act: "play", mock: "common-ground.html?level=easy&state=play" },
  { state: "normal", label: "Normal, 8 a card", level: "normal", act: "play", mock: "common-ground.html?level=normal&state=play" },
  { state: "expert", label: "Expert, 10 a card", level: "expert", act: "play", mock: "common-ground.html?level=expert&state=play" },
  { state: "wrong", label: "A wrong tap", level: "normal", act: "wrong", mock: "common-ground.html?level=normal&state=wrong" },
  { state: "win", label: "Win (goal met)", level: "normal", act: "win", mock: "common-ground.html?level=normal&state=win", wait: 1500 },
  { state: "loss", label: "Loss (time)", level: "normal", act: "loss", mock: "common-ground.html?level=normal&state=loss", wait: 1200 },
];

const { origin, close } = await newGamesPage("/step1.html", "scripts/shots/step1-today-page.tsx");
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

async function today(game: "queens" | "commonground", shot: Shot, w: number, h: number, file: string) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`page error ${game} ${shot.state} ${w}x${h}:`, String(e)));
  const lv = shot.level as CommonGroundLevel;
  const cg = game === "commonground" ? generateCommonGround(41, lv) : null;
  const puzzle = game === "queens" ? crownsPuzzle(lv) : cg;
  const locked = shot.act === "loss";
  await pg.addInitScript((s: unknown) => ((window as unknown as { __step1: unknown }).__step1 = s), { game, puzzle, locked: false, startedAgoMs: 20_000 });
  await pg.goto(`${origin}/step1.html`, { waitUntil: "load", timeout: 120_000 });
  await pg.waitForSelector(game === "queens" ? "[data-queens-board]" : "[data-common-ground-stage]", { timeout: 60_000 });
  const tapCell = (c: number) => pg.locator(`[data-cell="${c}"]`).first().click();
  if (game === "queens") {
    const b = boards[lv]!;
    const N = b.size;
    const share = shot.act === "win" ? b.solution.length : { easy: 2, normal: 3, hard: 4, expert: 9 }[lv as "easy"]!;
    const placed = b.solution.slice(0, share);
    for (const q of placed) (await tapCell(q), await tapCell(q));
    if (shot.act !== "win") {
      const near = (a: number, c: number) => a !== c && Math.abs(Math.floor(a / N) - Math.floor(c / N)) <= 1 && Math.abs((a % N) - (c % N)) <= 1;
      for (let x = 0; x < N * N; x++) if (!placed.includes(x) && placed.some((q) => near(q, x))) await tapCell(x);
    }
  } else {
    const pairs = shot.act === "win" ? cg!.fullAt : shot.act === "play" ? 3 : 4;
    for (let i = 0; i < pairs; i++) {
      const s = commonSymbol(cg!.cards[i]!, cg!.cards[i + 1]!);
      await pg.locator(`[data-card="${i}"] [data-symbol="${s}"]`).first().dispatchEvent("pointerdown");
      await pg.waitForTimeout(170);
    }
    if (shot.act === "wrong") {
      const i = pairs;
      const s = commonSymbol(cg!.cards[i]!, cg!.cards[i + 1]!);
      const other = cg!.cards[i + 1]!.find((x) => x !== s)!;
      await pg.locator(`[data-card="${i + 1}"] [data-symbol="${other}"]`).first().dispatchEvent("pointerdown");
    }
  }
  if (locked) await pg.evaluate(() => document.querySelectorAll("[data-cell], [data-symbol]").forEach((e) => ((e as HTMLElement).style.pointerEvents = "none")));
  await pg.waitForTimeout(250);
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: file });
  await ctx.close();
}

async function mock(dir: string, href: string, w: number, h: number, file: string, wait = 0) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => console.log(`mockup page error ${href}:`, String(e)));
  await pg.goto(pathToFileURL(resolve(dir, href.split("?")[0]!)).href + "?" + href.split("?")[1]);
  await pg.waitForFunction(() => (window as unknown as { __agReady?: boolean; __mock?: { ready: boolean } }).__agReady === true || (window as unknown as { __mock?: { ready: boolean } }).__mock?.ready === true, null, { timeout: 30_000 }).catch(() => undefined);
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
    .st { font-size: 20px; font-weight: 800; grid-column: 1 / -1; margin-top: 6px; }
    img { display: block; border-radius: 14px; box-shadow: 0 0 0 2px #2A2A36; }
  </style></head><body>${html}</body></html>`);
  await comp.setViewportSize({ width: 1600, height: 900 });
  await comp.goto(pathToFileURL(page).href);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}

const written: string[] = [];
for (const [game, name, shots, dir] of [["queens", "crowns", CROWNS_SHOTS, CROWNS], ["commonground", "common-ground", CG_SHOTS, ATT]] as const) {
  for (const [w, h] of SIZES) {
    const cells: string[] = [];
    for (const shot of shots) {
      const t = resolve(RAW, `${name}-today-${shot.state}-${w}x${h}.png`);
      const m = resolve(RAW, `${name}-mock-${shot.state}-${w}x${h}.png`);
      await today(game, shot, w, h, t);
      await mock(dir, shot.mock, w, h, m, shot.wait);
      const pair = `<div class="pair"><div class="cell"><span class="tag t">Today (merged)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
      const f = resolve(OUT, `${name}-${shot.state}-${w}x${h}.png`);
      await compose(`<h1>${name === "crowns" ? "Crowns" : "Common Ground"} · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
      written.push(f);
      cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    }
    const f = resolve(OUT, `${name}-sheet-${w}x${h}.png`);
    await compose(`<h1>${name === "crowns" ? "Crowns" : "Common Ground"}: today beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
    written.push(f);
  }
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
