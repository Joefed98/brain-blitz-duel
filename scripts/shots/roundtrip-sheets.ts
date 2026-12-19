/**
 * Round Trip (18 Dec 2026), a tool: the built stage in the real puzzle frame (the practice game page on the check
 * harness, as scripts/shots/step2-sheets.ts on the Crowns branch opens it) beside its signed round-3 mockup (#752,
 * docs/mockups/new-games-dec-2026/roundtrip.html; its pictures screenshots/new-games-dec-2026/roundtrip/), at 375×667
 * and 390×844. The built pictures play the mockup's own maps: its <solver> block (the same one src/roundtrip-solve.mjs
 * runs) deals the towns, and the loops drawn are the mockup's (the "good" loop, the crossed loop, the nearest-town loop),
 * drawn through the real stage with the pointer, the pen lifted above it.
 *
 *   bun scripts/shots/roundtrip-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [state…]
 *
 * Writes screenshots/new-games-build-dec-2026/roundtrip/<state>-<size>.png (built | mockup) and sheet-<size>.png.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import { heldKarp, pickFerry, roundTripCosts, ROUND_TRIP_LEVEL_RULES, ROUND_TRIP_REV, ROUND_TRIP_TOLL_KM, RT_MAP_W, type RoundTripLevel, type RoundTripPuzzleData } from "../../src/lib/duel/roundTrip";
import { gradeRoundTrip } from "../../src/lib/duel/roundTrip.server";
import { encodeRoundTrip } from "../../src/lib/duel/roundTrip";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const OUT = resolve("screenshots/new-games-build-dec-2026/roundtrip");
const RAW = resolve("node_modules/.roundtrip-sheets");
const args = process.argv.slice(2);
const mockRoot = args.find((a) => a.startsWith("--mock="))?.slice(7);
const MOCK = mockRoot ? resolve(mockRoot, "docs/mockups/new-games-dec-2026") : "";
const PICS = mockRoot ? resolve(mockRoot, "screenshots/new-games-dec-2026/roundtrip") : "";
if (!mockRoot || !existsSync(resolve(MOCK, "src/pages/roundtrip.js"))) throw new Error("pass --mock=<checkout of claude/zen-faraday-p2h6ow>");
const only = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const SIZES = [
  [375, 667],
  [390, 844],
] as const;
mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });

/* The mockup's maps and loops, from its own code ----------------------------------------------------------------- */
type MockDeal = { T: { x: number; y: number }[]; good: number[]; crossed: number[]; nn: number[]; best: { len: number; tour: number[] } };
const kit = readFileSync(resolve(MOCK, "src/kit.js"), "utf8");
const pageSrc = readFileSync(resolve(MOCK, "src/pages/roundtrip.js"), "utf8");
const rngSrc = kit.match(/function rng\(seed\) \{[\s\S]*?\n\}/)![0];
const block = pageSrc.slice(pageSrc.indexOf("const MAP ="), pageSrc.indexOf("/* ───────── drawing"));
const mockApi = new Function(`${rngSrc}\n${block}\nreturn { deal, riverY };`)() as { deal: (k: string) => MockDeal; riverY: (x: number) => number };

/** The mockup's map as the server stores it (towns in whole 0.1 km units, the river every 2 km). */
function puzzleOf(level: RoundTripLevel): RoundTripPuzzleData {
  const D = mockApi.deal(level);
  const rule = ROUND_TRIP_LEVEL_RULES[level];
  const p: RoundTripPuzzleData = {
    type: "roundtrip",
    roundTripRev: ROUND_TRIP_REV,
    ...(level === "normal" ? {} : { level }),
    timeLimitMs: rule.timeMs,
    towns: D.T.map((t) => ({ x: Math.round(t.x * 10), y: Math.round(t.y * 10) })),
    bestKm: 0,
  };
  if (rule.river) {
    const river: [number, number][] = [];
    for (let x = -20; x <= RT_MAP_W + 20; x += 20) river.push([x, Math.round(mockApi.riverY(x / 10) * 10)]);
    p.river = river;
    p.tollKm = ROUND_TRIP_TOLL_KM;
    p.ferry = pickFerry(p) ?? undefined;
  }
  p.bestKm = heldKarp(roundTripCosts(p)).len;
  return p;
}

type Act = { order: "good" | "crossed" | "nn"; joined: number; toward?: number | "home"; f?: number; finish?: "win" | "loss" | "close"; reveal?: boolean };
type Shot = { state: string; label: string; level: RoundTripLevel; act: (D: MockDeal, n: number) => Act; wait?: number };
const SHOTS: Shot[] = [
  { state: "start", label: "Start", level: "normal", act: () => ({ order: "good", joined: 0 }) },
  { state: "play-a", label: "Play 1", level: "normal", act: (_D, n) => ({ order: "good", joined: Math.ceil(n / 2), f: 0.62 }) },
  { state: "play-b", label: "Play 2 (legs cross)", level: "normal", act: (_D, n) => ({ order: "crossed", joined: n - 1, toward: "home", f: 0.45 }) },
  { state: "win", label: "Win", level: "normal", act: () => ({ order: "good", joined: 99, finish: "close" }), wait: 1500 },
  { state: "loss", label: "Loss (time)", level: "normal", act: (_D, n) => ({ order: "nn", joined: n - 3, finish: "loss" }), wait: 900 },
  { state: "reveal", label: "Reveal", level: "normal", act: () => ({ order: "good", joined: 99, finish: "close", reveal: true }) },
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({
    state: lv,
    label: lv[0]!.toUpperCase() + lv.slice(1),
    level: lv,
    act: (_D: MockDeal, n: number) => ({ order: "good" as const, joined: Math.max(2, Math.round(n * 0.4)), f: 0.5 }),
  })),
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-roundtrip-sheets", buildId: "roundtrip-sheets" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(pub: unknown, w: number, h: number, verdict?: { score: number; isCorrect: boolean }, holdVerdict = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const game = "roundtrip";
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 60_000 });
        await p.waitForTimeout(1800);
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.addInitScript(
        ([g, p, vd, slow]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
              if (held && vd) (held as { verdict?: unknown }).verdict = vd;
              // The win picture: the verdict held back, so the board stays up while its own win plays.
              if (held && slow) (held as { latencyMs?: number }).latencyMs = 120_000;
            },
          });
        },
        [game, pub, verdict ?? null, holdVerdict] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${w}x${h}:`, String(e)));
  return { page, close: () => context.close() };
}

const PEN_LIFT = 46;
async function townAt(page: Page, i: number): Promise<{ x: number; y: number }> {
  const box = await page.locator(`[data-round-trip-stage] [data-town="${i}"] circle`).first().boundingBox();
  if (!box) throw new Error(`town ${i} not on screen`);
  // The town's first circle is its 20 px medallion (or the 44 px reach ring of the next town: same centre).
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function built(shot: Shot, w: number, h: number, file: string) {
  const puzzle = puzzleOf(shot.level);
  const D = mockApi.deal(shot.level);
  const n = D.T.length;
  const act = shot.act(D, n);
  // Expert: the mockup's picture draws its loop the other way round (the design page prints the best tour as
  // 0-3-2-6-4-5-…, the reverse of what its solver block gives here: the two directions tie), so draw it that way.
  const order = shot.level === "expert" ? [0, ...D[act.order].slice(1).reverse()] : D[act.order];
  // The reveal: the full puzzle (real practice returns it, solution and all, with the grade) and the server's own grade
  // of this loop closed at 41 s (the mockup's), in place of the harness's stand-in 150.
  let verdict: { score: number; isCorrect: boolean } | undefined;
  if (act.reveal) {
    const full = { ...puzzle, solution: heldKarp(roundTripCosts(puzzle)).tour };
    const log = encodeRoundTrip([...order.slice(1).map((town, i) => ({ k: "join" as const, town, t: 2000 + i * 3000 })), { k: "join", town: 0, t: 41_000 }]);
    const g = gradeRoundTrip({ puzzle: full, answer: log });
    verdict = { score: g.score, isCorrect: g.isCorrect };
    Object.assign(puzzle, { solution: full.solution });
  }
  const { page, close } = await open(puzzle, w, h, verdict, act.finish === "close" && !act.reveal);
  if (process.env["RT_PROBE"])
    console.log(
      JSON.stringify(
        await page.evaluate(() => {
          const r = (sel: string) => {
            const b = document.querySelector(sel)?.getBoundingClientRect();
            return b ? [Math.round(b.top), Math.round(b.bottom), Math.round(b.width)] : null;
          };
          return { stage: r("[data-round-trip-stage]"), arena: r(".rt-arena"), svg: r(".rt-svg"), dock: r("[data-logic-dock]"), fig: r("[data-figure-own]"), gamestage: r("[data-game-stage]") };
        }),
      ),
    );
  const joined = Math.min(act.joined, n - 1);
  if (act.joined > 0) {
    // The finger goes down 46 px below Start, then jumps from town to town with the pen above it.
    const s = await townAt(page, 0);
    await page.mouse.move(s.x, s.y + PEN_LIFT);
    await page.mouse.down();
    await page.mouse.move(s.x, s.y + PEN_LIFT + 30);
    for (let k = 1; k <= joined; k++) {
      const t = await townAt(page, order[k]!);
      await page.mouse.move(t.x, t.y + PEN_LIFT);
      await page.waitForTimeout(60);
      if (process.env["RT_PROBE"])
        console.log(`want ${order[k]} at ${Math.round(t.x)},${Math.round(t.y)}; joined`, await page.evaluate(() => [...document.querySelectorAll("[data-round-trip-stage] [data-joined]")].map((e) => e.getAttribute("data-town")).join(",")));
    }
    if (act.finish === "close") {
      const t = await townAt(page, 0);
      await page.mouse.move(t.x, t.y + PEN_LIFT);
      await page.mouse.up();
    } else if (act.f !== undefined) {
      const from = await townAt(page, order[joined]!);
      const to = await townAt(page, act.toward === "home" ? 0 : order[joined + 1]!);
      await page.mouse.move(from.x + (to.x - from.x) * act.f, from.y + (to.y - from.y) * act.f + PEN_LIFT);
    } else await page.mouse.up();
  }
  if (act.finish === "close" && !act.reveal) {
    await page.evaluate(() => (window as unknown as { __duelzBoardFinish?: (k: string, t: string) => number }).__duelzBoardFinish?.("win", "roundtrip"));
  }
  if (act.finish === "loss") {
    await page.evaluate(() => (window as unknown as { __duelzBoardFinish?: (k: string, t: string) => number }).__duelzBoardFinish?.("loss", "roundtrip"));
  }
  if (act.reveal) {
    await page.locator("[data-answer-reveal], [data-reveal]").first().waitFor({ timeout: 20_000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(shot.wait ?? 400);
  await page.screenshot({ path: file });
  await close();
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
    const m = resolve(PICS, `roundtrip-${shot.state}-${w}x${h}.png`);
    try {
      await built(shot, w, h, t);
    } catch (e) {
      console.log(`roundtrip ${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const pair = `<div class="pair"><div class="cell"><span class="tag t">Built (in the frame)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup (round 3)</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `${shot.state}-${w}x${h}.png`);
    await compose(`<h1>Round Trip · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`roundtrip ${shot.state} ${w}x${h}`);
  }
  if (only.length) continue;
  const f = resolve(OUT, `sheet-${w}x${h}.png`);
  await compose(`<h1>Round Trip: built beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
  written.push(f);
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
