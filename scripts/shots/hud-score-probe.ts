/**
 * Which arcade games' canvas HUD already shows the run's score (stage 2a PR 2, 29 Nov 2026). A design tool, not a check.
 *
 *   bun scripts/shots/hud-score-probe.ts --url=<origin> [--games=a,b] [--out=<file.json>]
 *
 * Opens each arcade game in practice at 1366x768, where the arena's panel lists the values the HUD painters note
 * (data-arena-hud-item: the same values a phone's HUD draws in the world, src/lib/arcade/hudPlacement.ts), presses Ready,
 * lets the run play 3 s with no input and records the HUD items (label and value), any score-like text in the stage's DOM
 * and the Cabinet's live run score. The result decides lib/gameFrame/scoreBug.ts HUD_SHOWS_SCORE.
 */
import { writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../../src/lib/duel/registry";
import { isPlayable } from "../../src/lib/duel/catalogue";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = (opt("url") ?? "").replace(/\/$/, "");
if (!origin) throw new Error("--url=<origin> is required");
const OUT = opt("out") ?? ".shots/hud-score-probe.json";
const CHROMIUM = process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium";
const named = opt("games")?.split(",");
const games = (named ?? ACTIVE_PUZZLE_TYPES.filter((t) => isPlayable(t) && (puzzleDef(t).arcadeRun || puzzleDef(t).category === "arcade"))) as string[];

const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
const results: Record<string, unknown>[] = [];
for (const game of games) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  try {
    await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    const seen = await page.evaluate(() => ({
      hud: Array.from(document.querySelectorAll("[data-arena-hud-item]")).map((li) => ({
        item: li.getAttribute("data-arena-hud-item"),
        text: (li.textContent ?? "").trim().replace(/\s+/g, " "),
        main: li.hasAttribute("data-main"),
      })),
      run: document.querySelector("[data-cab-run-score]")?.textContent ?? null,
      stageText: Array.from(document.querySelectorAll("[data-game-stage] *"))
        .filter((el) => el.children.length === 0 && /\b(score|points|pts|total)\b/i.test(el.textContent ?? ""))
        .map((el) => (el.textContent ?? "").trim().slice(0, 40))
        .slice(0, 6),
    }));
    results.push({ game, ...seen, errors });
  } catch (e) {
    results.push({ game, failed: String((e as Error).message ?? e).split("\n")[0], errors });
  }
  console.log(JSON.stringify(results[results.length - 1]));
  await context.close();
}
await browser.close();
writeFileSync(OUT, JSON.stringify(results, null, 2));
