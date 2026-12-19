/**
 * Three Cups' review pictures (Dec 2026, the first half), a tool: the unregistered stage at 375×667 and 390×844 in
 * headless Chromium (scripts/shots/cups-shots-page.tsx on new-games-page.ts's Vite server, the app's CSS): the charge
 * shown under its cup, the cups mid-swap, the pick window, a wrong pick's result (a real tap on a cup), a round with the
 * 5th cup (the run's ninth round played on its own), plus the reveal of a kit run and the intro example. Writes
 * screenshots/new-games-dec-2026/cups-*.png.
 *
 *   bun scripts/shots/cups-shots.ts [--dpr=2]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateCups } from "../../src/lib/duel/cups.server";
import { CUPS_INTRO_MS, CUPS_LOWER_MS, CUPS_SHOW_MS, cupsAnswerOf, cupsOpenMs, cupsTimeLimitMs } from "../../src/lib/duel/cups";
import { gradeCupsAnswer } from "../../src/lib/duel/standard/cups.server";
import { cupsKitLog } from "../cups-kits";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/new-games-dec-2026");
const dpr = Number(process.argv.find((a) => a.startsWith("--dpr="))?.slice(6) ?? 2);
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const SEED = 77;
const puzzle = generateCups(SEED, null);
const answer = cupsKitLog(puzzle, "good", 3);
const extra = gradeCupsAnswer(puzzle, answer).extra;
// The ninth round (five cups) on its own, for a picture of a late round.
const late = { ...puzzle, rounds: puzzle.rounds.slice(8), timeLimitMs: cupsTimeLimitMs({ rounds: puzzle.rounds.slice(8) }) };
delete (late as { timeLimitMs?: number }).timeLimitMs;
const r0 = puzzle.rounds[0]!;
const open0 = cupsOpenMs(CUPS_INTRO_MS, r0);

const { origin, close } = await newGamesPage("/cups-shots.html", "scripts/shots/cups-shots-page.tsx");
mkdirSync(OUT, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const file = (name: string) => {
    const f = `${OUT}/cups-${name}-${w}x${h}.png`;
    written.push(f);
    return f;
  };
  const open = async (view: string, p: unknown, startedAgoMs: number) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: false });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => console.log(`page error at ${w}x${h} (${view}):`, String(e)));
    await pg.addInitScript((s: unknown) => {
      (window as unknown as { __cupsShots: unknown }).__cupsShots = s;
    }, { puzzle: p, answer, extra, startedAgoMs });
    await pg.goto(`${origin}/cups-shots.html?view=${view}`, { waitUntil: "load", timeout: 120_000 });
    return { ctx, pg };
  };
  const shoot = async (name: string, p: unknown, agoMs: number, wait = "[data-cups-stage]") => {
    const { ctx, pg } = await open("stage", p, agoMs);
    await pg.waitForSelector(wait, { timeout: 60_000 });
    await pg.screenshot({ path: file(name) });
    await ctx.close();
  };
  // The charge under its cup; the cups mid-swap; waiting for a pick.
  await shoot("stage-show", puzzle, CUPS_INTRO_MS + 500);
  await shoot("stage-swap", puzzle, CUPS_INTRO_MS + CUPS_SHOW_MS + CUPS_LOWER_MS + Math.floor(r0.swapMs * 1.5) - 120);
  await shoot("stage-pick", puzzle, open0 + 100);
  // A wrong pick: a real tap on the wrong cup, then the result.
  {
    const { ctx, pg } = await open("stage", puzzle, open0 - 300);
    await pg.waitForSelector('[data-cups-stage][data-phase="pick"]', { timeout: 60_000 });
    const wrong = (cupsAnswerOf(r0) + 1) % r0.cups;
    const box = (await pg.locator(`[data-cups-cup][data-slot="${wrong}"]`).boundingBox())!;
    await pg.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await pg.waitForSelector('[data-cups-hint][data-tone="warn"]', { timeout: 10_000 });
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: file("stage-wrong") });
    await ctx.close();
  }
  // A late round with five cups, mid-swap.
  const lr = late.rounds[0]!;
  await shoot("stage-five-cups", late, CUPS_INTRO_MS + CUPS_SHOW_MS + CUPS_LOWER_MS + Math.floor(lr.swapMs * 2.5) - 80);
  // The reveal of a kit run, and the intro example.
  {
    const { ctx, pg } = await open("reveal", puzzle, 0);
    await pg.waitForSelector("[data-speed-reveal-numbers]", { timeout: 60_000 });
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: file("reveal") });
    await ctx.close();
  }
  {
    const { ctx, pg } = await open("intro", puzzle, 0);
    await pg.waitForSelector("[data-cups-example]", { timeout: 60_000 });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: file("intro") });
    await ctx.close();
  }
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures:\n${written.map((f) => `  ${f}`).join("\n")}`);
process.exit(0);
