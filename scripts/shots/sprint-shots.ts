/**
 * Hundred Metres' review pictures (Dec 2026, the first half), a tool: the unregistered stage at 375×667 and 390×844 in
 * headless Chromium (scripts/shots/sprint-shots-page.tsx on new-games-page.ts's Vite server, the app's CSS): the starter's
 * "On your marks" and "Set", a race a few seconds in (real presses on the two pads, about 150 ms apart, and a swipe up
 * for the first hurdle), plus the reveal of a kit run and the intro example. Writes
 * screenshots/new-games-dec-2026/sprint-*.png.
 *
 *   bun scripts/shots/sprint-shots.ts [--dpr=2]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateSprint } from "../../src/lib/duel/sprint.server";
import { sprintKitLog } from "../sprint-kits";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/new-games-dec-2026");
const dpr = Number(process.argv.find((a) => a.startsWith("--dpr="))?.slice(6) ?? 2);
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const SEED = 77;
const puzzle = generateSprint(SEED, null);
const answer = sprintKitLog(puzzle, "great", 3);

const { origin, close } = await newGamesPage("/sprint-shots.html", "scripts/shots/sprint-shots-page.tsx");
mkdirSync(OUT, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const file = (name: string) => {
    const f = `${OUT}/sprint-${name}-${w}x${h}.png`;
    written.push(f);
    return f;
  };
  const open = async (view: string, startedAgoMs: number) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: false });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => console.log(`page error at ${w}x${h} (${view}):`, String(e)));
    await pg.addInitScript((s: unknown) => {
      (window as unknown as { __sprintShots: unknown }).__sprintShots = s;
    }, { puzzle, answer, startedAgoMs });
    await pg.goto(`${origin}/sprint-shots.html?view=${view}`, { waitUntil: "load", timeout: 120_000 });
    return { ctx, pg };
  };
  // On your marks.
  {
    const { ctx, pg } = await open("stage", 0);
    await pg.waitForSelector("[data-sprint-stage]", { timeout: 60_000 });
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: file("stage-marks") });
    await ctx.close();
  }
  // Set, then a race: alternate pads from GO, a swipe up from the pad before the first hurdle.
  {
    const { ctx, pg } = await open("stage", puzzle.goMs - 900);
    await pg.waitForSelector("[data-sprint-stage]", { timeout: 60_000 });
    await pg.screenshot({ path: file("stage-set") });
    await pg.waitForTimeout(950);
    const pad = async (side: "L" | "R") => (await pg.locator(`[data-sprint-pad="${side}"]`).boundingBox())!;
    const L = await pad("L");
    const R = await pad("R");
    for (let i = 0; i < 26; i++) {
      const b = i % 2 === 0 ? L : R;
      const x = b.x + b.width / 2;
      const y = b.y + b.height / 2;
      await pg.mouse.move(x, y);
      await pg.mouse.down();
      if (i === 15) {
        await pg.mouse.move(x, y - 40, { steps: 3 });
      }
      await pg.mouse.up();
      await pg.waitForTimeout(140);
    }
    await pg.screenshot({ path: file("stage-race") });
    await ctx.close();
  }
  // The reveal of a kit run, and the intro example.
  {
    const { ctx, pg } = await open("reveal", 0);
    await pg.waitForSelector("[data-shots-page=reveal] *", { timeout: 60_000 });
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: file("reveal") });
    await ctx.close();
  }
  {
    const { ctx, pg } = await open("intro", 0);
    await pg.waitForSelector("[data-sprint-example]", { timeout: 60_000 });
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: file("intro") });
    await ctx.close();
  }
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures:\n${written.map((f) => `  ${f}`).join("\n")}`);
process.exit(0);
