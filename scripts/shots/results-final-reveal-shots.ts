/**
 * The winner reveal's beats (24 Dec 2026) beside the signed mockup's: the charge, the dark hold, the light, the winner's
 * landing, 2nd place. A tool, not a check:
 *   bun scripts/shots/results-final-reveal-shots.ts <out dir> [--at=375x667] [--screen="results: winner reveal, six"] [--reduced]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { closeFinish, scenePlan } from "../../src/lib/fx/showTimings";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";
import resultsScreens from "../screens/results-final";

const args = process.argv.slice(2);
const flag = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = args.find((a) => !a.startsWith("--")) ?? "shots";
const name = flag("screen") ?? "results: winner reveal, six";
const tag = name.replace(/[^a-z0-9]+/gi, "-");
mkdirSync(out, { recursive: true });
fixThemeClock();
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-results-reveal", buildId: "results-final-reveal" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))! });
try {
  const screen = resultsScreens().find((s) => s.name === name)!;
  const at = (ahead: number) => {
    const r = (screen.room as () => { duel: Record<string, unknown>; players: unknown[]; results: { player_slot: number; score: number }[] })();
    const start = Date.now() + ahead;
    r.duel["phase_started_at"] = new Date(start).toISOString();
    r.duel["round_started_at"] = r.duel["phase_started_at"];
    return { r, start };
  };
  const totals = (r: ReturnType<typeof at>["r"]) => {
    const by = new Map<number, number>();
    for (const x of r.results) by.set(x.player_slot, (by.get(x.player_slot) ?? 0) + x.score);
    return [...by.values()].sort((a, b) => b - a);
  };
  // One page first, to warm the dev server.
  await (await openThemeScreen(browser, server.origin, screen, { name: "warm", w: 390, h: 844 })).context.close();
  await Promise.all(
    (flag("at") ?? "390x844,375x667").split(",").map(async (size) => {
      const [w, h] = size.split("x").map(Number) as [number, number];
      const { r, start } = at(3_000);
      const list = totals(r);
      const plan = scenePlan(list.length, closeFinish(list));
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, room: () => r as never, waitMs: 0 }, { name: size, w, h, ...(args.includes("--reduced") ? { reducedMotion: true } : {}) });
      const beats: [string, number][] = [
        ["1-peak", plan.goldStop - 800],
        ["2-hold", plan.winnerName - 850],
        ["3-light", plan.winnerName - 330],
        ["4-impact", plan.winnerName + 260],
        ["5-settled", plan.secondName - 100],
        ["6-silver", plan.secondName + 700],
      ];
      for (const [beat, ms] of beats) {
        const wait = start + ms - Date.now();
        if (wait < -100) console.log(`late for ${beat} by ${-wait} ms`);
        await page.waitForTimeout(Math.max(0, wait));
        await page.screenshot({ path: `${out}/${tag}-${beat}-${size}.png` });
      }
      await context.close();
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
