/**
 * tv-show-phones-check (docs/live/tv-show.md, "What the phones do"): what a phone leaves to the television while the game show is
 * on it, in Chromium on the room's real screens.
 *
 *  1. A room with no TV is as it always was: everybody's Continue, and a reveal that goes on to the room.
 *  2. With the show on, the reveal stays on "Your run" and has no way to the room; only the host has Continue, which moves the
 *     room on at once; everybody else is told what comes next and when.
 *  3. The TV goes, and the phones have all of it back.
 *
 *   bun scripts/tv-show-phones-check.ts
 */
import { chromium, type Page } from "playwright";
import { chromiumPath } from "./arcade-viewport-lib";
import { checker } from "./live-field-prove";
import { startSafeAreaServer } from "./safe-area-server";
import phones from "./screens/tv-show-phones";
import { openThemeScreen, type ThemeScreen } from "./theme-screens";

const check = checker("tv-show-phones-check");
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-show", buildId: "tv-show" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const SIZE = { name: "390x844", w: 390, h: 844 } as never;
const named = (name: string): ThemeScreen => phones().find((s) => s.name.endsWith(name))!;

interface Seen {
  next: boolean;
  told: string | null;
  room: boolean;
}
const look = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const shown = (e: Element) => e.checkVisibility({ visibilityProperty: true });
    const buttons = [...document.querySelectorAll("button, [role=tab], [role=radio]")].filter(shown);
    return {
      next: buttons.some((b) => /^(Continue|Next)/.test(b.textContent?.trim() ?? "")),
      told: [...document.querySelectorAll("[data-host-continues]")].find(shown)?.textContent?.trim() ?? null,
      room: buttons.some((b) => b.textContent?.trim() === "Room" || /who.s ahead|race/i.test(b.getAttribute("aria-label") ?? "")),
    };
  });
const says = async (page: Page, on: boolean) => {
  await page.evaluate((v) => (window as unknown as { __harnessTvSays: (on: boolean) => void }).__harnessTvSays(v), on);
  await page.waitForTimeout(300);
};
const calls = (page: Page) => page.evaluate(() => ((window as unknown as { __harness: { calls?: string[] } }).__harness.calls ?? []).filter((c) => c === "continueOn" || c === "advancePhase"));

/** One screen: without a TV, with the show on it, and after it has gone. */
async function screen(name: string, kind: "reveal" | "guest" | "host"): Promise<void> {
  const s = named(name);
  const { context, page } = await openThemeScreen(browser, server.origin, { ...s, globals: { ...s.globals, __harnessShowTv: false }, go: undefined, waitMs: 1_500 }, SIZE);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const before = await look(page);
  if (kind === "reveal") check(before.room, `${name}: with no TV there is a way to the room`);
  else check(before.next && before.told === null, `${name}: with no TV everybody has Continue`);
  await says(page, true);
  const on = await look(page);
  if (kind === "reveal") check(!on.room, `${name}: with the show on the TV there is none`);
  if (kind === "guest") check(!on.next && /in \d+s/.test(on.told ?? ""), `${name}: with the show on, a guest is told what comes next (${on.told})`);
  if (kind === "host") check(on.next && on.told === null, `${name}: and the host has Continue`);
  await says(page, false);
  const after = await look(page);
  check(JSON.stringify(after) === JSON.stringify(before), `${name}: the TV goes, and it is as it was (${JSON.stringify(after)})`);
  if (kind === "host") {
    const press = async () => {
      const had = (await calls(page)).length;
      await page.locator("button", { hasText: /^(Continue|Next)/ }).first().click();
      await page.waitForTimeout(400);
      return (await calls(page)).slice(had).join(" ");
    };
    check((await press()) === "continueOn", `${name}: with no TV the host's Continue is one of everybody's`);
    await says(page, true);
    check((await press()) === "continueOn advancePhase", `${name}: with the show on, it moves the room on`);
  }
  check(!errors.length, `${name}: nothing went wrong on the page (${errors.join(" | ") || "ok"})`);
  await context.close();
}

/** Left alone for as long as it takes, the reveal goes to the room without a TV, and stays with the show on one. */
async function slides(name: string): Promise<void> {
  const s = named(name);
  await Promise.all([false, true].map(async (tv) => {
    const { context, page } = await openThemeScreen(browser, server.origin, { ...s, globals: { ...s.globals, __harnessShowTv: tv }, go: undefined, waitMs: 0 }, SIZE);
    const went = await page.waitForFunction(() => [...document.querySelectorAll("[data-race-lanes], [data-head-to-head]")].some((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().left < innerWidth / 2), undefined, { timeout: tv ? 9_000 : 15_000, polling: 100 }).then(() => true, () => false);
    check(went !== tv, `${name}: ${tv ? "with the show on it stays on the player's own run" : "with no TV it goes on to the room"}`);
    await context.close();
  }));
}

try {
  await screen("round results, guest", "guest");
  await Promise.all([
    (async () => {
      await screen("standings, guest", "guest");
      await screen("standings, host", "host");
      await screen("a puzzle's reveal, guest", "reveal");
      await screen("the arcade reveal, guest", "reveal");
    })(),
    slides("the arcade reveal, guest"),
  ]);
} finally {
  await browser.close();
  await server.close();
}
check.report();
process.exit(0);
