/**
 * Look fixes M17 (Dec 2026): the room reveal's answer board under Reduce Motion, measured every 100 ms for 3 s and
 * compared with full motion. `bun scripts/shots/fixes-look-m17.ts [--out=<dir>] [type=sudoku] [score=176]`
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const type = flag("type", "sudoku");
const scores = flag("scores", "176,200").split(",").map(Number);
const out = flag("out", ".shots/m17");
mkdirSync(out, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))!;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "fixes-look-m17" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const sizes: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
try {
  for (const viewport of sizes)
    for (const reduced of [false, true])
      for (const score of scores) {
        const vp = { ...viewport, reducedMotion: reduced };
        const screen: ThemeScreen = { name: "reveal", mode: "room", room: room("in_progress", "reveal", { puzzleType: type, answer: "", scores: (slot: number) => (slot === 1 ? score : 120 - slot) }), waitMs: 0, plain: true };
        const { context, page } = await openThemeScreen(browser, server.origin, screen, vp);
        const reads: string[] = [];
        for (let i = 0; i < 40; i++) {
          const r = await page.evaluate(() => {
            const el = document.querySelector<HTMLElement>("[data-answer-reveal] [data-puzzle-cell]")?.parentElement as HTMLElement | null;
            const root = document.querySelector<HTMLElement>("[data-answer-reveal]");
            if (!el) return null;
            const b = el.getBoundingClientRect();
            const st = el.style.transform;
            const pr = el.parentElement?.getBoundingClientRect();
            return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)} ${st} fit=${root?.dataset["fit"] ?? ""}/${root?.dataset["grown"] ?? ""} beat=${root?.dataset["beat"] ?? ""}`;
          });
          reads.push(r ?? "-");
          if (i === 6 || i === 38) await page.screenshot({ path: `${out}/${type}-${viewport.name}-${reduced ? "reduced" : "full"}-${score}-${i}.png` });
          await page.waitForTimeout(100);
        }
        const compact = reads.filter((v, i) => i === 0 || v !== reads[i - 1]);
        console.log(`${viewport.name} ${reduced ? "REDUCED" : "full   "} ${score}: ${compact.join("  →  ")}`);
        await context.close();
      }
} finally {
  await browser.close();
  await server.close();
}
