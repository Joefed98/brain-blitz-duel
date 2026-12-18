/**
 * True Colours (18 Dec 2026), a tool: the built stage in the real puzzle frame (the practice game page on the check
 * harness) beside its signed round-3 mockup (#752, docs/mockups/new-games-dec-2026/truecolours.html; its pictures
 * screenshots/new-games-dec-2026/truecolours/), at 375×667 and 390×844. The built pictures play the mockup's own deals:
 * its DEAL block (with its kit's rng and its level seeds) deals the cards, and the grabs are the mockup's (the cards it
 * pictures, the slips it marks), tapped on the real stage on a paused page clock (Playwright's), so each picture is
 * taken at the moment the mockup draws: just after a grab, in a lock, mid-window.
 *
 *   bun scripts/shots/truecolours-sheets.ts --mock=<checkout of claude/zen-faraday-p2h6ow> [state…]
 *
 * Writes screenshots/new-games-build-dec-2026/truecolours/<state>-<size>.png (built | mockup) and sheet-<size>.png.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";

import { TC_TIME_MS, TRUE_COLOURS_LEVEL_RULES, TRUE_COLOURS_REV, encodeTrueColours, tcAnswers, type TrueColoursLevel, type TrueColoursPuzzleData, type TrueColoursTap } from "../../src/lib/duel/trueColours";
import { gradeTrueColours } from "../../src/lib/duel/trueColours.server";
import { FIXED_NOW } from "../fixed-clock";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../theme-screens";

const GAME = "truecolours";
const OUT = resolve("screenshots/new-games-build-dec-2026/truecolours");
const RAW = resolve("node_modules/.truecolours-sheets");
const args = process.argv.slice(2);
const mockRoot = args.find((a) => a.startsWith("--mock="))?.slice(7);
const MOCK = mockRoot ? resolve(mockRoot, "docs/mockups/new-games-dec-2026") : "";
const PICS = mockRoot ? resolve(mockRoot, "screenshots/new-games-dec-2026/truecolours") : "";
if (!mockRoot || !existsSync(resolve(MOCK, "src/pages/truecolours.js"))) throw new Error("pass --mock=<checkout of claude/zen-faraday-p2h6ow>");
const only = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const SIZES = [
  [375, 667],
  [390, 844],
] as const;
mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });

/* The mockup's deals, from its own code ---------------------------------------------------------------------------- */
type MockCard = { items: { o: number; c: number; flip: boolean; word: boolean }[]; ans: number; kind: "true" | "none"; trick: string | null };
const kit = readFileSync(resolve(MOCK, "src/kit.js"), "utf8");
const pageSrc = readFileSync(resolve(MOCK, "src/pages/truecolours.js"), "utf8");
const rngSrc = kit.match(/function rng\(seed\) \{[\s\S]*?\n\}/)![0];
const block = pageSrc.slice(pageSrc.indexOf("// DEAL START"), pageSrc.indexOf("// DEAL END"));
const mockApi = new Function(`${rngSrc}\n${block}\nreturn { deal: (k) => dealRound(LV[k]) };`)() as { deal: (k: string) => { cards: MockCard[] } };
const cardsOf = (level: TrueColoursLevel) => mockApi.deal(level).cards;

/** The mockup's round as the server stores it (the items, flags only where set, and each card's answer). */
function puzzleOf(level: TrueColoursLevel): TrueColoursPuzzleData {
  const cards = cardsOf(level);
  const L = TRUE_COLOURS_LEVEL_RULES[level];
  const items = cards.map((c) => ({ items: c.items.map((x) => ({ o: x.o, c: x.c, ...(x.flip ? { flip: true as const } : {}), ...(x.word ? { word: true as const } : {}) })) }));
  items.forEach((c, i) => {
    if (tcAnswers(c.items, L.n).set.join() !== String(cards[i]!.ans)) throw new Error(`${level} card ${i}: the mockup's answer is not the rule's`);
  });
  return { type: "truecolours", trueColoursRev: TRUE_COLOURS_REV, ...(level === "normal" ? {} : { level }), timeLimitMs: TC_TIME_MS, cards: items, answers: cards.map((c) => c.ans) };
}
const find = (cards: MockCard[], pred: (c: MockCard, i: number) => boolean, from = 0) => {
  for (let i = from; i < cards.length; i++) if (pred(cards[i]!, i)) return i;
  return from;
};

/** One card's plan: grab right after `ms` (after the face lands), a wrong grab first, or no grab (the picture is taken). */
type Step = { card: number; wrong?: number; ms: number; right: boolean };
type Shot = { state: string; label: string; level: TrueColoursLevel; plan: (cards: MockCard[]) => { steps: Step[]; after: number; finish?: "win" | "loss"; reveal?: boolean } };

/** Cards 0..k-1 grabbed right (with the listed slips), then the last step. */
function run(cards: MockCard[], upTo: number, ms: (i: number) => number, slips: number[] = []): Step[] {
  const n = cards.length;
  return Array.from({ length: Math.min(upTo, n) }, (_, i) => ({ card: i, ms: ms(i), right: true, ...(slips.includes(i) ? { wrong: wrongFor(cards[i]!, 5) } : {}) }));
}
function wrongFor(c: MockCard, n: number): number {
  const onCard = c.items.find((it) => it.o !== c.ans && !it.flip);
  return onCard ? onCard.o : (c.ans + 1) % n;
}
const rt = (i: number) => 480 + ((i * 37) % 29) * 10;

const SHOTS: Shot[] = [
  { state: "start", label: "Start", level: "normal", plan: () => ({ steps: [], after: 1100 }) },
  {
    state: "play-a",
    label: "Play 1",
    level: "normal",
    plan: (cards) => {
      const i = find(cards, (c) => c.kind === "true", 4);
      return { steps: [...run(cards, i, rt), { card: i, ms: 620, right: true }], after: 90 };
    },
  },
  {
    state: "play-b",
    label: "Play 2 (odd one out)",
    level: "normal",
    plan: (cards) => {
      const i = find(cards, (c) => c.kind === "none", 11);
      return { steps: [...run(cards, i, rt, [5]), { card: i, ms: 580, right: true }], after: 120 };
    },
  },
  { state: "win", label: "Win", level: "normal", plan: (cards) => ({ steps: run(cards, 20, rt, [8]), after: 1600, finish: "win" }) },
  {
    state: "loss",
    label: "Loss (third wrong grab)",
    level: "normal",
    plan: (cards) => {
      const i = find(cards, (c) => c.kind === "true", 10);
      const steps = run(cards, i, rt).map((s) => (s.card === 3 || s.card === 7 ? { ...s, wrong: wrongFor(cards[s.card]!, 5) } : s));
      return { steps: [...steps, { card: i, ms: 640, right: false, wrong: wrongFor(cards[i]!, 5) }], after: 900, finish: "loss" };
    },
  },
  { state: "reveal", label: "Reveal", level: "normal", plan: (cards) => ({ steps: run(cards, 20, rt, [8]), after: 200, reveal: true }) },
  {
    state: "easy",
    label: "Easy",
    level: "easy",
    plan: (cards) => {
      const i = find(cards, (c) => c.kind === "none", 2);
      return { steps: [...run(cards, i, rt), { card: i, ms: 1350, right: false }], after: 0 };
    },
  },
  {
    state: "normal",
    label: "Normal (a slip breaks ×3)",
    level: "normal",
    plan: (cards) => {
      const i = find(cards, (c) => c.kind === "true", 7);
      return { steps: [...run(cards, i, rt), { card: i, ms: 660, right: false, wrong: wrongFor(cards[i]!, 5) }], after: 200 };
    },
  },
  {
    state: "hard",
    label: "Hard (upside down)",
    level: "hard",
    plan: (cards) => {
      const i = find(cards, (c) => c.trick === "flip" && c.items.some((it) => it.flip && it.o === it.c));
      return { steps: [...run(cards, i, rt, [2]).map((s) => ({ ...s, ...(s.wrong !== undefined ? { wrong: wrongFor(cards[s.card]!, 6) } : {}) })), { card: i, ms: 1000, right: false }], after: 0 };
    },
  },
  {
    state: "expert",
    label: "Expert (a word)",
    level: "expert",
    plan: (cards) => {
      const i = find(cards, (c) => c.trick === "word");
      return { steps: [...run(cards, i, rt, [1]).map((s) => ({ ...s, ...(s.wrong !== undefined ? { wrong: wrongFor(cards[s.card]!, 7) } : {}) })), { card: i, ms: 880, right: false }], after: 0 };
    },
  },
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-truecolours-sheets", buildId: "truecolours-sheets" });
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(pub: unknown, w: number, h: number, verdict?: { score: number; isCorrect: boolean }, holdVerdict = false): Promise<{ page: Page; close: () => Promise<void> }> {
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
        // The clock stops before Play, then steps until the stage is up: the round starts on the paused clock.
        const now = await p.evaluate(() => Date.now());
        await p.clock.pauseAt(now + 200);
        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
        for (let i = 0; i < 600 && !(await p.locator("[data-true-colours-stage]").count()); i++) await p.clock.runFor(20);
        await p.locator("[data-true-colours-stage]").waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.clock.install({ time: FIXED_NOW });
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
              if (held && slow) (held as { latencyMs?: number }).latencyMs = 120_000;
            },
          });
        },
        [GAME, pub, verdict ?? null, holdVerdict] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${w}x${h}:`, String(e)));
  return { page, close: () => context.close() };
}

const stage = "[data-true-colours-stage]";
async function card(page: Page): Promise<{ card: number; face: string }> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return { card: Number(el?.getAttribute("data-tc-card") ?? -1), face: el?.getAttribute("data-tc-face") ?? "" };
  }, stage);
}
/** Steps the paused clock until card `k`'s face has just landed. */
async function untilFace(page: Page, k: number) {
  for (let i = 0; i < 4000; i++) {
    const c = await card(page);
    if (c.card === k && c.face === "up") return;
    await page.clock.runFor(c.card === k ? 1 : 10);
  }
  throw new Error(`card ${k} never came up (${JSON.stringify(await card(page))})`);
}
async function tap(page: Page, i: number) {
  const box = await page.locator(`${stage} [data-tc-token="${i}"] circle`).last().boundingBox();
  if (!box) throw new Error(`token ${i} not on screen`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.touchscreen.tap(x, y).catch(async () => {
    await page.mouse.click(x, y);
  });
}

async function built(shot: Shot, w: number, h: number, file: string) {
  const puzzle = puzzleOf(shot.level);
  const cards = cardsOf(shot.level);
  const plan = shot.plan(cards);
  // The reveal: the full puzzle (real practice returns it, answers and all, with the grade) and the server's own grade
  // of this run in place of the harness's stand-in 150.
  let verdict: { score: number; isCorrect: boolean } | undefined;
  const { answers: _hidden, ...pub } = puzzle;
  if (plan.reveal) {
    const taps: TrueColoursTap[] = [];
    let t = 1500;
    for (const s of plan.steps) {
      t += s.ms;
      if (s.wrong !== undefined) {
        taps.push({ o: s.wrong, t });
        t += 600;
      }
      if (s.right) taps.push({ o: puzzle.answers![s.card]!, t });
      t += 250;
    }
    const g = gradeTrueColours({ puzzle, answer: encodeTrueColours(taps) });
    verdict = { score: g.score, isCorrect: g.isCorrect };
  }
  const { page, close } = await open(plan.reveal ? puzzle : pub, w, h, verdict, plan.finish !== undefined);
  for (const s of plan.steps) {
    await untilFace(page, s.card);
    if (s.wrong !== undefined) {
      await page.clock.runFor(s.ms);
      await tap(page, s.wrong);
      if (!s.right) break;
      await page.clock.runFor(620);
      await tap(page, puzzle.answers![s.card]!);
      continue;
    }
    await page.clock.runFor(s.ms);
    if (s.right) await tap(page, puzzle.answers![s.card]!);
  }
  if (plan.after) await page.clock.runFor(plan.after);
  if (plan.finish) {
    await page.evaluate((k) => (window as unknown as { __duelzBoardFinish?: (k: string, t: string) => number }).__duelzBoardFinish?.(k, "truecolours"), plan.finish);
    await page.clock.runFor(plan.finish === "win" ? 1600 : 900);
  }
  if (plan.reveal) {
    await page.clock.resume();
    await page.locator("[data-answer-reveal], [data-reveal]").first().waitFor({ timeout: 30_000 }).catch(() => undefined);
    await page.waitForTimeout(1800);
  }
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
    const m = resolve(PICS, `truecolours-${shot.state}-${w}x${h}.png`);
    try {
      await built(shot, w, h, t);
    } catch (e) {
      console.log(`truecolours ${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      continue;
    }
    const pair = `<div class="pair"><div class="cell"><span class="tag t">Built (in the frame)</span><img src="${pathToFileURL(t).href}" width="${w}" height="${h}"></div><div class="cell"><span class="tag m">Signed mockup (round 3)</span><img src="${pathToFileURL(m).href}" width="${w}" height="${h}"></div></div>`;
    const f = resolve(OUT, `${shot.state}-${w}x${h}.png`);
    await compose(`<h1>True Colours · ${shot.label}<small>${w}×${h}</small></h1><div class="grid">${pair}</div>`, f);
    written.push(f);
    cells.push(`<div><div class="st">${shot.label}</div>${pair}</div>`);
    console.log(`truecolours ${shot.state} ${w}x${h}`);
  }
  if (only.length) continue;
  const f = resolve(OUT, `sheet-${w}x${h}.png`);
  await compose(`<h1>True Colours: built beside the signed mockup<small>${w}×${h}</small></h1><div class="grid" style="grid-template-columns: repeat(3, auto)">${cells.join("")}</div>`, f);
  written.push(f);
}
await browser.close();
await server.close();
console.log(`wrote ${written.length} pictures to ${OUT}`);
process.exit(0);
