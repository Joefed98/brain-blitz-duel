/**
 * The real app on its own dev server in headless Chromium (look fixes, Dec 2026: games-back-check,
 * home-join-double-tap-check): the router's history, scroll restoration and view transitions are the things under test,
 * which the screen harness's stand-in router does not have.
 */
import { devServerEnv } from "./dev-server-env";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

import type { Browser, BrowserContext, Page } from "playwright";

export const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

export interface RealApp {
  origin: string;
  browser: Browser;
  open: (route: string, viewport: { w: number; h: number }, ready: string, init?: () => void) => Promise<{ context: BrowserContext; page: Page }>;
  close: () => Promise<void>;
}

/** Runs in every page before it loads: transitions allowed under automation, no launch splash, the beta terms agreed, a stored name. */
function baseInit(): void {
  const w = window as unknown as Record<string, unknown>;
  w["__DUELZ_ALLOW_TRANSITIONS__"] = true;
  w["__DUELZ_ALLOW_SPLASH__"] = false;
  try {
    localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
    localStorage.setItem("duelz_display_name", "Sam");
  } catch {
    /* none */
  }
}

export async function startRealApp(): Promise<RealApp> {
  if (!CHROMIUM) {
    console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
    process.exit(1);
  }
  const port = 5840 + Math.floor(Math.random() * 300);
  const proc: ChildProcess = spawn("npx", ["vite", "dev", "--port", String(port), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true, env: devServerEnv() });
  const origin = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(`${origin}/practice`)).ok) break;
    } catch {
      /* not up yet */
    }
    if (i > 120) throw new Error("dev server did not start");
    await new Promise((r) => setTimeout(r, 1000));
  }
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  return {
    origin,
    browser,
    async open(route, viewport, ready, init) {
      const context = await browser.newContext({ viewport: { width: viewport.w, height: viewport.h }, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(baseInit);
      if (init) await page.addInitScript(init);
      await page.goto(`${origin}${route}`, { waitUntil: "load", timeout: 180_000 });
      await page.waitForSelector(ready, { timeout: 180_000 });
      await page.waitForFunction((sel) => {
        const el = document.querySelector(sel);
        return !!el && Object.keys(el).some((key) => key.startsWith("__react"));
      }, ready, { timeout: 120_000 });
      await page.waitForTimeout(1200);
      return { context, page };
    },
    async close() {
      await browser.close();
      try {
        process.kill(-(proc.pid as number));
      } catch {
        /* gone */
      }
    },
  };
}
