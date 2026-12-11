import { existsSync } from "node:fs";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))!;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "fixes-look-m17" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const screen: ThemeScreen = { name: "reveal", mode: "room", room: room("in_progress", "reveal", { puzzleType: process.argv[2] ?? "pipes", answer: "", scores: (s: number) => (s === 1 ? 200 : 119) }), waitMs: 0, plain: true };
  const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: "390x844", w: 390, h: 844, reducedMotion: process.argv[3] !== "full" });
  await page.waitForTimeout(2500);
  const probe = () => page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-answer-reveal] [style*='transform']");
    const root = document.querySelector<HTMLElement>("[data-answer-reveal]")!;
    return { t: el?.style.transform ?? "none", rect: el ? Math.round(el.getBoundingClientRect().width) : 0, rootH: root.clientHeight, anims: document.getAnimations().length };
  });
  console.log("settled", JSON.stringify(await probe()));
  if (process.argv[4] === "notrans") await page.addStyleTag({ content: "*,::before,::after{transition:none !important}" });
  if (process.argv[4] === "noanim") await page.addStyleTag({ content: "*,::before,::after{animation:none !important}" });
  if (false) console.log(JSON.stringify(await page.evaluate(() => document.getAnimations().map((a) => ({ type: a.constructor.name, name: (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName, el: (a.effect as KeyframeEffect).target?.tagName + "." + String((a.effect as KeyframeEffect).target?.className).slice(0, 40), state: a.playState })))));
  console.log(await page.evaluate(() => { const r = document.querySelector<HTMLElement>("[data-answer-reveal]")!; return `root data fit=${r.dataset["fit"]} grown=${r.dataset["grown"]}`; }));
  await page.evaluate(() => { const sw = document.querySelector("[data-solution-switch]"); sw?.setAttribute("data-solution-view", sw.getAttribute("data-solution-view") === "yours" ? "solution" : "yours"); });
  await page.waitForTimeout(400);
  console.log("after refit", JSON.stringify(await probe()));
  await page.evaluate(() => { const sw = document.querySelector("[data-solution-switch]"); sw?.setAttribute("data-solution-view", "solution"); });
  await page.waitForTimeout(400);
  console.log("after refit2", JSON.stringify(await probe()));
  await context.close();
} finally { await browser.close(); await server.close(); }
