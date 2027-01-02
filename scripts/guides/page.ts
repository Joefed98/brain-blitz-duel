/** The app's own practice intro in Chromium, on the checks' harness server, showing guides handed to it. */
import { existsSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";
import type { Guide } from "../../src/lib/guides/types";
import { ONBOARDING_KEY } from "../../src/lib/onboarding";

export const SIZES = [[375, 667], [390, 844]] as const;

export interface Opener {
  browser: Browser;
  origin: string;
  close: () => Promise<void>;
}
export async function startPages(name: string): Promise<Opener> {
  const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-${name}`, buildId: name });
  const path = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
  const browser = await chromium.launch({ ...(path ? { executablePath: path } : {}), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  return { browser, origin: server.origin, close: async () => (await browser.close(), await server.close()) };
}

/** A game met for the first time in Practice: its intro, waiting for Ready, with this guide (`guide` absent: the built file). */
export async function openGuide(o: Opener, guide: Guide, opts: { size?: readonly [number, number]; scale?: number; calm?: boolean; built?: boolean; harness?: Record<string, unknown>; mode?: string } = {}): Promise<{ page: Page; errors: string[] }> {
  const [width, height] = opts.size ?? SIZES[1];
  const context = await o.browser.newContext({ viewport: { width, height }, deviceScaleFactor: opts.scale ?? 1, hasTouch: true, isMobile: true, reducedMotion: opts.calm ? "reduce" : "no-preference" });
  await context.addInitScript(DEVICE_INIT);
  const type = guide.puzzle.type;
  await context.addInitScript(
    ({ key, guides, harness }) => {
      localStorage.setItem(key, "1");
      Object.assign(window, { __DUELZ_FIRST_PLAY__: true, __DUELZ_GUIDES__: guides, __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 20, submissions: [], verdictAt: null, demos: {}, demoDelayMs: 50, ...harness } });
      const w = window as unknown as { __harness: { room?: { duel: Record<string, unknown> } } };
      if (w.__harness.room) w.__harness.room.duel["phase_started_at"] = w.__harness.room.duel["round_started_at"] = new Date(Date.now()).toISOString();
    },
    { key: ONBOARDING_KEY, guides: opts.built ? {} : { [type]: guide }, harness: opts.harness ?? { puzzles: { [type]: guide.puzzle }, search: { game: type, quick: "1" } } },
  );
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`page error: ${e.message.split("\n")[0]}`));
  page.on("console", (m) => {
    if (m.type() === "error" && /\[guide\]|Maximum update|Cannot/.test(m.text())) errors.push(m.text().slice(0, 300));
  });
  await page.goto(`${o.origin}/safe-area.html?mode=${opts.mode ?? "practice"}`, { timeout: 120_000 });
  return { page, errors };
}
