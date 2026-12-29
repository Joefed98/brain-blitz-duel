/**
 * Landing Lights (18 Dec 2026), a tool: the built stage in the real puzzle frame (the practice game page on the check
 * harness) beside its signed round-3 mockup (#752, docs/mockups/new-games-dec-2026/landing.html; its pictures
 * screenshots/new-games-dec-2026/landing/), at 375×667 and 390×844.
 *
 * Each built picture is a real run: the round is the server's deal (dealLanding, seed 1 at the picture's level) and the
 * drags are the deal's own planner log (or the start of it, then no input, for the close call and the loss), fed to the
 * stage tick by tick through the dev audit hook (`window.__DUELZ_AUDIT_INPUT__`, src/lib/arcade/auditInput.ts) exactly
 * as a player's drags are recorded. The page clock is paused (Playwright's) and stepped to the picture's sim tick.
 *
 *   bun scripts/shots/landing-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [state…]
 *
 * Writes screenshots/new-games-build-dec-2026/landing/<state>-<size>.png (built | mockup) and sheet-<size>.png.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { LL_RUN_TICKS, landingAdvance, landingInit, landingIsOver, type LandingLevel } from "../../src/lib/arcade/landing";
import { dealLanding } from "../../src/lib/arcade/landingDeal";
import { LANDING_REV, replayLandingRun, type LandingPuzzleData } from "../../src/lib/duel/landing";
import { FIXED_NOW } from "../fixed-clock";
import { landingPhoneRun } from "../landing-run";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../theme-screens";

const GAME = "landing";
const OUT = resolve("screenshots/new-games-build-dec-2026/landing");
const RAW = resolve("node_modules/.landing-sheets");
const args = process.argv.slice(2);
const mockRoot = args.find((a) => a.startsWith("--mock="))?.slice(7);
const PICS = mockRoot ? resolve(mockRoot, "screenshots/new-games-dec-2026/landing") : "";
if (!mockRoot || !existsSync(resolve(PICS, "landing-start-375x667.png"))) throw new Error("pass --mock=<checkout of claude/zen-faraday-p2h6ow>");
const only = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const SIZES = [
  [375, 667],
  [390, 844],
] as const;
mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });

/* The rounds and their logs (Node, the real sim) --------------------------------------------------------------------- */
const deals = new Map<LandingLevel, ReturnType<typeof dealLanding>>();
const dealOf = (level: LandingLevel) => {
  if (!deals.has(level)) deals.set(level, dealLanding(1, level, LANDING_REV));
  return deals.get(level)!;
};
const puzzleOf = (level: LandingLevel): LandingPuzzleData => ({ type: "landing", landingRev: LANDING_REV, ...(level === "normal" ? {} : { level }), seed: 1, arrivals: dealOf(level).arrivals });
/** The planner's log, cut after tick `cut` (the planes then fly on with no more drags). */
const logOf = (level: LandingLevel, cut = LL_RUN_TICKS): ArcadeInputEvent[] => dealOf(level).events.filter((e) => e.t <= cut).map((e) => ({ ...e, d: 0 }));

/** The first tick (from `from`) where `pick` holds on the run of `log`, or `from` when none does. */
function tickWhere(level: LandingLevel, log: ArcadeInputEvent[], pick: (s: ReturnType<typeof landingInit>, held: boolean) => boolean, from = 1): number {
  const by = new Map(log.map((e) => [e.t, e]));
  let s = landingInit(level, dealOf(level).arrivals);
  let held = false;
  while (!landingIsOver(s)) {
    const e = by.get(s.tick + 1) ?? null;
    if (e) held = e.c === 1;
    s = landingAdvance(s, e);
    if (s.tick >= from && pick(s, held)) return s.tick;
  }
  return s.tick;
}
const endTick = (level: LandingLevel, log: ArcadeInputEvent[]) => tickWhere(level, log, () => false);

type Shot = { state: string; label: string; level: LandingLevel; log: () => ArcadeInputEvent[]; tick: () => number; afterMs?: number; reveal?: boolean };
const CUT = 3640; // the Normal deal's log cut here: a close call at about 64 s, then a touch
const SHOTS: Shot[] = [
  {
    state: "start",
    label: "Start (hint)",
    level: "normal",
    log: () => logOf("normal"),
    // The first plane well inside the field, before the first press (the hint shows until then).
    tick: () => Math.min(tickWhere("normal", logOf("normal"), (s) => s.planes.some((p) => p.inside)) + 40, logOf("normal")[0]!.t - 2),
  },
  {
    state: "play-a",
    label: "Play 1 (a drag, a low-fuel plane)",
    level: "normal",
    log: () => logOf("normal"),
    // Inside a held drag with a few ticks of it left (the clock steps 16 ms at a time near the target, so it lands on it).
    tick: () => {
      const ok = (s: ReturnType<typeof landingInit>) => s.held === 1 && s.pts >= 6 && (s.planes.find((p) => p.id === s.sel)?.path.length ?? 0) >= 2 && s.planes.some((p) => p.fuel > 0);
      const log = logOf("normal");
      for (let from = 1; from < LL_RUN_TICKS; ) {
        const t = tickWhere("normal", log, ok, from);
        if (t >= LL_RUN_TICKS) break;
        if (tickWhere("normal", log, (s) => !ok(s), t) >= t + 2) return t;
        from = t + 1;
      }
      throw new Error("play-a: no held drag with a low-fuel plane");
    },
  },
  {
    state: "play-b",
    label: "Play 2 (too close)",
    level: "normal",
    log: () => logOf("normal", CUT),
    tick: () => tickWhere("normal", logOf("normal", CUT), (s) => s.close > 0) + 4,
  },
  { state: "win", label: "Win (75 s, clean)", level: "normal", log: () => logOf("normal"), tick: () => LL_RUN_TICKS, afterMs: 1400 },
  { state: "loss", label: "Loss (a touch)", level: "normal", log: () => logOf("normal", CUT), tick: () => endTick("normal", logOf("normal", CUT)), afterMs: 700 },
  { state: "reveal", label: "Reveal", level: "normal", log: () => logOf("normal"), tick: () => LL_RUN_TICKS, reveal: true },
  { state: "easy", label: "Easy", level: "easy", log: () => logOf("easy"), tick: () => 2400 },
  { state: "normal", label: "Normal", level: "normal", log: () => logOf("normal"), tick: () => 2400 },
  { state: "hard", label: "Hard (jets)", level: "hard", log: () => logOf("hard"), tick: () => 2400 },
  { state: "expert", label: "Expert (jets, helicopters)", level: "expert", log: () => logOf("expert"), tick: () => 2400 },
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-landing-sheets", buildId: "landing-sheets" });
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(pub: unknown, log: ArcadeInputEvent[], w: number, h: number, verdict?: { score: number; isCorrect: boolean }, holdVerdict = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: GAME,
      mode: "practice",
      search: { page: GAME },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().waitFor({ timeout: 60_000 });
        const now = await p.evaluate(() => Date.now());
        await p.clock.pauseAt(now + 200);
        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
        for (let i = 0; i < 1200 && !(await p.locator("[data-game-arena]").count()); i++) await p.clock.runFor(20);
        await p.locator("[data-game-arena]").first().waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.clock.install({ time: FIXED_NOW });
      await ctx.addInitScript(
        ([g, p, vd, slow, events]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
              if (held && vd) (held as { verdict?: unknown }).verdict = vd;
              if (held && slow) (held as { latencyMs?: number }).latencyMs = 120_000;
            },
          });
          // The stage reads the log once a sim tick (auditEventAt): the count is the sim's tick.
          const w = window as unknown as { __llTicks: number; __DUELZ_AUDIT_INPUT__: unknown };
          w.__llTicks = 0;
          w.__DUELZ_AUDIT_INPUT__ = {
            get events() {
              w.__llTicks++;
              return events;
            },
          };
        },
        [GAME, pub, verdict ?? null, holdVerdict, log] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${w}x${h}:`, String(e)));
  return { page, close: () => context.close() };
}

const ticks = (page: Page) => page.evaluate(() => (window as unknown as { __llTicks: number }).__llTicks);
/** Steps the paused clock until the sim has run `target` ticks (or stops moving at the run's end). */
async function untilTick(page: Page, target: number) {
  let last = -1;
  let still = 0;
  for (let i = 0; i < 20000; i++) {
    const t = await ticks(page);
    if (t >= target) return t;
    still = t === last ? still + 1 : 0;
    if (still > 200) return t;
    last = t;
    const left = target - t;
    await page.clock.runFor(left > 40 ? Math.floor((left - 20) * (1000 / 60)) : 16);
  }
  throw new Error(`tick ${target} not reached`);
}

async function built(shot: Shot, w: number, h: number, file: string) {
  const puzzle = puzzleOf(shot.level);
  const log = shot.log();
  const tick = shot.tick();
  let verdict: { score: number; isCorrect: boolean } | undefined;
  if (shot.reveal) {
    const { answer } = landingPhoneRun(puzzle, log);
    const r = replayLandingRun(puzzle, answer);
    verdict = { score: r.score, isCorrect: r.score === 200 };
  }
  const { page, close } = await open(puzzle, log, w, h, verdict, !shot.reveal);
  const at = await untilTick(page, tick);
  if (shot.afterMs) await page.clock.runFor(shot.afterMs);
  if (shot.reveal) {
    await page.clock.runFor(8000);
    await page.clock.resume();
    await page.locator("[data-answer-reveal], [data-reveal]").first().waitFor({ timeout: 30_000 }).catch(() => undefined);
    await page.waitForTimeout(2500);
  }
  await page.screenshot({ path: file });
  await close();
  return at;
}

const comp = await browser.newPage({ deviceScaleFactor: 1 });
async function compose(html: string, file: string) {
  const page = resolve(RAW, "compose.html");
  writeFileSync(
    page,
    `<!doctype html><html><head><style>
    body { margin: 0; background: #07070A; color: #F5F5F7; font-family: system-ui, sans-serif; }
    h1 { margin: 18px 24px 0; font-size: 28px; } h1 small { font-size: 18px; color: #BDBDCC; font-weight: 500; margin-left: 10px; }
    .grid { display: grid; gap: 18px 28px; padding: 16px 24px 24px; }
    .pair { display: flex; gap: 10px; } .cell { display: flex; flex-direction: column; gap: 6px; }
    .tag { font-size: 18px; font-weight: 800; } .tag.t { color: #7CFFB2; } .tag.m { color: #F2C75C; }
    .st { font-size: 20px; font-weight: 800; grid-column: 1 / -1; margin-top: 6px; }
    img { display: block; border-radius: 14px; box-shadow: 0 0 0 2px #2A2A36; }
  </style></head><body>${html}</body></html>`,
  );
  await comp.setViewportSize({ width: 1600, height: 900 });
  await comp.goto(pathToFileURL(page).href);
  await comp.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await comp.screenshot({ path: file, fullPage: true });
}

const written: string[] = [];
for (const [w, h] of SIZES) {
  const cells: string[] = [];
  for (const shot of SHOTS) {
    if (only.length && !only.includes(shot.state)) continue;
    const t = resolve(RAW, `built-${shot.state}-${w}x${h}.png`);
    const m = resolve(PICS, `landing-${shot.state}-${w}x${h}.png`);
    let at = 0;
    try {
      at = await built(shot, w, h, t);
    } catch (e) {
      console.log(`landing ${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const pair = `<div class="pair"><div class="cell"><span class="tag t">Built (in the frame)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup (round 3)</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `${shot.state}-${w}x${h}.png`);
    await compose(`<h1>Landing Lights · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`landing ${shot.state} ${w}x${h} (sim tick ${at})`);
  }
  if (only.length) continue;
  const f = resolve(OUT, `sheet-${w}x${h}.png`);
  await compose(`<h1>Landing Lights: built beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
  written.push(f);
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
