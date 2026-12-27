/** Observable controls and line deadlines on the real stages, with only the network edge stubbed. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { pinPrePuzzlesA } from "../src/lib/duel/puzzlesA";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { withSeededRandom } from "../src/lib/duel/random";
import { chromium } from "playwright";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "./theme-screens";

// Ballpark here is the ruler with fifteen numbers to place, ballparkRev 2 (ballparkRev 3: puzzles-a-check).
pinPrePuzzlesA(true);
const executablePath = CHROMIUM_PATHS.find((p): p is string => !!p && existsSync(p));
assert(executablePath);
const url = process.argv.find((arg) => arg.startsWith("--url="))?.slice(6);
const server = url
  ? { origin: url, close: async () => {} }
  : await startSafeAreaServer({
      cacheDir: "node_modules/.vite-number-input",
      buildId: "number-input",
    });
const browser = await chromium.launch({ executablePath });
async function open(
  game: "numline" | "kakuro" | "balance",
  desktop = false,
  reducedMotion = false,
) {
  const puzzle = withSeededRandom(41, () => splitPuzzle(generatePuzzle(game, {})).pub);
  return openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { game },
      plain: true,
      go: async (page) => {
        await page.getByRole("button", { name: /^Ready/i }).click();
        await page.locator("[data-game-stage]").waitFor();
      },
    },
    { name: "short", w: 375, h: 667, desktop, reducedMotion },
    async (ctx) => {
      await ctx.addInitScript((puzzle) => {
        let state: { puzzles: Record<string, unknown> };
        Object.defineProperty(window, "__harness", {
          configurable: true,
          get: () => state,
          set: (value) => {
            state = value;
            state.puzzles[puzzle.type] = puzzle;
          },
        });
      }, puzzle);
    },
  );
}
try {
  for (const reduced of [false, true]) {
    const { context, page } = await open("numline", false, reduced);
    const ruler = page.locator("[data-ruler]");
    await ruler.waitFor();
    const bounds = await ruler.boundingBox();
    assert(bounds);
    // Freeze only after mount so font and viewport measurements have settled.
    const t = await page.evaluate(() => Date.now());
    await page.clock.install({ time: t });
    await page.clock.pauseAt(t + 1000);
    const mark = () =>
      page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    const place = page.getByRole("button", { name: "Place", exact: true });
    for (let line = 0; line < 3; line++) {
      for (let i = 0; i < 5; i++) {
        await mark();
        const box = await place.boundingBox();
        assert(box && (await place.isEnabled()));
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      }
      if (line === 2) break;
      await page.clock.fastForward(1499);
      await mark();
      assert(await place.isDisabled());
      assert.equal(await page.locator("[data-numline-placed]").count(), 5);
      await page.clock.fastForward(1);
      await page.waitForFunction(
        () => !document.querySelector("[data-numline-placed]"),
        undefined,
        { polling: 20, timeout: 3000 },
      );
    }
    await page.clock.fastForward(50);
    const submissions = await page.evaluate(() => (window as any).__harness.submissions);
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].answer.split("\x1e")[0].split(",").length, 15);
    console.log(
      "PASS Ballpark",
      reduced ? "reduced" : "motion",
      "two 1500 ms holds, one submission",
    );
    await context.close();
  }
  for (const desktop of [false, true]) {
    const { context, page } = await open("kakuro", desktop);
    const cell = page.locator("[data-kakuro-cell]").first();
    const select = () => (desktop ? cell.click() : cell.tap());
    const key = async (name: string, selector: string) => {
      if (desktop) await page.keyboard.press(name);
      else await page.locator(selector).tap();
    };
    await select();
    await key("p", ".kakuro-pencil");
    await key("1", ".kakuro-key:first-child");
    assert.equal(await cell.locator(".kakuro-marks").textContent(), "1");
    await key("p", ".kakuro-pencil");
    await key("2", ".kakuro-key:nth-child(2)");
    await select();
    await key("3", ".kakuro-key:nth-child(3)");
    assert.equal(await cell.locator(".kakuro-digit").textContent(), "3");
    await select();
    await key("Backspace", ".kakuro-pad button:last-child");
    assert.match((await cell.getAttribute("aria-label")) ?? "", /empty/);
    console.log("PASS Kakuro", desktop ? "keyboard" : "touch");
    await context.close();
  }
  const { context, page } = await open("balance");
  const cup = page.locator('[data-tray-cup="0"]');
  const free = page.locator('.balance-notch[aria-disabled="false"]');
  await cup.tap();
  await free.first().tap();
  const hung = page.locator('[data-bell-tray="0"] button');
  await hung.tap();
  await free.last().tap();
  await hung.tap();
  await hung.tap();
  await cup.waitFor();
  console.log("PASS Counterweight hang, move and return");
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
