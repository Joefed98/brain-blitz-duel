/**
 * Word part A: every end played for real in the running app, and the order it came in (a tool, not a check). Prints each
 * phase with its measured length, what the box says, and that Continue opens the answer reveal.
 *
 *   bun scripts/shots/word-a/order.ts --url=<dev server> [--reduced-motion] [<id>|<id>:<end> ...]
 */
import { chromium } from "playwright";

import { OUTCOMES } from "../../../src/lib/roundEnd/outcomes.data";
import type { PuzzleType } from "../../../src/lib/duel/types";
import { newRun, ready, REVEAL, startServer } from "../capture";
import { exampleFor } from "../examples";
import type { Recipes } from "../round-ends/recipe";

const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ids = named.length ? named : ["wordslide", "strikeout", "swapword", "tilegrid", "wordhunt"];
const jobs = ids.flatMap((n) => {
  const [id, end] = n.split(":") as [PuzzleType, string | undefined];
  return (end ? [end] : ["win", ...(OUTCOMES as Record<string, { losses: string[] }>)[id]!.losses.map((c) => `loss-${c}`)]).map((e) => [id, e] as const);
});
const { origin } = await startServer();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function one(id: PuzzleType, end: string): Promise<string> {
  const recipe = ((await import(`../round-ends/${id}.ts`)) as { default: Recipes }).default[end as "win"]!;
  const full = exampleFor(id);
  const run = await newRun(browser, origin, id, [390, 844], { clock: true, level: null, seed: recipe.seed?.(full) });
  const { page } = run;
  try {
    await ready(run);
    await page.evaluate(async () => {
      const m = await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string);
      const log: { phase: string; at: number }[] = ((window as unknown as { __order: unknown }).__order = []) as never;
      const look = () => {
        const now = ["wordslide", "strikeout", "swapword", "tilegrid", "wordhunt"].map((t) => m.roundEndNow(t)).find(Boolean);
        const shown = document.querySelector("[data-round-end-box]") ? "box on screen" : document.querySelector("[data-reveal-score], [data-arcade-reveal]") ? "reveal" : null;
        const phase = now ? `${now.phase} ${now.outcome.result}${now.outcome.cause ? "-" + now.outcome.cause : ""}` : shown ?? "play";
        if (log.at(-1)?.phase !== phase) log.push({ phase, at: Math.round(performance.now()) });
      };
      new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true });
      setInterval(look, 50);
    });
    page.setDefaultTimeout(15_000);
    await recipe.play?.({ page, puzzle: full, wait: (ms) => page.waitForTimeout(ms) });
    if (end === "loss-clock") await page.clock.fastForward(200_000);
    const box = page.locator('[data-round-end-box][data-stage="ready"]');
    await box.waitFor({ timeout: 20_000 });
    const text = await box.evaluate((el) => {
      const b = el.firstElementChild!.getBoundingClientRect();
      const s = document.querySelector("[data-game-stage]")!.getBoundingClientRect();
      const small = [...el.querySelectorAll("dt, dd, p, button, strong")].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).length;
      const cut = [...el.querySelectorAll("dt, dd, p, button, strong")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 6).map((e) => e.textContent);
      const rows = [...el.querySelectorAll("dl > div")].map((d) => `${d.querySelector("dt")?.textContent}=${d.querySelector("dd")?.textContent}`);
      return `[${el.querySelector("strong")?.textContent}; ${rows.join(", ")}; "${el.querySelector("p")?.textContent}"] off centre ${Math.round((b.left + b.right - s.left - s.right) / 2)},${Math.round((b.top + b.bottom - s.top - s.bottom) / 2)}${small ? ` ${small} under 12px` : ""}${cut.length ? ` CUT ${cut.join("|")}` : ""}`;
    });
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.locator(REVEAL).first().waitFor({ timeout: 15_000 });
    const log = await page.evaluate(() => (window as unknown as { __order: { phase: string; at: number }[] }).__order);
    return `${log.map((l, i) => `${l.phase}${log[i + 1] ? ` ${log[i + 1]!.at - l.at}ms` : ""}`).slice(1).join(" > ")} ${text}${run.errors.length ? ` ERRORS ${run.errors.join("; ")}` : ""}`;
  } catch (error) {
    await page.screenshot({ path: `/tmp/order-${id}-${end}.png` }).catch(() => undefined);
    return `MISS ${String((error as Error).message).split("\n")[0]}`;
  } finally {
    await run.close();
  }
}
const work = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) console.log(`${job[0]} ${job[1]}: ${await one(...job)}`);
};
await Promise.all([work(), work()]);
await browser.close();
process.exit(0);
