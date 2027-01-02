/** The app's own practice intro in Chromium, on the checks' harness server, showing guides handed to it. */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const CACHE = "node_modules/.cache";
const SHARED = `${CACHE}/guide-pages.json`;
/** Films at once on this machine: more, and each drops frames. */
const SLOTS = 2;
const running = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/** One of the machine's film slots, waited for; let go as the process ends. */
async function slot(): Promise<void> {
  mkdirSync(CACHE, { recursive: true });
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const file = `${CACHE}/guide-slot-${i}`;
      try {
        writeFileSync(file, String(process.pid), { flag: "wx" });
        process.on("exit", () => rmSync(file, { force: true }));
        for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(1));
        return;
      } catch {
        const pid = Number(readFileSync(file, "utf8").trim() || 0);
        if (pid && !running(pid)) rmSync(file, { force: true });
      }
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}
/** `bun scripts/guides/page.ts` keeps one server up for several tools at once: they use it while it answers. */
async function serverFor(name: string): Promise<{ origin: string; close: () => Promise<void> }> {
  if (existsSync(SHARED)) {
    const { origin } = JSON.parse(readFileSync(SHARED, "utf8")) as { origin: string };
    if (await fetch(`${origin}/safe-area.html`).then((r) => r.ok, () => false)) return { origin, close: async () => undefined };
  }
  return startSafeAreaServer({ cacheDir: `node_modules/.vite-${name}`, buildId: name });
}
export async function startPages(name: string): Promise<Opener> {
  await slot();
  const server = await serverFor(name);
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

if (import.meta.main) {
  const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-guides-shared", buildId: "guides" });
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(SHARED, JSON.stringify({ origin: server.origin }));
  console.log(`guides' pages on ${server.origin} until stopped`);
}
