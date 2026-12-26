/** A brand new phone on the running app, for the first-time welcome's check and its pictures (docs/welcome.md). */
import type { Browser, Page } from "playwright";

import { installFrameTrace } from "./trace";

export type FirstKind = "puzzle" | "arcade";

export interface NewPhone {
  width: number;
  height: number;
  scale?: number;
  reducedMotion?: boolean;
  /** Slow the page's CPU this many times once the choice is up (CDP). */
  cpu?: number;
  /** Kept on the phone before the app opens. */
  storage?: Record<string, string>;
  /** The real opening (the launch splash) runs too. */
  splash?: boolean;
  /** Any mouse and keyboard screen instead of a phone. */
  desktop?: boolean;
}

/** An empty phone: no terms, no name, nothing seen. Only the switch that lets the welcome run under automation is set. */
export async function newPhone(browser: Browser, o: NewPhone): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: o.width, height: o.height },
    deviceScaleFactor: o.scale ?? 1,
    hasTouch: !o.desktop,
    isMobile: !o.desktop,
    reducedMotion: o.reducedMotion ? "reduce" : "no-preference",
  });
  await context.addInitScript(installFrameTrace);
  await context.addInitScript(
    (s) => {
      Object.assign(window, { __DUELZ_FIRST_GAME__: true, ...(s.splash ? { __DUELZ_ALLOW_SPLASH__: true } : {}) });
      for (const [key, value] of Object.entries(s.storage)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { storage: o.storage ?? {}, splash: Boolean(o.splash) },
  );
  return context.newPage();
}

export const at = (step: string) => `[data-welcome="${step}"]`;
export const guide = (step: "try" | "done" | "ready") => `${at("try")}[data-step="${step}"]`;

/** A cold dev server compiles every game's generator before its first deal. */
export const FIRST_DEAL_MS = 150_000;

/** The choice, drawn and answering taps. */
export async function toChoice(page: Page, origin: string, path = "/"): Promise<void> {
  await page.goto(`${origin}${path}`, { waitUntil: "load", timeout: 120_000 });
  await page.waitForSelector(at("choice"), { timeout: 60_000 });
  await page.waitForFunction(() => !document.documentElement.hasAttribute("data-welcome-pending"), undefined, { timeout: 30_000 });
}
export async function pick(page: Page, kind: FirstKind): Promise<void> {
  await page.locator(`${at("choice")} [data-card="${kind}"]`).click();
  await page.waitForSelector(guide("try"), { timeout: FIRST_DEAL_MS });
  await page.waitForSelector(".wl-hand", { timeout: 20_000 });
}

/** The lesson's one move, made by touch as a player makes it. */
export async function makeMove(page: Page, kind: FirstKind): Promise<void> {
  if (kind === "puzzle") {
    const coin = (await page.locator('[data-ascend-spot="0"] .ascend-coin').boundingBox())!;
    await page.mouse.click(coin.x + coin.width / 2, coin.y + coin.height / 2);
  } else {
    const { from, to } = await bars(page);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    // A finger goes a little past the column it means.
    for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + ((to.x + 8 - from.x) * i) / 12, from.y);
    await page.mouse.up();
  }
}
/** The bar's middle and the gap's column at the bar's height, read from the holes the guide leaves in its shade. */
export async function bars(page: Page): Promise<{ from: { x: number; y: number }; to: { x: number; y: number } }> {
  const d = (await page.locator(".wl-guide-scrim").getAttribute("d"))!;
  const holes = d.split("Z").slice(1).join("Z").split("z").filter(Boolean).map((p) => {
    const [, x, y, w, , v] = /^M([\d.-]+) ([\d.-]+)h([\d.-]+)a([\d.]+) .*?v([\d.-]+)/.exec(p)!.map(Number);
    const r = Number(/a([\d.]+)/.exec(p)![1]);
    return { x: x! + w! / 2, y: y! + r + v! / 2 };
  });
  return { from: holes[0]!, to: { x: holes[1]!.x, y: holes[0]!.y } };
}
export async function go(page: Page): Promise<void> {
  await page.waitForSelector(guide("ready"), { timeout: 15_000 });
  await page.locator("[data-welcome-go]").click();
  await page.waitForSelector(at("try"), { state: "detached" });
}
/** Ascend played through, lowest first, through the game's own coins. */
export async function climb(page: Page, count = 99): Promise<void> {
  await page.waitForSelector("[data-ascend-spot]:not([inert])");
  for (let i = 0; i < count; i++) {
    const coin = page.locator(`[data-ascend-spot="${i}"]`);
    if ((await coin.count()) === 0) return;
    await coin.click({ force: true });
    await page.waitForTimeout(40);
  }
}
