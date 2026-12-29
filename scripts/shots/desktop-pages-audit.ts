/**
 * The pages half of the desktop and TV audit (docs/audit-dec24/desktop-tv.md): Home, every tab and a room's screens
 * between rounds, at the three desktop sizes with a mouse, from the theme checks' own screens (allThemeScreens).
 *   bun scripts/shots/desktop-pages-audit.ts --out=<dir> [--sizes=…] [--part=k/n] [--list] [name fragments…]
 * Each shot reports text under 12 px, text cut with an ellipsis, boxes past the window and page errors (pages.jsonl).
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { chromiumPath } from "../arcade-viewport-lib";
import { allThemeScreens } from "../area-screens";
import { startSafeAreaServer } from "../safe-area-server";
import { openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = opt("out", "screenshots/desktop-tv-audit");
const [k, n] = opt("part", "1/1").split("/").map(Number) as [number, number];
const sizes = opt("sizes", "1280x720,1440x900,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const wanted = args.filter((a) => !a.startsWith("--"));

const NAMED = [
  "home: an account with rated play", "home: a new guest", "home: rooms", "home s10: today", "desktop: home, jump back in",
  "games s10: shelves", "games s10: All", "practice list, arcade side", "compete s10: the standing", "compete s10: the week", "compete s10: not open",
  "shop s10: the front", "shop s10: try-on, a game skin", "you s10: the card", "you s10: stars by game", "nav: more", "settings sheet", "settings, sound",
  "friends, list", "leaderboards, joulz rating", "daily, before playing", "daily results", "daily board, today", "pass, premium", "challenge, round leaderboard",
  "customise, games", "rated, home", "rated, searching", "rated, vs live", "rated, result won", "account, sign in", "welcome: puzzle or arcade", "tournaments",
];
const ROOM_PHASES: [string, string, string, Record<string, unknown>?][] = [
  ["lobby", "waiting", "starting"], ["prepare", "in_progress", "starting"], ["title", "in_progress", "round_title"], ["intro", "in_progress", "intro"],
  ["puzzle", "in_progress", "puzzle"], ["reveal", "in_progress", "reveal"], ["result", "in_progress", "result"], ["standings", "in_progress", "standings"],
  ["final-held", "in_progress", "result", { finalRound: true }], ["winner", "in_progress", "winner_reveal", { finalRound: true }], ["podium", "finished", "winner_reveal", { finalRound: true }],
];
const all = await allThemeScreens();
const named = NAMED.map((f) => all.find((s) => s.name.startsWith(f))).filter((s): s is ThemeScreen => !!s && !/light/.test(s.name));
const rooms = [2, 16].flatMap((players) =>
  ROOM_PHASES.map(([name, status, phase, extra]): ThemeScreen => ({ name: `room ${players}p ${name}`, mode: "room", plain: true, room: room(status as never, phase, { players, arcade: true, arcadeType: "breaker", rounds: 3, ...extra } as never), waitMs: /winner/.test(name) ? 9500 : 3500 })),
);
const list = [...named, ...rooms].filter((s) => !wanted.length || wanted.some((w) => s.name.includes(w)));
if (args.includes("--list")) {
  console.log(list.map((s) => s.name).join("\n"), `\nmissing: ${NAMED.filter((f) => !all.some((s) => s.name.startsWith(f))).join(" | ")}`);
  process.exit(0);
}
const measure = () => {
  const shown = (el: Element) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 1;
  const els = [...document.querySelectorAll("body *")].filter(shown);
  const texts = els.filter((el) => [...el.childNodes].some((c) => c.nodeType === 3 && (c.textContent ?? "").trim()));
  const scale = (el: Element) => (el instanceof HTMLElement && el.offsetHeight ? el.getBoundingClientRect().height / el.offsetHeight : 1);
  return {
    small: [...new Map(texts.map((el) => [(el.textContent ?? "").trim().slice(0, 30), Math.round(parseFloat(getComputedStyle(el).fontSize) * scale(el) * 10) / 10] as const).filter(([, px]) => px < 12))].slice(0, 30),
    cut: els.filter((el) => { const s = getComputedStyle(el); return s.overflowX !== "visible" && (s.textOverflow === "ellipsis" || texts.includes(el)) && el.scrollWidth > el.clientWidth + 1; }).map((el) => `${el.className.toString().slice(0, 40)}: ${(el.textContent ?? "").trim().slice(0, 40)}`).slice(0, 12),
    off: els.filter((el) => el.matches("button, a, input") && (el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1)).map((el) => (el.textContent ?? "").trim().slice(0, 30)).slice(0, 10),
    page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
  };
};
mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-pages-audit-${k}`, buildId: "desktop-pages-audit" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const jobs = list.flatMap((screen) => sizes.map((size) => ({ screen, size }))).filter((_, i) => i % n === k - 1);
let next = 0;
const work = async () => {
  for (let job = jobs[next++]; job; job = jobs[next++]) {
    const { screen, size } = job;
    const file = `page-${screen.name.replace(/[^a-z0-9]+/gi, "-").slice(0, 50)}-${size.join("x")}`;
    let opened: Awaited<ReturnType<typeof openThemeScreen>> | null = null;
    try {
      opened = await openThemeScreen(browser, server.origin, screen, { name: size.join("x"), w: size[0], h: size[1], desktop: true } as never);
      const { page } = opened;
      await page.waitForTimeout(screen.waitMs ?? 1500);
      await page.screenshot({ path: `${out}/${file}.png` });
      appendFileSync(`${out}/pages.jsonl`, `${JSON.stringify({ file, name: screen.name, size: size.join("x"), ...(await page.evaluate(measure)) })}\n`);
      console.log(file);
    } catch (e) {
      console.log(`FAILED ${file}: ${String(e).slice(0, 200)}`);
    }
    await opened?.context.close();
  }
};
await Promise.all([work(), work(), work()]);
await browser.close();
await server.close();
process.exit(0);
