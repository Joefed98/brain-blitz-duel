/**
 * Timed Practice, with a fixed public deal and a real browser clock. Descriptive only.
 * bun scripts/harness-bundle.ts --build=/tmp/practice-speed
 * bun scripts/audit-dec30/practice-speed.ts --bundle=/tmp/practice-speed [pipes ...]
 * One JSON object per game and viewport, written to stdout. Run one browser at a time.
 */
import { chromium, type BrowserContext, type Page } from "playwright";
import { readFileSync } from "node:fs";
import { serveHarness } from "../harness-bundle";
import { openThemeScreen, fixThemeClock } from "../theme-screens";
import { PUZZLE_CATALOGUE, PUZZLE_TYPES, isPlayable } from "../../src/lib/duel/catalogue";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { PUZZLE_REGISTRY } from "../../src/lib/duel/registry";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { withSeededRandom } from "../../src/lib/duel/random";
import type { PuzzleType } from "../../src/lib/duel/types";

const args = process.argv.slice(2);
const bundle = args.find((s) => s.startsWith("--bundle="))?.slice("--bundle=".length);
if (!bundle) throw new Error("Pass --bundle=<harness directory>");
const requested = args.filter((s) => !s.startsWith("--"));
const games = PUZZLE_TYPES.filter(
  (g) => isPlayable(g) && ["attention", "pattern", "logic"].includes(PUZZLE_CATALOGUE[g].category),
);
// Keep the browser cache warm in the same order as the original sweep.
const order = readFileSync("docs/design/game-briefs-dec30/README.md", "utf8");
const ranks = new Map<string, number>();
for (const match of order.matchAll(/(\d+) \[[^\]]+\]\((\w+)\.md\)/g))
  ranks.set(match[2]!, Number(match[1]));
games.sort((a, b) => (ranks.get(a) ?? Infinity) - (ranks.get(b) ?? Infinity));
for (const g of requested) if (!games.some((id) => id === g)) throw new Error("Unknown game " + g);
const ids = games.filter((g) => !requested.length || requested.includes(g));
const deals: Record<string, unknown> = {};
for (const id of ids) {
  if (PUZZLE_REGISTRY[id].name !== gameDisplayName(id)) throw new Error("Check the name for " + id);
  deals[id] = splitPuzzle(
    withSeededRandom(41, () => generatePuzzle(id, { bankSeed: 41, level: "normal" })),
  ).pub;
}

type Point = [number, number, string];
type Input = { at: number; stage: boolean; queue: number; raf?: number };
type Sample = {
  at: number;
  stage: number;
  start: number;
  first: number;
  loading: number;
  hold: number;
  tick: number;
  text?: string;
  box?: number[];
  enter?: number;
  long: [number, number][];
  plane?: [number, number];
  frames: [number, number][];
  events: Input[];
  stop?: boolean;
};
type Harness = { search: { page: string }; puzzles: Record<string, unknown> };
type ProbeWindow = Window & {
  __harness?: Harness;
  __speed: Sample;
  __target: (i: number) => Point | null;
  __arcadeProbe: (s: { tick: number; planes?: { x: number; y: number }[] }, over: boolean) => void;
};

// Playwright runs this in the browser before the practice page opens.
function init({ first, deals }: { first: string; deals: Record<string, unknown> }) {
  const game = new URL(location.href).searchParams.get("audit") || first;
  const win = window as unknown as ProbeWindow;
  let current = win.__harness;
  const set = (v: Harness) => {
    current = v;
    if (v?.puzzles) {
      v.puzzles[game] = deals[game];
      v.search = { page: game };
    }
  };
  if (current) set(current);
  Object.defineProperty(win, "__harness", { configurable: true, get: () => current, set });
  try {
    localStorage.setItem(
      "duelz-levels:v1",
      JSON.stringify({ catalogue: "normal", games: { [game]: "normal" } }),
    );
  } catch {
    /* A new context can start on an opaque document. */
  }
  const z: Sample = {
    at: 0,
    stage: 0,
    start: 0,
    hold: 0,
    frames: [],
    events: [],
    long: [],
    loading: 0,
    first: 0,
    tick: 0,
  };
  win.__speed = z;
  new PerformanceObserver((xs) => {
    for (const x of xs.getEntries())
      if (z.at && x.startTime + x.duration > z.at) z.long.push([x.startTime - z.at, x.duration]);
  }).observe({ entryTypes: ["longtask"] });
  win.__arcadeProbe = (s, over) => {
    if (!z.at || over) return;
    if (s.tick > 0) z.tick = s.tick;
    if (game === "landing" && s.planes?.length)
      z.plane = [s.planes[0]!.x / 256, s.planes[0]!.y / 256];
  };
  const stage = () =>
    [...document.querySelectorAll<HTMLElement>("[data-game-stage]")].find(
      (e) => !e.closest("[data-start-hold],[data-countdown-preview],.round-intro,[inert]"),
    );
  const loop = (t: number) => {
    const now = performance.now();
    if (!z.first) z.first = now;
    if (!z.start) {
      const b = stage();
      const held = document.querySelector("[data-start-hold]");
      if (!z.hold && held) z.hold = now;
      if (!z.loading && document.querySelector("[data-game-loading]")) z.loading = now;
      if (
        b &&
        !held &&
        !b.querySelector("[data-game-loading]") &&
        b.childElementCount &&
        b.getBoundingClientRect().height > 0
      ) {
        if (!z.stage) {
          z.stage = now;
          z.text = b.innerText.slice(0, 120);
        }
        const r = b.querySelector("[data-game-arena]")?.getBoundingClientRect();
        if (r) z.box = [r.x, r.y, r.width, r.height];
        // Study and shuffle time belong to the wait. A mounted arcade canvas still needs a simulation tick.
        const wait =
          game === "cups"
            ? !b.querySelector('[data-cups-stage][data-phase="pick"]')
            : game === "pairmatch"
              ? !b.querySelector('[aria-label="Face-down card"]')
              : ["landing", "onematch", "tightfit"].includes(game)
                ? !z.tick
                : false;
        if (!wait) z.start = performance.now();
      }
    }
    z.frames.push([t, now]);
    if (!z.stop) requestAnimationFrame(loop);
  };
  document.addEventListener(
    "click",
    (e) => {
      if ((e.target as Element).closest("[data-game-page-play]") && !z.at) {
        z.at = e.timeStamp;
        z.enter = performance.now();
        requestAnimationFrame(loop);
      }
    },
    true,
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!z.start) return;
      const q: Input = {
        at: e.timeStamp - z.start,
        stage: !!(e.target as Element).closest("[data-game-stage]"),
        queue: performance.now() - e.timeStamp,
      };
      z.events.push(q);
      requestAnimationFrame(() => {
        q.raf = performance.now() - e.timeStamp;
      });
    },
    true,
  );
  win.__target = (index) => {
    const b = stage();
    if (!b) return null;
    const area = b.querySelector("[data-game-arena]") ?? b;
    const r = area.getBoundingClientRect();
    if (game === "landing" && z.plane && r) {
      const k = Math.min(r.width / 360, r.height / 640);
      return [
        r.x + r.width / 2 + (z.plane[0] - 180) * k,
        r.y + r.height / 2 + (z.plane[1] - 320) * k,
        "aircraft",
      ];
    }
    // Hit test the live stage. Some games use one delegated pointer surface.
    const candidates = [];
    for (const el of b.querySelectorAll(
      'button,[role="button"],[data-slot-touch],[data-game-arena],[tabindex="0"],[data-pipe-cell]',
    )) {
      if (el.matches(":disabled,[aria-disabled=true]") || el.closest("[inert]")) continue;
      const label = el.getAttribute("aria-label") || el.textContent || "";
      if (
        /^(quit|exit|give up|undo|reset|submit|end round|show answer|check|done|game menu|skip|next|help|pause|restart)\b/i.test(
          label.trim(),
        )
      )
        continue;
      const q = el.getBoundingClientRect(),
        x = q.x + q.width / 2,
        y = q.y + q.height / 2;
      if (q.width < 6 || q.height < 6 || !el.contains(document.elementFromPoint(x, y))) continue;
      candidates.push({
        x,
        y,
        label: label.slice(0, 28),
        button: el.matches('button,[role="button"]'),
      });
    }
    const opts = candidates.filter((c) => c.button);
    if (opts.length) {
      const a = opts[(index * 3 + Math.floor(opts.length / 3)) % opts.length]!;
      return [a.x, a.y, a.label];
    }
    return [
      r.x + r.width * [0.52, 0.64, 0.35][index]!,
      r.y + r.height * [0.54, 0.42, 0.58][index]!,
      "area",
    ];
  };
}

function median(a: number[]) {
  const v = a.filter(Number.isFinite).sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length / 2)]! : null;
}

function measurements(z: Sample) {
  const before = z.frames.filter(([, n]) => n <= z.start);
  const ts = [z.at, ...before.map(([, n]) => n)];
  const startup = ts.slice(1).map((x, i) => x - ts[i]!);
  const live = z.frames.slice(Math.max(0, before.length - 1)).map(([t]) => t);
  const vals = live.slice(1).map((t, i) => t - live[i]!);
  const hit = z.events.filter((x) => x.stage);
  return {
    play: z.start - z.at,
    longest: Math.max(...startup),
    stage: z.stage - z.at,
    hold: z.hold ? z.hold - z.at : null,
    first: z.first - z.at,
    frame: vals.reduce((a, b) => a + b, 0) / vals.length,
    samples: vals.length,
    input: median(hit.map((x) => x.raf ?? NaN)),
    queue: median(hit.map((x) => x.queue)),
    press: hit.length,
    total: z.events.length,
  };
}

async function play(page: Page, game: PuzzleType, desktop: boolean) {
  const button = page.locator("[data-game-page-play]").first();
  await button.waitFor({ timeout: 9000 });
  if ((await button.getAttribute("data-game-page-play")) !== game)
    throw new Error("Wrong game page");
  if (desktop) await button.click({ timeout: 4000 });
  else await button.tap({ timeout: 4000 });
  await page.waitForFunction(
    () => (window as unknown as ProbeWindow).__speed.start > 0,
    undefined,
    { timeout: 18000 },
  );
  const targets: (Point | null)[] = [];
  const until = async (ms: number) => {
    const left = await page.evaluate(
      (ms) => (window as unknown as ProbeWindow).__speed.start + ms - performance.now(),
      ms,
    );
    if (left > 0) await page.waitForTimeout(left);
  };
  for (let i = 0; i < 3; i++) {
    await until(240 + 540 * i);
    const p = await page.evaluate((i) => (window as unknown as ProbeWindow).__target(i), i);
    targets.push(p);
    if (!p) continue;
    if (desktop) await page.mouse.click(p[0], p[1]);
    else await page.touchscreen.tap(p[0], p[1]);
  }
  await until(2000);
  const z = await page.evaluate(() => {
    const z = (window as unknown as ProbeWindow).__speed;
    z.stop = true;
    return z;
  });
  return {
    game,
    targets,
    ...measurements(z),
    longTasks: z.long,
    contents: z.text,
    arena: z.box,
    dispatch: z.enter === undefined ? null : z.enter - z.at,
  };
}

fixThemeClock();
const srv = serveHarness(bundle);
const base = srv.originFor("speed-practice");
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium",
});
try {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    const desktop = w >= 900,
      size = w + "x" + h;
    let context: BrowserContext | undefined, page: Page | undefined;
    for (const game of ids) {
      try {
        if (!page || page.isClosed()) {
          const opened = await openThemeScreen(
            browser,
            base,
            { name: game, mode: "practice", search: { page: game }, plain: true, waitMs: 80 },
            { name: size, w, h, scale: 1, desktop },
            async (c) => {
              context = c;
              await c.addInitScript(init, { first: game, deals });
            },
          );
          page = opened.page;
        } else {
          await page.goto(base + "/safe-area.html?mode=practice&audit=" + game, {
            waitUntil: "domcontentloaded",
            timeout: 45000,
          });
          await page.locator("[data-game-page]").first().waitFor({ timeout: 30000 });
          await page.waitForTimeout(880);
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
        }
        const errors: string[] = [];
        page.removeAllListeners("pageerror");
        page.on("pageerror", (e) => errors.push(e.message.slice(0, 150)));
        console.log(JSON.stringify({ size, ...(await play(page, game, desktop)), errors }));
      } catch (error) {
        console.error(game, size, String(error));
        process.exitCode = 1;
        await context?.close();
        page = context = undefined;
      }
    }
    await context?.close();
  }
} finally {
  await browser.close();
  srv.stop();
}
