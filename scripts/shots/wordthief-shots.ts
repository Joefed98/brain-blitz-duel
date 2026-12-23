/**
 * Word Thief's review pictures (Dec 2026, the first half), a tool: the unregistered stage at 375×667 and 390×844 in
 * headless Chromium (scripts/shots/wordthief-shots-page.tsx on new-games-page.ts's Vite server, the app's CSS, the real
 * server word check bridged in): the first letters arriving, a word banked by real taps, a banked word grown (built,
 * then banked), a refused try, the reveal of a kit run and the intro example. Writes
 * screenshots/new-games-dec-2026/wordthief-*.png.
 *
 *   bun scripts/shots/wordthief-shots.ts [--dpr=2]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { thiefPool, thiefPoolLetters } from "../../src/lib/duel/wordThief";
import { checkThiefMoves, generateWordThief, isThiefWord, thiefMovesFrom, thiefWords } from "../../src/lib/duel/wordThief.server";
import { gradeWordThiefAnswer } from "../../src/lib/duel/standard/wordThief.server";
import { thiefKitLog } from "../wordthief-kits";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/new-games-dec-2026");
const dpr = Number(process.argv.find((a) => a.startsWith("--dpr="))?.slice(6) ?? 2);
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const SEED = 77;
const puzzle = generateWordThief(SEED, null);
const answer = thiefKitLog(puzzle, "good", 3);
const extra = gradeWordThiefAnswer(puzzle, answer).extra;

const { origin, close } = await newGamesPage("/wordthief-shots.html", "scripts/shots/wordthief-shots-page.tsx");
mkdirSync(OUT, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const file = (name: string) => {
    const f = `${OUT}/wordthief-${name}-${w}x${h}.png`;
    written.push(f);
    return f;
  };
  const open = async (view: string, startedAgoMs: number) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: false });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => console.log(`page error at ${w}x${h} (${view}):`, String(e)));
    await pg.exposeFunction("__thiefCheck", (m: string) => checkThiefMoves(puzzle, m));
    await pg.addInitScript((s: unknown) => {
      (window as unknown as { __thiefShots: unknown }).__thiefShots = s;
    }, { puzzle, answer, extra, startedAgoMs });
    await pg.goto(`${origin}/wordthief-shots.html?view=${view}`, { waitUntil: "load", timeout: 120_000 });
    return { ctx, pg };
  };
  const tap = async (pg: import("playwright").Page, sel: string) => {
    await pg.locator(sel).first().click();
  };
  // The first letters arriving.
  {
    const { ctx, pg } = await open("stage", 6_600);
    await pg.waitForSelector("[data-thief-stage]", { timeout: 60_000 });
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: file("stage-early") });
    await ctx.close();
  }
  // Mid-round: bank the best word by real taps, then open it for growing and start the longer word, then a refused try.
  {
    const at = 26_000;
    const { ctx, pg } = await open("stage", at);
    await pg.waitForSelector("[data-thief-stage]", { timeout: 60_000 });
    const pool = thiefPoolLetters(puzzle, [], at);
    // A short word the next letters can grow (so the grow picture shows a real one).
    const firsts = thiefMovesFrom(puzzle, [], thiefPool(puzzle, [], at), thiefWords(), false).filter((c) => c.word.length <= 4);
    let best = firsts[0]!;
    let grow = null as null | { word: string };
    for (const c of firsts) {
      const g = thiefMovesFrom(puzzle, [c.word], thiefPool(puzzle, [c.word], at + 2500), thiefWords()).find((x) => x.slot === 0);
      if (g) {
        best = c;
        grow = g;
        break;
      }
    }
    const used = new Set<number>();
    for (const ch of best.word) {
      const t = pool.find((x) => x.letter === ch && !used.has(x.index))!;
      used.add(t.index);
      await tap(pg, `[data-thief-tile="pool-${t.index}"]`);
    }
    await tap(pg, "[data-thief-enter]");
    await pg.waitForSelector(`[data-thief-bank] [data-thief-word="${best.word}"]:not([data-pending])`, { timeout: 10_000 });
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: file("stage-banked") });
    // Grow: the grown word spelled from the banked word's letters and the pool's, one short of Enter.
    if (grow) {
      await pg.waitForTimeout(2600);
      await tap(pg, `[data-thief-bank] [data-thief-word="${best.word}"]`);
      const fromWord = new Set<number>();
      const fromPool = new Set<number>();
      const left = thiefPoolLetters(puzzle, [best.word], at + 2600);
      for (const ch of grow.word) {
        const pos = [...best.word].findIndex((c, i) => c === ch && !fromWord.has(i));
        if (pos >= 0) {
          fromWord.add(pos);
          await tap(pg, `[data-thief-tile="word-${pos}"]`);
        } else {
          const t = left.find((x) => x.letter === ch && !fromPool.has(x.index))!;
          fromPool.add(t.index);
          await tap(pg, `[data-thief-tile="pool-${t.index}"]`);
        }
      }
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: file("stage-grow") });
      await tap(pg, "[data-thief-enter]");
      await pg.waitForSelector(`[data-thief-bank] [data-thief-word="${grow.word}"]:not([data-pending])`, { timeout: 10_000 });
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: file("stage-grown") });
    }
    // A refused try: three pool letters that aren't a word.
    const pool2 = thiefPoolLetters(puzzle, [grow ? grow.word : best.word], at + 5000);
    let tried = pool2.slice(0, 3);
    for (let k = 0; k + 3 <= pool2.length && isThiefWord(tried.map((x) => x.letter).join("")); k++) tried = pool2.slice(k, k + 3);
    for (const t of tried) await tap(pg, `[data-thief-tile="pool-${t.index}"]`);
    await tap(pg, "[data-thief-enter]");
    await pg.waitForSelector('[data-thief-line][data-tone="warn"]', { timeout: 10_000 });
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: file("stage-refused") });
    await ctx.close();
  }
  {
    const { ctx, pg } = await open("reveal", 0);
    await pg.waitForSelector("[data-thief-chips]", { timeout: 60_000 });
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: file("reveal") });
    await ctx.close();
  }
  {
    const { ctx, pg } = await open("intro", 0);
    await pg.waitForSelector("[data-thief-example]", { timeout: 60_000 });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: file("intro") });
    await ctx.close();
  }
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures:\n${written.map((f) => `  ${f}`).join("\n")}`);
process.exit(0);
