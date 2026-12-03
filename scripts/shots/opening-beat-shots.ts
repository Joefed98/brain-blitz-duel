/**
 * The puzzle reveal's opening beat (stage 4 follow-up, src/lib/results/openingBeat.ts): frames for review.
 *
 *   bun scripts/shots/opening-beat-shots.ts [--out=<dir>] [--type=sudoku]
 *
 * Opens the room harness's answer reveal (scripts/theme-screens.ts) with the beat allowed under automation
 * (__DUELZ_ALLOW_REVEAL_BEAT__) and holds it at each frame's time (__DUELZ_REVEAL_BEAT_AT__, check-only), at 375x667 and
 * 390x844, dark, 2x: frame-<w>x<h>-<ms>.png and frame-<w>x<h>-settled.png; the arcade reveal's sequence (a Gemstone
 * room reveal at 194) the same way, arcade-<w>x<h>-<ms>.png. Then one real-time pass (nothing held) on a
 * room reveal, recording the beat's states inside the page with the room's own countdown at each: room-timeline.json
 * and room-settled.png, so the beat is seen to end well inside the room's reveal.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/opening-beat";
const TYPE = args.find((a) => a.startsWith("--type="))?.slice(7) ?? "sudoku";
const FRAMES = [0, 300, 450, 650, 900];
mkdirSync(OUT, { recursive: true });

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-opening-beat", buildId: "opening-beat-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
// The reveal's start: the held frames start it a minute ahead (a cold dev server takes ~20 s to draw the page, and a
// room reveal with no time left never plays the beat); the real-time room pass, on a warm server, starts it as it opens.
const screen = (held: number | null): ThemeScreen => ({
  name: `${TYPE} opening beat`,
  mode: "room",
  room: () => {
    const r = room("in_progress", "reveal", { puzzleType: TYPE, answer: "" })();
    r.duel.phase_started_at = new Date(Date.now() + (held === null ? 2500 : 60_000)).toISOString();
    return r;
  },
  waitMs: 0,
  plain: true,
  globals: { __DUELZ_ALLOW_REVEAL_BEAT__: true, ...(held === null ? {} : { __DUELZ_REVEAL_BEAT_AT__: held }) },
});
// The arcade reveal's sequence (PR 4.3): a 6-player room's Gemstone reveal with my stored score 194 (Charged,
// Supercharged and Overload on the way), held at its moments.
const ARCADE_SCORE = 194;
const ARCADE_FRAMES = [300, 760, 1100, 1500, 2050];
const arcadeScreen = (held: number): ThemeScreen => ({
  name: "arcade reveal sequence",
  mode: "room",
  room: () => {
    const r = room("in_progress", "reveal", { arcade: true, players: 6, answer: "", scores: (slot) => (slot === 1 ? ARCADE_SCORE : 190 - slot * 13) })();
    r.duel.phase_started_at = new Date(Date.now() + 60_000).toISOString();
    return r;
  },
  waitMs: 0,
  plain: true,
  globals: { __DUELZ_ALLOW_REVEAL_BEAT__: true, __DUELZ_REVEAL_BEAT_AT__: held },
});
const frames = (page: import("playwright").Page) => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

try {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    const { context, page } = await openThemeScreen(browser, server.origin, screen(0), { name: `${w}x${h}`, w, h, scale: 2 });
    try {
      await page.waitForSelector("[data-opening-beat]", { timeout: 15_000 });
      // Held frames let real time run on, so the hero's own moment (1.65 s after the score, after the beat in play)
      // would fire mid-strip: its layer is hidden for these stills only.
      await page.addStyleTag({ content: "[data-celebration-layer]{visibility:hidden!important}" });
      for (const at of FRAMES) {
        await page.evaluate((v) => ((window as unknown as Record<string, number>).__DUELZ_REVEAL_BEAT_AT__ = v), at);
        await frames(page);
        await page.waitForTimeout(at >= 550 ? 450 : 120); // the tier word's light runs on its own clock
        await page.screenshot({ path: `${OUT}/frame-${w}x${h}-${String(at).padStart(4, "0")}.png` });
      }
      await page.evaluate(() => ((window as unknown as Record<string, number>).__DUELZ_REVEAL_BEAT_AT__ = 5000));
      await page.waitForSelector("[data-opening-beat]", { state: "detached", timeout: 5000 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/frame-${w}x${h}-settled.png` });
      console.log(`frames ${w}x${h}`);
    } finally {
      await context.close();
    }
  }
  // The arcade reveal's sequence, at 390x844 and 375x667.
  for (const [w, h] of [[390, 844], [375, 667]] as const) {
    const { context, page } = await openThemeScreen(browser, server.origin, arcadeScreen(0), { name: `${w}x${h}`, w, h, scale: 2 });
    try {
      await page.waitForSelector("[data-reveal-tier]", { state: "attached", timeout: 60_000 }).catch(async (e) => {
        // a cold dev server compiles the arcade reveal first; if it never comes, keep what was on screen
        await page.screenshot({ path: `${OUT}/arcade-${w}x${h}-missing.png` });
        throw e;
      });
      await page.addStyleTag({ content: "[data-celebration-layer]{visibility:hidden!important}" });
      for (const at of ARCADE_FRAMES) {
        await page.evaluate((v) => ((window as unknown as Record<string, number>).__DUELZ_REVEAL_BEAT_AT__ = v), at);
        await frames(page);
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${OUT}/arcade-${w}x${h}-${String(at).padStart(4, "0")}.png` });
      }
      await page.evaluate(() => ((window as unknown as Record<string, number>).__DUELZ_REVEAL_BEAT_AT__ = 9000));
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/arcade-${w}x${h}-settled.png` });
      console.log(`arcade ${w}x${h}`);
    } finally {
      await context.close();
    }
  }
  // One room reveal in real time: the beat's states, recorded inside the page from its first frame (a MutationObserver
  // on data-beat), each with the room's own "results in N s" countdown at that moment.
  const record = (context: import("playwright").BrowserContext) =>
    context.addInitScript(() => {
      const log: { ms: number; beat: string | null; countdown: string | null }[] = [];
      (window as unknown as { __beatLog: typeof log }).__beatLog = log;
      const t0 = performance.now();
      new MutationObserver((list) => {
        for (const m of list) {
          if (m.attributeName !== "data-beat") continue;
          const el = m.target as HTMLElement;
          log.push({
            ms: Math.round(performance.now() - t0),
            beat: el.getAttribute("data-beat"),
            countdown: /results in (\d+)\s*s/i.exec(document.body?.innerText ?? "")?.[1] ?? null,
          });
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-beat"] });
    });
  const { context, page } = await openThemeScreen(browser, server.origin, screen(null), { name: "390x844", w: 390, h: 844, scale: 2 }, record);
  try {
    await page.waitForTimeout(4000);
    const log = await page.evaluate(() => (window as unknown as { __beatLog: unknown[] }).__beatLog);
    writeFileSync(`${OUT}/room-timeline.json`, `${JSON.stringify(log, null, 1)}\n`);
    await page.screenshot({ path: `${OUT}/room-settled.png` });
    console.log(`room: ${JSON.stringify(log)}`);
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
