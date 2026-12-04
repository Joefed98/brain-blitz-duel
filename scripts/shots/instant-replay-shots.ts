/**
 * The instant replay (stage 4 PR 4.6) on a room's round results: frames for review.
 *
 *   bun scripts/shots/instant-replay-shots.ts [--out=<dir>] [--url=<origin>] [--game=matchup]
 *
 * Opens the replay lab's room results view (/replay-lab?view=results, the room's own results screen with a stored
 * round) at 390x844 and 375x667, dark, 2x, and photographs the replay as it plays: the winner's run, the deciding move
 * at half speed, the hold on the stored score and the slim bar after. Each frame is taken when the broadcast layer's
 * phase is the one wanted (data-replay-broadcast), so the strip shows every state whatever the machine's speed.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

import { CHROMIUM_PATHS } from "../theme-screens";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/instant-replay";
const URL_ARG = args.find((a) => a.startsWith("--url="))?.slice(6);
const GAME = args.find((a) => a.startsWith("--game="))?.slice(7) ?? "matchup";
const PORT = 5187;
mkdirSync(OUT, { recursive: true });

let server: ChildProcess | null = null;
async function origin(): Promise<string> {
  if (URL_ARG) return URL_ARG;
  server = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true });
  const base = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${base}/replay-lab`)).ok) return base;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}

const { chromium } = await import("playwright");
const base = await origin();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [w, h] of [[390, 844], [375, 667]] as const) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: "dark" });
    // A cold dev server compiles the lab first: load it once unmeasured.
    await page.goto(`${base}/replay-lab?view=results&game=${GAME}`, { timeout: 120_000 });
    await page.waitForTimeout(3000);
    await page.goto(`${base}/replay-lab?view=results&game=${GAME}`, { timeout: 120_000 });
    for (const phase of ["play", "slow", "end"] as const) {
      const ok = await page
        .waitForSelector(`[data-replay-broadcast="${phase}"]`, { timeout: 15_000 })
        .then(() => true)
        .catch(() => false);
      if (!ok) {
        console.log(`${w}x${h}: no ${phase} frame`);
        continue;
      }
      await page.screenshot({ path: `${OUT}/replay-${w}x${h}-${phase}.png` });
      console.log(`${w}x${h}: ${phase}`);
    }
    const after = await page.waitForSelector('[data-replay-panel="highlight-done"]', { timeout: 15_000 }).then(() => true).catch(() => false);
    if (after) await page.screenshot({ path: `${OUT}/replay-${w}x${h}-after.png` });
    await page.close();
  }
} finally {
  await browser.close();
  if (server) {
    try {
      process.kill(-(server as ChildProcess).pid!, "SIGTERM");
    } catch {
      /* already gone */
    }
  }
}
