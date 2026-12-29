/** Drives a no-clock round in the running app (no-clock-ui-check.ts, no-clock/sheets.ts): its page, the press, a real solve by taps. */
import type { Browser, Page } from "playwright";

import { unsealRaw } from "../../src/lib/duel/practiceSeal.server";
import { hydrated, openPhone, type Phone, type PhoneOptions } from "../round-flow/session";

export const NO_CLOCK = (type: string) => `[data-game-page-no-clock="${type}"]`;

export interface NoClockPhone extends Phone {
  /** The private half of the last no-clock deal, read from the sealed half with the server's key: the script's, never the app's. */
  secret: () => Promise<Record<string, unknown>>;
  /** The server functions the page called, by name, in order. */
  calls: string[];
}

export const fnName = (url: string): string => {
  const id = url.split("_serverFn/")[1]?.split(/[?/]/)[0] ?? "";
  const text = Buffer.from(decodeURIComponent(id), "base64").toString();
  return /"export":"([^"]+?)(?:_createServerFn_handler)?"/.exec(text)?.[1] ?? text;
};

/** A phone on a game's page with its buttons working. */
export async function noClockPage(browser: Browser, origin: string, type: string, o: PhoneOptions, level?: string): Promise<NoClockPhone> {
  const p = await openPhone(browser, `${origin}/terms`, o);
  const calls: string[] = [];
  let sealed = "";
  p.page.on("request", (r) => {
    if (r.url().includes("_serverFn/")) calls.push(fnName(r.url()));
  });
  p.page.on("response", async (r) => {
    if (!r.url().includes("_serverFn/") || !fnName(r.url()).startsWith("practiceNoClockDealFn")) return;
    const text = await r.text().catch(() => "");
    sealed = /"([A-Za-z0-9+/=._:-]{120,})"/.exec(text)?.[1] ?? sealed;
  });
  await p.page.evaluate(() => localStorage.setItem("duelz-level-intro:v1", "2026-10-20T12:00:00.000Z"));
  if (level) await p.page.evaluate(([t, l]) => localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: "normal", games: { [t!]: l } })), [type, level]);
  await p.page.goto(`${origin}/practice?page=${type}`, { waitUntil: "load", timeout: 120_000 });
  await hydrated(p.page, `[data-game-page-play="${type}"]`);
  await p.page.waitForTimeout(300);
  return { ...p, calls, secret: async () => (await unsealRaw(sealed)) as Record<string, unknown> };
}

/** Presses "No clock" and waits for the board to take taps. */
export async function openRound(page: Page, type: string): Promise<void> {
  await page.click(NO_CLOCK(type));
  await page.waitForSelector("[data-no-clock-show]", { timeout: 90_000 });
  await page.waitForSelector("[data-no-clock-lights]", { state: "detached", timeout: 10_000 });
}

/** Box Six filled in by taps, all but the last `leave` empty squares. */
export async function fillBoxSix(page: Page, solution: number[], leave = 0): Promise<void> {
  const cells = page.locator("[data-killer] [data-killer-cell]");
  const empty: number[] = [];
  // A digit tapped again on its own square takes it off, so filled squares are left alone.
  for (let i = 0; i < (await cells.count()); i++) if ((await cells.nth(i).locator(".killer-digit").count()) === 0) empty.push(i);
  for (const i of empty.slice(0, empty.length - leave)) {
    await cells.nth(i).click();
    await page.locator(`.killer-key:nth-child(${solution[i]})`).click();
  }
}
