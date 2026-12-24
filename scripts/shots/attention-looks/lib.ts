/**
 * The page behind scripts/shots/attention-looks.ts (a review tool, not a check): one real deal of an Attention game in the
 * real play screen, on a clock the tool turns by hand, so a frame is the same every time it is taken.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Browser, Page } from "playwright";

import { puzzleTimeLimitMs } from "../../../src/lib/duel/catalogue";
import { withSeededRandom } from "../../../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import type { RoundOutcome } from "../../../src/lib/roundEnd/types";

export const ORIGIN_FILE = ".shots/attention-looks/origin";
export const SIZES = [
  [375, 667],
  [390, 844],
] as const;
export type Size = readonly [number, number];
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const EPOCH = Date.UTC(2026, 11, 24, 12);
/** When every round begins: well after the page has loaded. */
const START = new Date(EPOCH).getTime() + 90_000;

export async function dealOf(type: PuzzleType, level: Level, seed: number): Promise<PuzzleData> {
  const { generatePuzzle } = await import("../../../src/lib/duel/generate.server");
  return withSeededRandom(seed, () => generatePuzzle(type, { level, bankSeed: seed }));
}

export interface BoxFigures {
  score: number;
  parts: [name: string, value: number, max: number | null][];
  line: string;
}

export interface Looks {
  page: Page;
  puzzle: PuzzleData;
  size: Size;
  /** Turns the page's clock on by `ms`, frames and timers included. */
  run(ms: number): Promise<void>;
  /** Jumps the clock (one frame drawn at the end). */
  jump(ms: number): Promise<void>;
  /** The round end's moment, `intoMs` in. */
  moment(phase: "finish" | "box", outcome: RoundOutcome, ms: number, intoMs: number, still?: boolean): Promise<void>;
  /** The performance box, `share` of the way through its count (1: settled). */
  box(outcome: RoundOutcome, f: BoxFigures, share?: number): Promise<void>;
  shot(name: string): Promise<string>;
  close(): Promise<void>;
}

let browser: Browser | null = null;
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = null;
}

export interface OpenOptions {
  puzzle: PuzzleData;
  size: Size;
  /** How long ago the round began. */
  agoMs: number;
  dpr?: number;
  out: string;
  view?: "stage" | "reveal" | "intro";
  answer?: string;
  extra?: Record<string, unknown> | null;
  touch?: boolean;
  /** Run in the page before the game loads. */
  before?: () => void;
}

export async function openLooks(o: OpenOptions): Promise<Looks> {
  const origin = readFileSync(ORIGIN_FILE, "utf8").trim();
  const { chromium } = await import("playwright");
  browser ??= await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  const [w, h] = o.size;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr ?? 2, hasTouch: o.touch !== false, isMobile: o.touch !== false });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`page error (${o.puzzle.type} ${w}x${h}):`, String(e).slice(0, 400)));
  await page.clock.install({ time: EPOCH });
  await page.addInitScript((s: unknown) => {
    (window as unknown as { __looks: unknown }).__looks = s;
  }, { puzzle: o.puzzle, startAt: START - o.agoMs, limitMs: puzzleTimeLimitMs(o.puzzle), view: o.view ?? "stage", answer: o.answer ?? "", extra: o.extra ?? null });
  if (o.before) await page.addInitScript(o.before);
  // Painted pictures not in the repo yet may be stood in for, for a comparison only (.shots is not committed).
  await page.route("**/attention/**/*.webp", (route) => {
    const file = `.shots/stand-in${new URL(route.request().url()).pathname}`;
    return existsSync(file) && !process.argv.includes("--drawn") ? route.fulfill({ path: file, contentType: "image/webp" }) : route.continue();
  });
  await page.goto(`${origin}/attention-looks.html`, { waitUntil: "load", timeout: 120_000 });
  await page.waitForSelector(o.view === "reveal" ? "[data-reveal-screen] > *" : o.view === "intro" ? "[data-intro-shot] > *" : "[data-game-stage] > *", { timeout: 60_000, state: "attached" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // The painted pictures are in before the clock is turned by hand, or a round would wait out its 0.9 s and draw the stand-ins.
  await page.waitForLoadState("networkidle");
  // The clock stands still from here: a scene is at the moment it asks for, however long the page took to load.
  await page.clock.pauseAt(new Date(START));
  const run = async (ms: number) => {
    await page.clock.runFor(ms);
  };
  await run(120);
  const api = (name: string, ...args: unknown[]) =>
    page.evaluate(([n, a]) => (window as unknown as { __looksApi: Record<string, (...x: unknown[]) => void> }).__looksApi[n as string]!(...(a as unknown[])), [name, args] as const);
  const settle = () => page.evaluate(() => { for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) a.finish(); });
  return {
    page,
    settle,
    puzzle: o.puzzle,
    size: o.size,
    run,
    jump: async (ms) => {
      await page.clock.fastForward(ms);
      await run(50);
    },
    moment: async (phase, outcome, ms, intoMs, still = false) => {
      await api("moment", { phase, outcome, ms: ms === Infinity ? 1e12 : ms, intoMs, still });
      await run(34);
    },
    box: async (outcome, f, share = 1) => {
      const upTo = (v: number) => Math.round(v * share);
      await api("box", {
        outcome,
        score: { shown: upTo(f.score), value: f.score, max: 200, text: String(upTo(f.score)), pending: false },
        parts: f.parts.map(([name, value, max]) => ({ name, value, shown: upTo(value), max })),
        line: share < 1 ? "" : f.line,
        still: false,
      });
      await run(1_200);
      await settle();
    },
    shot: async (name) => {
      const file = `${o.out}/${name}-${w}x${h}.png`;
      mkdirSync(dirname(file), { recursive: true });
      await page.screenshot({ path: file });
      return file;
    },
    close: () => context.close(),
  };
}
