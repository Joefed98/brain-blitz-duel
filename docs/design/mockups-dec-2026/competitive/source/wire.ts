/**
 * The wire's final sheets, from the app's own feed screens: git apply wire.patch first, then bun wire.ts <origin> <out dir> [--scale=1]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { EVENT_FEED_FRAMES } from "../../../../../scripts/screens/event-feed";
import { feedFixtures } from "../../../../../scripts/screens/event-feed-fixture";
import { fixThemeClock, openThemeScreen, type ThemeScreen } from "../../../../../scripts/theme-screens";
const [origin, out] = process.argv.slice(2) as [string, string]; mkdirSync(out, { recursive: true }); fixThemeClock();
const scale = process.argv.includes("--scale=1") ? 1 : 2, b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), F = EVENT_FEED_FRAMES(Date.now()), every = { ...F["page"]!, globals: { ...F["page"]!.globals, __harnessFeed: { feed: feedFixtures(Date.now()).every } } } as ThemeScreen;
const LIST: [string, ThemeScreen, ("panel" | "full")?][] = [["1-home", F["home"]!], ["2-compete", F["compete"]!, "panel"], ["3-page", F["page"]!], ["4-tap", F["tap"]!], ["5-every", every, "full"], ["6-long-home", F["long-home"]!], ["7-long-compete", F["long-compete"]!, "panel"], ["8-solo-home", F["solo-home"]!], ["9-solo-page", F["solo-page"]!]];
const only = process.argv.slice(4).filter((a) => !a.startsWith("--")), jobs = LIST.filter(([id]) => !only.length || only.includes(id)).flatMap((l) => [[390, 844], [375, 667]].map(([w, h]) => ({ l, w: w!, h: h! })));
const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const { l: [id, s, how], w, h } = j, { page, context } = await openThemeScreen(b, origin, s, { name: "w", w, h, scale, reducedMotion: true } as never);
  await page.waitForTimeout(400);
  if (how === "panel") { await page.evaluate(() => scrollTo(0, document.querySelector("[data-feed-panel]")!.getBoundingClientRect().bottom + scrollY + 84 - innerHeight)); await page.waitForTimeout(300); }
  if (how === "full") { await page.setViewportSize({ width: w, height: Math.max(h, await page.evaluate(() => document.documentElement.scrollHeight)) }); await page.waitForTimeout(400); }
  const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".fd-row *, .fd-wire *, .fd-sheet *")].filter((e) => !e.children.length && e.textContent!.trim() && (parseFloat(getComputedStyle(e).fontSize) < 10 || /…/.test(e.textContent!) || e.getBoundingClientRect().right > innerWidth + 1 || (getComputedStyle(e).overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1))).map((e) => e.textContent));
  const tall = await page.evaluate(() => [...new Set([...document.querySelectorAll(".fd-row")].map((e) => Math.round(e.getBoundingClientRect().height)))]);
  console.log(id, w, bad.length ? `LOOK ${bad.join(" | ")}` : "ok", "rows", tall.join(",")); await page.screenshot({ path: `${out}/fW-${id}-${w}x${h}.png` }); await context.close(); } };
await Promise.all([run(), run()]); await b.close(); process.exit(0);
