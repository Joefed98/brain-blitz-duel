/**
 * duel-bar-room-check (2 Jan 2027; docs/rated/score-bar.md): the ranked 1v1's score bar with every game Ranked deals
 * (RANKED_ROSTER), through the app's own room screen (scripts/safe-area-harness.tsx) at 375 x 667 and 390 x 844.
 *
 *   1. the bar stands in the header's place, edge to edge at the top, its event line always 30 px, and the game starts where it ends;
 *   2. an event coming and going moves nothing of the game and draws nothing outside the line;
 *   3. nothing that can be tapped is under the bar or off the screen, and nothing that gave a whole 44 px of room under the old
 *      header gives less under the bar (the bar is 68 px taller, so a game that fills the phone is drawn smaller);
 *   4. no text in the bar is cut or under 10 px, with the longest names.
 *
 *   bun scripts/duel-bar-room-check.ts [game…] [--part=k/n] [--shots=<folder>] [--report]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Browser } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, partOf, room } from "./theme-screens";
import { isArcadeScreenType } from "../src/components/duel/PhoneShell";
import { RANKED_ROSTER } from "../src/lib/duel/rankedRoster";
import type { PuzzleType } from "../src/lib/duel/types";

const argv = process.argv.slice(2);
const REPORT = argv.includes("--report");
const SHOTS = argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const ONLY = argv.filter((a) => !a.startsWith("--")) as PuzzleType[];
const SIZES = [[375, 667], [390, 844]] as const;
/** The header this bar stands in for (header-line.css). */
const HEADER_PX = 52;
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

const two = (type: PuzzleType) => () => {
  const r = room("in_progress", "puzzle", isArcadeScreenType(type) ? { players: 2, arcade: true, arcadeType: type } : { players: 2, puzzleType: type })();
  r.players.forEach((p, i) => (p.display_name = ["WarMachineMMXXVI", "WWWWWWWWMMMMMMMM"][i]!));
  return r;
};
const look = () => {
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const region = document.querySelector("[data-game-region]")!;
  const bar = document.querySelector(".duel-bar");
  const arena = region.querySelector("[data-game-arena]");
  const texts = bar ? [...bar.querySelectorAll<HTMLElement>("*")].filter((e) => !e.closest("button, .sr-only") && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim())) : [];
  return {
    bar: bar ? box(bar) : null,
    menu: bar?.querySelector("[data-game-menu-button]") ? box(bar.querySelector("[data-game-menu-button]")!) : null,
    slot: bar ? box(bar.querySelector("[data-event-slot]")!) : null,
    region: box(region),
    arena: arena ? box(arena) : null,
    taps: [...region.querySelectorAll("button, input, [role=button], [data-pointer-index]")].map((e) => ({ ...box(e), t: `${e.tagName}.${(e.getAttribute("class") ?? "").slice(0, 24)}` })),
    texts: texts.map((e) => ({ text: e.textContent ?? "", px: parseFloat(getComputedStyle(e).fontSize), cut: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" })),
  };
};

async function one(browser: Browser, origin: string, type: PuzzleType): Promise<void> {
  const { page, context } = await openThemeScreen(browser, origin, { name: type, mode: "room", plain: true, room: two(type), globals: {}, waitMs: 200 }, { name: "375x667", w: 375, h: 667 }, async (c) => {
    await c.addInitScript(() => sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-000000000001"));
  });
  try {
    await page.waitForSelector(".duel-bar [data-event-slot]", { timeout: 60_000 });
    await page.waitForTimeout(700);
    for (const [w, h] of SIZES) {
      const id = `${type} ${w}x${h}`;
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(450);
      const on = await page.evaluate(look);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-${w}x${h}.png` });
      const bar = on.bar!, slot = on.slot!;
      check(bar.y <= 0.5 && bar.x <= 0.5 && bar.w >= w - 0.5 && slot.h === 30 && Math.abs(bar.y + bar.h - slot.y - slot.h) < 1 && on.region.y >= bar.y + bar.h - 0.5 && on.region.y < bar.y + bar.h + 13, `${id}: the bar, its line, the game: one under the other (${bar.h} px, game at ${on.region.y})`);
      check(on.texts.every((t) => !t.cut && t.px >= 10 && !t.text.includes("…")), `${id}: every word in the bar whole, 10 px or more (${on.texts.filter((t) => t.cut || t.px < 10).map((t) => `${t.text} ${t.px}`).join(", ")})`);
      check(!!on.menu && on.menu.w >= TAP_PX && on.menu.h >= TAP_PX && on.menu.x + on.menu.w <= w && on.menu.y >= 0 && on.menu.y + on.menu.h <= bar.h, `${id}: the game menu is 44 px to the finger (${on.menu?.w} x ${on.menu?.h})`);
      const seen = on.taps.filter((b) => b.w > 0 && b.h > 0);
      const out = seen.filter((b) => b.y < bar.y + bar.h - 0.5 || b.y + b.h > h + 0.5 || b.x < -0.5 || b.x + b.w > w + 0.5);
      // The old header's height in the bar's place.
      const away = await page.addStyleTag({ content: `.duel-bar { height: ${HEADER_PX}px !important; overflow: hidden }` });
      await page.waitForTimeout(350);
      const off = await page.evaluate(look);
      const outBefore = off.taps.filter((b) => b.w > 0 && b.h > 0 && (b.y + b.h > h + 0.5 || b.x < -0.5 || b.x + b.w > w + 0.5)).length;
      check(out.length <= outBefore, `${id}: nothing tapped is under the bar or off the screen (${out.slice(0, 2).map((b) => `${b.t} ${Math.round(b.y)}..${Math.round(b.y + b.h)}`).join(", ")})`);
      const least = (l: typeof seen) => Math.min(...l.map((b) => Math.min(b.w, b.h)), Infinity);
      const same = off.taps.length === on.taps.length;
      const small = same ? on.taps.filter((b, i) => Math.min(b.w, b.h) < TAP_PX - 0.5 && Math.min(off.taps[i]!.w, off.taps[i]!.h) >= TAP_PX - 0.5) : [];
      check(small.length === 0, `${id}: every 44 px target is still 44 px (${small.slice(0, 2).map((b) => `${b.t} ${b.w.toFixed(0)}x${b.h.toFixed(0)}`).join(", ")})`);
      if (REPORT) {
        const size = (b: { w: number; h: number } | null) => (b ? `${b.w.toFixed(0)}x${b.h.toFixed(0)}` : "-");
        console.log(`  ${id}: arena ${size(off.arena)} -> ${size(on.arena)}; least target ${least(off.taps.filter((b) => b.w > 0)).toFixed(0)} -> ${least(seen).toFixed(0)}`);
      }
      await away.evaluate((e) => (e as Element).remove());
    }
    // An event: the finish of the other player, told by the room. The line alone changes.
    // The round's clock starts afresh first (2 Jan 2027): in a round's last fifth the other player's part is private and no line comes,
    // and on a busy machine the sizes above could take longer than the rest of a short round (Ascend).
    await page.evaluate(() => {
      const h = (window as unknown as { __harness: { update: (c: (r: { duel: { phase_started_at: string | null; round_started_at: string | null } }) => void) => void } }).__harness;
      h.update((r) => { r.duel.phase_started_at = r.duel.round_started_at = new Date().toISOString(); });
    });
    await page.waitForTimeout(700);
    const before = await page.evaluate(look);
    await page.evaluate(() => {
      const h = (window as unknown as { __harness: { room: { duel: { current_round: number } }; update: (c: (r: { players: { player_slot: number; submitted_round?: number }[] }) => void) => void } }).__harness;
      h.update((r) => r.players.forEach((p) => p.player_slot === 2 && (p.submitted_round = h.room.duel.current_round)));
    });
    const said = await page.waitForSelector('[data-event-slot="them"]', { timeout: 8_000 }).then(() => true, () => false);
    const during = await page.evaluate(look);
    const moved = JSON.stringify([before.region, before.arena, before.bar]) !== JSON.stringify([during.region, during.arena, during.bar]);
    check(said && !moved, `${type}: an event comes in on the line and the game doesn't move${said ? "" : " (none came)"}`);
    check(during.texts.every((t) => !t.cut && t.px >= 10), `${type}: the event is whole (${during.texts.filter((t) => t.cut || t.px < 10).map((t) => `${t.text} ${t.px}`).join(", ")})`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-event.png` });
  } catch (e) {
    check(false, `${type}: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await context.close();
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
// The server's first page compiles everything, longer than a short round on a busy machine: one page is opened and closed before any is
// judged (2 Jan 2027), so no round has run out by the time it shows.
await openThemeScreen(browser, server.origin, { name: "warm", mode: "room", plain: true, room: two(games[0]!), globals: {}, waitMs: 200 }, { name: "375x667", w: 375, h: 667 }, async (c) => {
  await c.addInitScript(() => sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-000000000001"));
})
  .then(async ({ page, context }) => {
    await page.waitForSelector(".duel-bar [data-event-slot]", { timeout: 60_000 }).catch(() => undefined);
    await context.close();
  })
  .catch(() => undefined);
const queue = [...games];
await Promise.all([0, 1].map(async () => { for (let t; (t = queue.shift()); ) await one(browser, server.origin, t); }));
await browser.close();
await server.close();
console.log(`duel-bar-room-check: ${passes} passed, ${failures.length} failed (${games.length} games)`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS duel-bar-room-check: the bar holds its place and its size with every ranked game");
process.exit(0);
