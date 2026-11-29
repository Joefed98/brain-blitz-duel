/**
 * Review screenshots for the landscape board (lane F, desktop size PR 3, 29 Nov 2026; docs/desktop-support.md "Landscape
 * board"): a game's live round at 1366x768 and 1920x1080 (and 1440x900 with --sizes), upright against turned, the panels
 * shown and hidden ("h"), plus a phone (375x667) to show phones unchanged. Drawn through the safe-area harness (the
 * real routes, network stubbed) in practice on a seeded deal, after a few moves so there is something to see.
 *
 *   bun scripts/shots/landscape-shots.ts <game id…> [--out=screenshots/desktop-size-pr3a] [--sizes=1366x768,1920x1080]
 *       [--tag=after] [--keys=ArrowUp,ArrowUp,…] [--wait=1500] [--moments=3] [--upright-only]
 *
 * --moments=n takes n frames a third of a second apart for each shot (a game whose pieces move on the round clock, such
 * as Crazy Golf's windmill sails), named -m1, -m2 and so on.
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock } from "../theme-screens";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const games = args.filter((a) => !a.startsWith("--"));
const out = flag("out") ?? "screenshots/desktop-size-pr3a";
const tag = flag("tag") ?? "after";
const sizes = (flag("sizes") ?? "1366x768,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const keys = (flag("keys") ?? "ArrowUp,ArrowUp,ArrowRight,ArrowUp,ArrowUp,ArrowLeft,ArrowUp").split(",");
const wait = Number(flag("wait") ?? 1500);
const upright = args.includes("--upright-only");
const moments = Number(flag("moments") ?? 1);
mkdirSync(out, { recursive: true });
const chromiumPath = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!chromiumPath) throw new Error("no Chromium (set PLAYWRIGHT_CHROMIUM)");
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-landscape-shots", buildId: "landscape-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: chromiumPath });
try {
  for (const game of games) {
    const puzzles = { [game]: splitPuzzle(withSeededRandom(41, () => generatePuzzle(game as never))).pub };
    const shoot = async (w: number, h: number, land: boolean, touch: boolean, hide: boolean) => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
      await context.addInitScript((r) => {
        (window as unknown as Record<string, unknown>).__harness = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game: r.game } };
        try {
          localStorage.setItem(r.key, "1");
          if (r.land) localStorage.setItem("duelz-landscape:v1", JSON.stringify([r.game]));
        } catch {
          /* none */
        }
      }, { puzzles, key: ONBOARDING_KEY, land, game });
      const page = await context.newPage();
      page.on("pageerror", (e) => console.log(`page error (${game}): ${e.message}`));
      await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
      const ready = page.getByRole("button", { name: /^Ready/ }).first();
      await ready.waitFor({ timeout: 60_000 });
      await ready.click();
      await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1200);
      for (const key of keys) {
        await page.keyboard.press(key);
        await page.waitForTimeout(260);
      }
      if (hide) {
        await page.keyboard.press("h");
        await page.waitForTimeout(400);
      }
      await page.waitForTimeout(wait);
      // The world's scale on screen (CSS px per world unit), from the arena's own box, turned or not (as landscape-check).
      const scale = await page.evaluate(() => {
        const arena = document.querySelector("[data-game-arena]");
        const slot = document.querySelector<HTMLElement>("[data-arena-slot]");
        if (!arena || !slot) return null;
        const r = arena.getBoundingClientRect();
        const worldW = Number(getComputedStyle(slot).getPropertyValue("--arena-w"));
        return (arena.closest("[data-arena-rotor]") ? r.height : r.width) / worldW;
      });
      console.log(`${game} ${w}x${h}${land ? " turned" : ""}${hide ? " hidden" : ""}: scale ${scale?.toFixed(3)}`);
      for (let m = 1; m <= moments; m++) {
        if (m > 1) await page.waitForTimeout(333);
        const file = `${out}/${game}-${w}x${h}${land ? "-turned" : ""}${hide ? "-hidden" : ""}-${tag}${moments > 1 ? `-m${m}` : ""}.png`;
        await page.screenshot({ path: file });
        console.log(file);
      }
      await context.close();
    };
    for (const [w, h] of sizes)
      for (const land of upright ? [false] : [false, true])
        for (const hide of [false, true]) await shoot(w, h, land, false, hide);
    await shoot(375, 667, false, true, false);
  }
} finally {
  await browser.close();
  await server.close();
}
