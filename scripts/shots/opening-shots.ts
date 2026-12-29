/**
 * Review screenshots and timing of the opening (the front door, Dec 2026; a design tool, not a check): the real app at "/"
 * from a production build, the launch screen allowed to play.
 *
 *   bun scripts/shots/opening-shots.ts --dir=<repo root with .output> --tag=after [--out=.shots/opening] [--reduced] [--light]
 *     [--time=20] [--slow=4]
 *
 * Frames: the page's CSS animations are held at each of the signed clip's beats (scaled to the charge's length), then the
 * leaving frames. `--time=N` opens the app N times in a fresh context (`--slow` × CPU) and prints the median time from the
 * page's start to Home fully shown (the launch screen gone) and to its first moment of fading. Run it on the base
 * commit's build and on the branch's.
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { ONBOARDING_KEY } from "../../src/lib/onboarding";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const TAG = arg("tag") ?? "after";
const OUT = `${arg("out") ?? ".shots/opening"}/${TAG}`;
const ORIGIN = arg("origin") ?? "http://127.0.0.1:4173";
const TIME = Number(arg("time") ?? 0);
const SLOW = Number(arg("slow") ?? 1);
const REDUCED = process.argv.includes("--reduced");
const LIGHT = process.argv.includes("--light");
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--disable-blink-features=AutomationControlled"] });
const open = async (w: number, h: number, scale: number) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, reducedMotion: REDUCED ? "reduce" : "no-preference" });
  await context.addInitScript(
    (r) => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      localStorage.setItem(r.key, "1");
      if (r.light) localStorage.setItem("duelz_theme", "light");
      const marks = ((window as unknown as { __open: Record<string, number> }).__open = {});
      const watch = () => {
        const el = document.querySelector("[data-launch]");
        if (el) {
          if (el.hasAttribute("data-leaving")) (marks as Record<string, number>).leaving ??= performance.now();
          if (el.hasAttribute("data-done")) (marks as Record<string, number>).home ??= performance.now();
        }
        requestAnimationFrame(watch);
      };
      watch();
    },
    { key: ONBOARDING_KEY, light: LIGHT },
  );
  const page = await context.newPage();
  if (SLOW > 1) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: SLOW });
  return { context, page };
};
try {
  if (TIME) {
    const runs: { fcp: number; leaving: number; home: number }[] = [];
    for (let i = 0; i <= TIME; i++) {
      const { context, page } = await open(390, 844, 1);
      await page.goto(`${ORIGIN}/`);
      await page.waitForFunction(() => (window as unknown as { __open: { home?: number } }).__open.home !== undefined, undefined, { timeout: 60_000 });
      const run = await page.evaluate(() => ({
        ...((window as unknown as { __open: { leaving: number; home: number } }).__open),
        fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
      }));
      if (i) runs.push(run); // the first open warms the server
      await context.close();
    }
    const mid = (k: "fcp" | "leaving" | "home") => runs.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(runs.length / 2)]!;
    const worst = Math.max(...runs.map((r) => r.home));
    console.log(`${TAG} (CPU ÷${SLOW}, ${TIME} opens): first paint ${mid("fcp").toFixed(0)} ms, Home starts to show ${mid("leaving").toFixed(0)} ms, Home ${mid("home").toFixed(0)} ms (worst ${worst.toFixed(0)} ms)`);
  } else {
    for (const [w, h] of SIZES) {
      const { context, page } = await open(w, h, 2);
      // The app's code held back, so the server's page alone is on screen and its animations can be stepped.
      await page.route("**/*.js", (route) => route.abort());
      await page.goto(`${ORIGIN}/`, { waitUntil: "load" });
      if (LIGHT) await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      const name = (f: string) => `${OUT}/${w}x${h}${LIGHT ? "-light" : ""}${REDUCED ? "-reduced" : ""}-${f}.png`;
      for (const [beat, share] of [["0", 0], ["300", 0.32], ["600", 0.64], ["780", 0.83], ["940", 1]] as const) {
        await page.evaluate((at) => {
          for (const a of document.querySelector("[data-launch]")!.getAnimations({ subtree: true })) {
            a.pause();
            a.currentTime = at;
          }
        }, share * 680 + (share === 1 ? 20 : 0));
        await page.screenshot({ path: name(beat) });
      }
      await context.close();
      // The leaving frames: the real app, the transitions held.
      const live = await open(w, h, 2);
      await live.page.goto(`${ORIGIN}/`);
      await live.page.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 30_000 });
      await live.page.waitForTimeout(800);
      await live.page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("[data-launch]")!;
        el.removeAttribute("data-done");
        for (const a of el.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
        void el.offsetWidth;
        el.setAttribute("data-leaving", "");
        void el.offsetWidth;
        for (const a of el.getAnimations({ subtree: true })) if (a instanceof CSSTransition) a.pause();
      });
      for (const ms of [60, 130, 165]) {
        await live.page.evaluate((t) => document.querySelector("[data-launch]")!.getAnimations({ subtree: true }).forEach((a) => a instanceof CSSTransition && (a.currentTime = t)), ms).catch(() => undefined);
        await live.page.screenshot({ path: name(`leave-${ms}`) });
      }
      await live.context.close();
      const end = await open(w, h, 2);
      await end.page.goto(`${ORIGIN}/`);
      await end.page.waitForTimeout(2500);
      await end.page.screenshot({ path: name("home") });
      await end.context.close();
      console.log(`${w}x${h} shot`);
    }
  }
} finally {
  await browser.close();
}
