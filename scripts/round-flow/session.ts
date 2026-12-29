/** A practice page for the round-flow checks and captures: a phone, returning (no first-open sheets), with the frame trace in. */
import { existsSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type CDPSession, type Page } from "playwright";

import { installFrameTrace } from "./trace";

export const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
export const PHONES = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
] as const;

export const launch = (): Promise<Browser> => chromium.launch({ executablePath: CHROMIUM });

export interface PhoneOptions {
  width: number;
  height: number;
  /** Slow the page's CPU this many times (CDP). */
  cpu?: number;
  reducedMotion?: boolean;
  batterySaver?: boolean;
  offline?: boolean;
  /** Opened from the Home Screen (navigator.standalone): a puzzle's board stays hidden until the phone's geometry settles. */
  installed?: boolean;
  /** The picture behind the 3-2-1, off under automation unless asked for. */
  preview?: boolean;
  /** Device pixels to one CSS pixel: 1, or 2 for pictures a person will look at. */
  scale?: number;
}
export interface Phone {
  context: BrowserContext;
  page: Page;
  cdp: CDPSession;
  slow: (rate: number) => Promise<void>;
  errors: string[];
}

export async function openPhone(browser: Browser, url: string, o: PhoneOptions): Promise<Phone> {
  const context = await browser.newContext({ viewport: { width: o.width, height: o.height }, deviceScaleFactor: o.scale ?? 1, hasTouch: true, isMobile: true, reducedMotion: o.reducedMotion ? "reduce" : "no-preference" });
  await context.addInitScript(installFrameTrace);
  await context.addInitScript(
    (s) => {
      try {
        localStorage.setItem("duelz-terms:v1", JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }));
        localStorage.setItem("duelz-onboarding:v1", "1");
        localStorage.setItem("duelz_onboarding_seen", "1");
        if (s.saver) localStorage.setItem("duelz-battery-saver:v1", "1");
      } catch {
        /* no storage */
      }
      if (s.installed) Object.defineProperty(navigator, "standalone", { value: true });
      if (s.preview) Object.assign(window, { __DUELZ_ALLOW_COUNTDOWN_PREVIEW__: true });
    },
    { saver: Boolean(o.batterySaver), preview: o.preview !== false, installed: Boolean(o.installed) },
  );
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
  const cdp = await context.newCDPSession(page);
  const slow = async (rate: number) => void (await cdp.send("Emulation.setCPUThrottlingRate", { rate }));
  await page.goto(url, { timeout: 180_000, waitUntil: "load" });
  if (o.cpu && o.cpu > 1) await slow(o.cpu);
  return { context, page, cdp, slow, errors };
}

/** Waits for React's own handlers on `sel` (a dev page answers taps only once hydrated). */
export async function hydrated(page: Page, sel: string, timeout = 120_000): Promise<void> {
  await page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith("__react")), sel, { timeout });
}
