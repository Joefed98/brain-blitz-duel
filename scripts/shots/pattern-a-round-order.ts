/**
 * Plays a Pattern part A game's recipe in the running app and writes down the order its end is drawn in: the finish, the
 * performance box, the answer reveal, with the times and the box's own words (a tool, not a check).
 *   bun scripts/shots/pattern-a-round-order.ts <id> --url=<dev server> [--only=win,loss-clock] [--reduced-motion] [--size=375x667]
 */
import { chromium } from "playwright";
import type { PuzzleType } from "../../src/lib/duel/types";
import { newRun, ready, REVEAL } from "./capture";
import { exampleFor } from "./examples";
import type { Recipe } from "./round-ends/recipe";

const args = process.argv.slice(2), opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const id = args.find((a) => !a.startsWith("--")) as PuzzleType, size = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
const recipes = ((await import(`./round-ends/${id}.ts`)) as { default: Record<string, Recipe> }).default;
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
const watch = `(() => { const log = (window.__ends = []); let last = ""; setInterval(() => {
  const box = document.querySelector("[data-round-end-box]"), reveal = document.querySelector(${JSON.stringify(REVEAL)}), fx = document.querySelector(".look-finish, [data-chroma-ending], .skid-board[data-ending], .light-board[data-ending], .topsy-air[data-ending]");
  const now = reveal ? "reveal" : box ? "box " + box.dataset.stage : fx ? "finish" : document.querySelector("[data-game-stage]") ? "play" : "none";
  if (now !== last) log.push({ at: Math.round(performance.now()), now }); last = now;
}, 16); })();`;
await Promise.all(
  (opt("only") ?? "win,loss-clock").split(",").map(async (key) => {
    const recipe = recipes[key]!, full = exampleFor(id), clock = key !== "win";
    const run = await newRun(browser, opt("url")!, id, size, { clock, level: recipe.level ?? null, seed: recipe.seed?.(full), init: watch });
    const { page } = run;
    try {
      await ready(run);
      await recipe.play?.({ page, puzzle: full, wait: (ms) => page.waitForTimeout(ms) });
      if (clock) {
        // To just before the buzzer by the round's own header, then the real clock.
        await page.clock.fastForward(Number(opt("limit") ?? 119) * 1000 - 12_000);
        for (let i = 0; i < 400 && !(await page.locator(".look-finish, [data-chroma-ending], .skid-board[data-ending], .light-board[data-ending], .topsy-air[data-ending]").count()); i++) await page.clock.runFor(250);
      }
      const box = page.locator("[data-round-end-box]");
      for (let i = 0; i < 300 && (await box.getAttribute("data-stage", { timeout: 60 }).catch(() => null)) !== "ready"; i++) await (clock ? page.clock.runFor(50) : page.waitForTimeout(50));
      const said = await box.innerText({ timeout: 2000 }).catch(() => "NO BOX");
      await page.waitForTimeout(1200);
      const under = await page.evaluate(() => {
        const el = document.querySelector("[data-round-end-box] > *")?.getBoundingClientRect(), area = document.querySelector("[data-round-end-box]")?.getBoundingClientRect();
        return el && area ? { box: [el.x, el.y, el.width, el.height].map(Math.round), offCentre: [el.x + el.width / 2 - area.x - area.width / 2, el.y + el.height / 2 - area.y - area.height / 2].map((v) => Math.round(v * 10) / 10), smallest: Math.min(...[...document.querySelectorAll("[data-round-end-box] *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))) } : null;
      });
      await box.getByRole("button").first().click({ timeout: 5000 });
      for (let i = 0; i < 60 && !(await page.locator(REVEAL).count()); i++) await (clock ? page.clock.runFor(100) : page.waitForTimeout(100));
      const log = (await page.evaluate("window.__ends")) as { at: number; now: string }[];
      const from = log.find((l) => l.now !== "none" && l.now !== "play")?.at ?? 0;
      console.log(`${id} ${key} ${size.join("x")}${args.includes("--reduced-motion") ? " reduced" : ""}\n  order: ${log.filter((l) => l.at >= from).map((l) => `${l.now} +${l.at - from}`).join(" > ")}\n  box: ${said.replace(/\n+/g, " | ")}\n  ${JSON.stringify(under)}\n  cues: ${[...new Set(run.cues)].filter((c) => /finish|\.box/.test(c)).join(", ") || "none"}\n  errors: ${run.errors.join("; ") || "none"}`);
    } catch (error) {
      console.log(`${id} ${key}: ${String(error).split("\n")[0]}`);
    } finally {
      await run.close();
    }
  }),
);
await browser.close();
process.exit(0);
