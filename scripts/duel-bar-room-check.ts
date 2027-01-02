/**
 * duel-bar-room-check (2 Jan 2027; docs/rated/score-bar.md): a ranked game is the size it is in Practice. Every game Ranked deals
 * (RANKED_ROSTER) is opened twice on one and the same board, in the app's own Practice screen and in its own ranked room with the
 * score bar up (scripts/safe-area-harness.tsx), and measured at five phone sizes, one of them with a notch and a home bar.
 *
 *   1. the play area, the board, every picture on it and everything that can be tapped stand in the same place at the same size in
 *      Ranked as in Practice;
 *   2. the bar is 52 px, edge to edge, and ends where the game starts; its menu gives the finger 44 px;
 *   3. no word in the bar is cut or under 10 px, with the longest names;
 *   4. an event slides over the bar and away: the scores show again, the game never moves, and the timer and the menu stay clear.
 *
 *   bun scripts/duel-bar-room-check.ts [game…] [--part=k/n] [--shots=<folder>] [--report]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { showPracticeSide } from "./practice-side-lib";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, partOf, room, type ThemeScreen } from "./theme-screens";
import { isArcadeScreenType } from "../src/components/duel/PhoneShell";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { RANKED_ROSTER } from "../src/lib/duel/rankedRoster";
import type { PuzzleType } from "../src/lib/duel/types";

const argv = process.argv.slice(2);
const REPORT = argv.includes("--report");
const SHOTS = argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const ONLY = argv.filter((a) => !a.startsWith("--")) as PuzzleType[];
/** Width, height, and the notch and home bar of a phone that draws under them. */
const SIZES = [[375, 667, 0, 0], [390, 844, 0, 0], [360, 640, 0, 0], [430, 932, 0, 0], [390, 844, 47, 34]] as const;
/** The live header's height (header-line.css), and the bar's. */
const BAR_PX = 52;
const TAP_PX = 44;

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

type Box = { n: string; x: number; y: number; w: number; h: number };
/** The play area, and everything in it that is the board, a picture or a control. */
const play = (): Box[] => {
  const region = document.querySelector("[data-game-region]")!;
  const box = (e: Element, n: string) => { const r = e.getBoundingClientRect(); return { n, x: r.x, y: r.y, w: r.width, h: r.height }; };
  const inner = [...region.querySelectorAll("[data-game-stage], [data-game-arena], [data-stage-column], [data-game-controls], [data-thumb-row], canvas, button, input, [role=button], [data-pointer-index]")];
  // What a game shows for a part of its round only says when it was measured: Circuit Duel's swap button, there until the current moves
  // (its rail is measured), and the small pictures in a board's own head (Bonk's hats, now and next).
  const passing = (e: Element) => (e.getAttribute("aria-label") ?? "").startsWith("Move Overdrive") || (e.tagName === "CANVAS" && e.getBoundingClientRect().width < region.getBoundingClientRect().width / 3);
  // By place, not by what stands there: Ascend's numbers change slots as it goes, and the slots are what must match.
  const parts = inner.filter((e) => !passing(e)).map((e) => box(e, `${e.tagName.toLowerCase()}${e.hasAttribute("data-game-arena") ? " (the board)" : ""}`)).filter((b) => b.w > 0 && b.h > 0);
  return [box(region, "play area"), ...parts.sort((a, b) => a.n.localeCompare(b.n) || Math.round(a.y - b.y) || Math.round(a.x - b.x))];
};
/** The same, once it stands still: a row of numbers may be sliding, a button rising. */
async function settled(page: Page): Promise<Box[]> {
  let last = await page.evaluate(play);
  for (let i = 0, same = 0; i < 40 && same < 4; i++) {
    // Two drawn frames and a little more, so a new size has reached the game before it is read.
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    await page.waitForTimeout(80);
    const next = await page.evaluate(play);
    same = JSON.stringify(next) === JSON.stringify(last) ? same + 1 : 0;
    last = next;
  }
  return last;
}
const head = () => {
  const bar = document.querySelector(".duel-bar")!;
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const texts = [...bar.querySelectorAll<HTMLElement>("*")].filter((e) => !e.closest("button, .sr-only") && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim()));
  const top = (e: Element) => { const r = e.getBoundingClientRect(); const at = document.elementFromPoint(r.x + r.width - 8, r.y + r.height / 2); return Boolean(at && (e.contains(at) || at.contains(e))); };
  const menu = bar.querySelector("[data-game-menu-button]")!;
  return {
    bar: box(bar), menu: box(menu), menuClear: top(menu), timer: box(bar.querySelector(".dsb-timer")!), slot: box(bar.querySelector("[data-event-slot]")!),
    texts: texts.map((e) => ({ text: e.textContent ?? "", px: parseFloat(getComputedStyle(e).fontSize), cut: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" })),
  };
};

async function sizes(page: Page, each: (id: string, w: number) => Promise<void>): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  for (const [w, h, top, bottom] of SIZES) {
    await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top, bottom } } as never);
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    await each(`${w}x${h}${top ? " with a notch" : ""}`, w);
  }
}

async function one(browser: Browser, origin: string, type: PuzzleType): Promise<void> {
  const ranked = room("in_progress", "puzzle", isArcadeScreenType(type) ? { players: 2, arcade: true, arcadeType: type } : { players: 2, puzzleType: type })();
  ranked.players.forEach((p, i) => (p.display_name = ["WarMachineMMXXVI", "WWWWWWWWMMMMMMMM"][i]!));
  const board = ranked.duel.puzzles_public[ranked.duel.current_round - 1]!;
  const view = { name: "375x667", w: 375, h: 667 };
  const open = (screen: Partial<ThemeScreen>, prepare?: Parameters<typeof openThemeScreen>[4]) =>
    openThemeScreen(browser, origin, { name: type, mode: "practice", plain: true, waitMs: 200, ...screen } as ThemeScreen, view, prepare);
  const before = new Map<string, Box[]>();
  const shells: Awaited<ReturnType<typeof open>>[] = [];
  try {
    check(board.type === type, `${type}: the round is the game asked for (${board.type})`);
    const practice = await open({});
    shells.push(practice);
    await practice.page.evaluate(([t, p]) => { (window as unknown as { __harness: { puzzles: Record<string, unknown> } }).__harness.puzzles[t] = p; }, [type, board] as const);
    await showPracticeSide(practice.page, type, 60_000);
    await practice.page.getByRole("button", { name: gameDisplayName(type), exact: true }).first().click({ timeout: 60_000 });
    await practice.page.locator(`[data-game-page-play="${type}"]`).first().click({ timeout: 60_000 });
    await practice.page.waitForSelector("[data-game-region] [data-game-stage]", { timeout: 60_000 });
    await practice.page.waitForTimeout(500);
    await sizes(practice.page, async (id) => {
      before.set(id, await settled(practice.page));
      if (SHOTS) await practice.page.screenshot({ path: `${SHOTS}/${type}-${id.replaceAll(" ", "-")}-practice.png` });
    });

    const rankedRoom = async () => {
      // One page at a time: the one before has been measured.
      for (const s of shells.splice(0)) await s.context.close();
      // Its clock starts now, not when the board was dealt.
      ranked.duel.phase_started_at = ranked.duel.round_started_at = new Date(Date.now() + 500).toISOString();
      const match = await open({ mode: "room", room: () => ranked, globals: {} }, async (c) => {
        await c.addInitScript(() => sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-000000000001"));
      });
      shells.push(match);
      await match.page.waitForSelector(".duel-bar [data-event-slot]", { timeout: 60_000 });
      await match.page.waitForTimeout(500);
      return match.page;
    };
    let page = await rankedRoom();
    await sizes(page, async (size, w) => {
      const id = `${type} ${size}`;
      const [was, now, on] = [before.get(size)!, await settled(page), await page.evaluate(head)];
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-${size.replaceAll(" ", "-")}-ranked.png` });
      const say = (b: Box | undefined) => (b ? `${b.n} ${[b.x, b.y, b.w, b.h].map((v) => Math.round(v * 10) / 10).join(",")}` : "nothing");
      const off = was.length === now.length ? now.findIndex((b, i) => (["x", "y", "w", "h"] as const).some((k) => Math.abs(b[k] - was[i]![k]) > 0.5) || b.n !== was[i]!.n) : Math.min(was.length, now.length);
      check(off === -1, `${id}: the same size and place as in Practice (${was.length} and ${now.length} parts; Practice ${say(was[off])}, Ranked ${say(now[off])})`);
      if (REPORT) console.log(`  ${id}: Practice ${say(was[0])}; Ranked ${say(now[0])}; ${now.length} parts`);
      const { bar } = on;
      check(bar.h === BAR_PX && bar.x <= 0.5 && bar.w >= w - 0.5 && now[0]!.y >= bar.y + bar.h - 0.5, `${id}: the bar is ${BAR_PX} px, edge to edge, above the game (${bar.h} px)`);
      check(on.texts.every((t) => !t.cut && t.px >= 10 && !t.text.includes("…")), `${id}: every word in the bar whole, 10 px or more (${on.texts.filter((t) => t.cut || t.px < 10).map((t) => `${t.text} ${t.px}`).join(", ")})`);
      check(on.menu.w >= TAP_PX && on.menu.h >= TAP_PX && on.menu.x + on.menu.w <= w && on.menu.y >= bar.y && on.menu.y + on.menu.h <= bar.y + bar.h && on.menuClear, `${id}: the game menu is 44 px to the finger, inside the bar (${on.menu.w} x ${on.menu.h})`);
    });
    // An event: the other player finishes, as the room tells it. It slides over the bar and away; the game stays.
    // In a round just begun: a game nobody plays ends by itself.
    page = await rankedRoom();
    const still = (l: Box[]) => l.filter((b) => /^(play area|canvas)|board/.test(b.n)).map((b) => `${b.n} ${[b.x, b.y, b.w, b.h].map(Math.round).join(",")}`).join("; ");
    const quiet = still(await page.evaluate(play));
    await page.evaluate(() => {
      const h = (window as unknown as { __harness: { room: { duel: { current_round: number } }; update: (c: (r: { players: { player_slot: number; submitted_round?: number }[] }) => void) => void } }).__harness;
      h.update((r) => r.players.forEach((p) => p.player_slot === 2 && (p.submitted_round = h.room.duel.current_round)));
    });
    const said = await page.waitForSelector('[data-event-slot="them"]', { timeout: 8_000 }).then(() => true, () => false);
    await page.waitForTimeout(700);
    const [during, at] = [await page.evaluate(head), still(await page.evaluate(play))];
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-event.png` });
    check(said && at === quiet && during.bar.h === BAR_PX, `${type}: an event comes in over the bar and the game doesn't move${said ? "" : " (none came)"}`);
    check(during.texts.every((t) => !t.cut && t.px >= 10), `${type}: the event is whole (${during.texts.filter((t) => t.cut || t.px < 10).map((t) => `${t.text} ${t.px}`).join(", ")})`);
    check(during.slot.y + during.slot.h <= during.timer.y + 0.5 && during.menuClear, `${type}: the event is clear of the timer and the menu`);
    const gone = await page.waitForSelector('[data-event-slot="empty"]', { timeout: 6_000, state: "attached" }).then(() => true, () => false);
    const after = still(await page.evaluate(play));
    check(gone && after === quiet, `${type}: the event goes and the scores show again${gone ? "" : " (it stayed)"}${after === quiet ? "" : ` (before ${quiet}, after ${after})`}`);
  } catch (e) {
    check(false, `${type}: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    for (const s of shells) await s.context.close();
  }
}

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const games = ONLY.length ? ONLY : partOf([...RANKED_ROSTER], argv);
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-duel-bar-${games[0]}`, buildId: "duel-bar-room-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const queue = [...games];
await Promise.all([0, 1].map(async () => { for (let t; (t = queue.shift()); ) await one(browser, server.origin, t); }));
await browser.close();
await server.close();
console.log(`duel-bar-room-check: ${passes} passed, ${failures.length} failed (${games.length} games)`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS duel-bar-room-check: every ranked game is the size it is in Practice, under a 52 px bar");
process.exit(0);
