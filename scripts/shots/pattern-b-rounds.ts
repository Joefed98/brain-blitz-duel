/**
 * Plays whole Practice rounds of the Pattern part B games in the running app by their round-end recipes (round-ends/<id>.ts)
 * and says what came, in order: the finish, the performance box, the answer reveal, with the box's figures beside the
 * stored score the reveal shows. A tool, not a check.
 *
 *   bun scripts/shots/pattern-b-rounds.ts pipes,push --url=http://127.0.0.1:5190 [--ends=win,loss-clock] [--size=390x844]
 *       [--reduced-motion] [--out=.shots/pattern-b-rounds]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

import type { PuzzleType } from "../../src/lib/duel/types";
import { newRun, ready, REVEAL } from "./capture";
import { exampleFor } from "./examples";
import type { Recipes } from "./round-ends/recipe";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const games = args.find((a) => !a.startsWith("--"))!.split(",") as PuzzleType[];
const ends = (opt("ends") ?? "win,loss-clock").split(",");
const [w, h] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
const out = opt("out") ?? ".shots/pattern-b-rounds";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function round(id: PuzzleType, end: string): Promise<string> {
  const recipe = ((await import(`./round-ends/${id}.ts`)) as { default: Recipes }).default[end as "win"]!;
  const full = exampleFor(id) as never;
  const loss = end !== "win", fast = loss || id === "trio";
  const run = await newRun(browser, opt("url")!, id, [w, h], { clock: fast, level: recipe.level ?? null, seed: recipe.seed?.(full) });
  const { page } = run;
  const name = `${out}/${id}-${end}-${w}x${h}${args.includes("--reduced-motion") ? "-still" : ""}`;
  try {
    await ready(run);
    await page.evaluate(async () => {
      const m = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as typeof import("../../src/lib/roundEnd/moment");
      const log: string[] = ((window as never as { __log: string[] }).__log = []);
      const type = document.querySelector("[data-game-stage]")!.closest("[data-game-type]")?.getAttribute("data-game-type") ?? "";
      let last = "", from = 0;
      const look = () => {
        const now = m.roundEndNow((window as never as { __type: string }).__type ?? type);
        const reveal = Boolean(document.querySelector("[data-reveal-score], [data-arcade-reveal]")), box = document.querySelector("[data-round-end-box]");
        const state = [now ? `${now.phase} ${now.outcome.result}${now.outcome.result === "loss" ? ` by ${now.outcome.cause}` : ""}` : "", box ? `box on screen (${box.getAttribute("data-stage")})` : "", reveal ? "REVEAL" : ""].filter(Boolean).join(" + ") || (log.length > 1 && document.querySelector(".look") ? (document.querySelector(".look[data-ending]") ? "last frame held" : log.some((l) => l.endsWith("REVEAL")) ? "a new live board" : "BOARD DROPPED BACK TO PLAY") : log.length > 1 ? "stage gone" : "play");
        if (state !== last) {
          const t = performance.now();
          log.push(`${last ? `${Math.round(t - from)} ms, then ` : ""}${state}`);
          last = state;
          from = t;
        }
        requestAnimationFrame(look);
      };
      look();
    });
    await page.evaluate((t) => void ((window as never as { __type: string }).__type = t), id);
    await page.evaluate(() => void ((window as never as { __liveRound: boolean }).__liveRound = true));
    await recipe.play?.({ page, puzzle: full, wait: (ms) => page.waitForTimeout(ms) });
    const ending = page.locator(".look[data-ending]");
    if (fast) {
      // The clock jumps to a second before the end, then runs as it does for a player.
      for (let i = 0; i < 200 && !(await ending.count()); i++) await page.clock.runFor(1_000);
    }
    await ending.waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_800);
    await page.screenshot({ path: `${name}-1-finish.png` });
    const box = page.locator("[data-round-end-box][data-stage=ready]");
    await box.waitFor({ timeout: 20_000 });
    await page.screenshot({ path: `${name}-2-box.png` });
    const said = (await box.innerText()).replace(/\s*\n\s*/g, " | ");
    const buttons = await box.getByRole("button").count();
    await page.waitForTimeout(3_000);
    const waited = await box.count();
    await box.getByRole("button").first().click();
    await page.locator(REVEAL).first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(2_500);
    await page.screenshot({ path: `${name}-3-reveal.png` });
    const score = await page.locator("[data-reveal-score]").first().evaluate((el) => el.getAttribute("data-reveal-score") || (el as HTMLElement).innerText);
    const left = await page.locator("[data-round-end-box], .look[data-ending]").count();
    if (fast) await page.clock.resume().catch(() => {});
    await page.getByRole("button", { name: "Play again" }).first().click();
    await page.locator(".look:not([data-ending])").first().waitFor({ timeout: 20_000 });
    const log = await page.evaluate(() => (window as never as { __log: string[] }).__log);
    return [`${id} ${end} ${w}x${h}`, `  order: ${log.join(" -> ")}`, `  box: ${said}`, `  reveal's stored score: ${score}; box waited for its button: ${waited === 1 && buttons === 1 ? "yes" : `NO (${waited}, ${buttons})`}; left behind: ${left}; Play again: a live board${run.errors.length ? `; page errors: ${run.errors.join(" / ")}` : ""}`].join("\n");
  } catch (error) {
    await page.screenshot({ path: `${name}-failed.png` }).catch(() => {});
    return `${id} ${end} ${w}x${h}: FAILED ${String((error as Error).message).split("\n").slice(0, 3).join(" ")}`;
  } finally {
    await run.close();
  }
}

const jobs = games.flatMap((g) => ends.map((e) => () => round(g, e)));
await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < jobs.length; i += 3) console.log(await jobs[i]!()); }));
await browser.close();
process.exit(0);
