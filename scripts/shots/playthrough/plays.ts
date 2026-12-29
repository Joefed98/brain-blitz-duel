/**
 * How the playthrough audit (run.ts) plays each puzzle on the running app: the round-end recipes (scripts/shots/round-ends/)
 * where a game has them, and the players below for the rest. Every input is a real tap, drag or key; the three canvas runs
 * with no recipe (Bonk, Pull!, Landing Lights) play a bot's own input log through the dev audit hook.
 *
 * `half` leaves the board part way (the timed-out run); `win` finishes it from the start (the quick run, and the slow one
 * once the clock has been moved on). `live` marks a round that runs by itself, so it is never jumped.
 */
import { oneMatchLog } from "../../onematch-run";
import { tightFitLog } from "../../tightfit-run";
import type { Page } from "playwright";

import { dealLanding } from "../../../src/lib/arcade/landingDeal";
import { chainBoardIndex, chainRequiredAt } from "../../../src/lib/duel/chain";
import { cupsAnswerOf } from "../../../src/lib/duel/cups";
import { PAINT_PLAY_H, PAINT_W, PAINT_Y0, PAINT_Y1, paintDiff } from "../../../src/lib/duel/doubleTakePainted";
import { mazeFastest } from "../../../src/lib/duel/attentionPlay/labyrinth";
import { gapsOf } from "../../../src/lib/duel/wordPlay/lookout";
import { makeRng, SKILLS } from "../../puzzle-fairness/kit";
import { KITS_ENGINE } from "../../puzzle-fairness/kits-engine";
import { decodeClayRun } from "../../../src/lib/duel/clayShoot";
import { decodeWhackRun } from "../../../src/lib/duel/whack";
import { wordSlideLine } from "../word-answers";
import type { Recipe, Recipes } from "../round-ends/recipe";

/** "help" is not a play: the help sheet and the board's buttons, side by side. */
export type Way = "quick" | "slow" | "timeout" | "help";
export interface PlayCtx {
  page: Page;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  puzzle: any;
  level: "easy" | "expert";
  way: Way;
  wait: (ms: number) => Promise<void>;
  /** The round has ended (its finish has begun). */
  ended: () => Promise<boolean>;
}
export interface Play {
  half: (ctx: PlayCtx) => Promise<unknown>;
  win: (ctx: PlayCtx) => Promise<unknown>;
  /** The run's own clock is stepped by the play itself, `slow` being its own weaker run. */
  live?: { slow?: (ctx: PlayCtx) => Promise<unknown> };
  /** An arcade input log, handed to the page before Ready. */
  audit?: (ctx: Pick<PlayCtx, "puzzle" | "level" | "way">) => { events: unknown[] };
  /** Rough ms the win takes, so the slow run starts early enough. */
  winMs?: number;
}

const R = (name: string): Promise<Recipes> => import(`../round-ends/${name}.ts`).then((m) => m.default as Recipes);
const ctxOf = (c: PlayCtx) => ({ page: c.page, puzzle: c.puzzle, wait: c.wait }) as never;
const recipe = (name: string, kind: keyof Recipes) => async (c: PlayCtx) => ((await R(name))[kind] as Recipe).play!(ctxOf(c));
/** A game whose recipe plays any level. */
const ready = (name: string, winMs = 8000): Play => ({ half: async (c) => recipe(name, c.level)(c), win: recipe(name, "win"), winMs });

const half = (n: number) => Math.ceil(n / 2);
const none = () => 0;
const box = async (page: Page, sel: string, n = 0) => {
  const b = await page.locator(sel).nth(n).boundingBox();
  if (!b) throw new Error(`nothing at ${sel} ${n}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, b };
};
const click = async (page: Page, sel: string, n = 0) => {
  const at = await box(page, sel, n);
  await page.mouse.click(at.x, at.y);
};
/** Holds the page's clock and steps it, so a run that plays itself takes a few real seconds. */
async function step(c: PlayCtx, done: () => Promise<boolean>, ms = 100, most = 2400) {
  await c.page.clock.pauseAt((await c.page.evaluate(() => Date.now())) + 300);
  for (let i = 0; i < most; i++) {
    if (await done()) return;
    await c.page.clock.runFor(ms);
  }
}

/* ------------------------------------------------------------ the games with no recipe */

const S = "[data-game-stage]";

const tilegrid = (share: number) => async ({ page, puzzle, wait }: PlayCtx) => {
  const to = (puzzle.solution as (string | null)[]).flatMap((l, i) => (l ? [[l, i] as const] : []));
  for (const [letter, cell] of to.slice(0, Math.ceil(to.length * share))) {
    await page.locator(`${S} [data-tg-loose]`, { hasText: new RegExp(`^${letter}$`) }).first().click();
    await click(page, `${S} [data-tg-cell="${cell}"]`);
    await wait(60);
  }
  if (share === 1) {
    await wait(300);
    const done = page.getByRole("button", { name: /^Done/ });
    if (await done.isEnabled().catch(() => false)) await done.click().catch(() => undefined);
  }
};

const wordslide = (left: number) => async ({ page, puzzle, wait }: PlayCtx) => {
  const size = Math.round(Math.sqrt(puzzle.grid.length));
  // The level bank stores a legal line for every deal; a deal that is not in it is searched for.
  const { SLIDER_PLAY_BANK } = await import("@/lib/duel/wordPlay/sliderBank.server");
  const start = (puzzle.grid as string[]).join("");
  const banked = Object.values(SLIDER_PLAY_BANK).flat().find((e) => e[0] === start);
  const line = banked ? banked[3].split(",") : wordSlideLine(puzzle);
  for (const move of line.slice(0, line.length - left)) {
    const m = /^([rc])(\d)([+-])$/.exec(move);
    if (!m) throw new Error(`a move this driver cannot make: ${move}`);
    const i = Number(m[2]), mid = Math.floor(size / 2);
    const a = await box(page, `${S} [data-cell="${m[1] === "r" ? i * size + mid : mid * size + i}"]`);
    const d = m[3] === "+" ? 1 : -1;
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x + (m[1] === "r" ? d * a.b.width * 0.95 : 0), a.y + (m[1] === "c" ? d * a.b.height * 0.95 : 0), { steps: 6 });
    await page.mouse.up();
    await wait(420);
  }
};

const wordhunt = (most: number) => async (c: PlayCtx) => {
  const { page, puzzle, wait } = c;
  for (const { path } of (puzzle.words as { path: number[] }[]).slice(0, most)) {
    if (await c.ended()) return;
    for (const cell of path) await click(page, `${S} [data-cell="${cell}"]`), await wait(30);
    await page.locator("[data-fg-submit]").click({ timeout: 3000 }).catch(() => undefined);
    await wait(420);
  }
};

const letterwheel = (share: number) => async (c: PlayCtx) => {
  const { trace } = await import("../round-ends/letterwheel");
  for (const w of (c.puzzle.words as string[]).slice(0, Math.ceil(c.puzzle.words.length * share))) await trace({ ...(ctxOf(c) as object), wait: (ms: number) => c.wait(Math.min(ms, 550)) } as never, w);
};

const wordsearch = (whole: boolean) => async (c: PlayCtx) => {
  const { drag } = await import("../round-ends/wordsearch");
  const list = c.puzzle.placements as { cells: number[] }[];
  for (const p of whole ? list : list.slice(0, half(list.length))) await drag(ctxOf(c), p.cells);
  if (!whole) return;
  await c.page.locator("[data-ws-message]").waitFor();
  for (const gap of gapsOf(c.puzzle.messages[0] as string)) await click(c.page, `[data-ws-gap="${gap}"]`);
  await c.wait(300);
  await c.page.locator("[data-ws-check]").click();
};

const strikeout = (words: number) => async (c: PlayCtx) => {
  const { page, puzzle, wait } = c;
  for (const [w, raw] of (puzzle.words as string[]).slice(0, words).entries()) {
    const word = raw.toUpperCase(), given = puzzle.givens[w] as string;
    await page.getByRole("button", { name: /^Solve/ }).first().click();
    await wait(160);
    for (let i = 0; i < word.length; i++) if (given[i] === "_") await click(page, `${S} [data-key="${word[i]}"]`), await wait(25);
    await wait(80);
    await page.getByRole("button", { name: /^Solve/ }).first().click();
    if (w < puzzle.words.length - 1) await page.locator(`${S} [data-so-row="${w}"][data-so-row-state="solved"]`).first().waitFor({ state: "attached", timeout: 10_000 }).catch(() => undefined);
    await wait(450);
  }
};

const swapword = (left: number) => async ({ page, puzzle, wait }: PlayCtx) => {
  const swaps = (puzzle.repair as string).split(",").map((s) => s.split("-").map(Number) as [number, number]);
  await wait(1000);
  for (const [a, b] of swaps.slice(0, swaps.length - left)) {
    await click(page, `${S} [data-sw-tile="${a}"]`);
    await wait(60);
    await click(page, `${S} [data-sw-tile="${b}"]`);
    await wait(520);
  }
};

const numhunt = (share: number) => async (c: PlayCtx) => {
  const order = (c.puzzle.spots as { n: number }[]).map((s) => s.n).sort((a, b) => (c.puzzle.descending ? b - a : a - b));
  for (const n of order.slice(0, Math.ceil(order.length * share))) {
    await c.page.locator(`${S} button[aria-label="Circle ${n}"]`).click({ force: true, timeout: 4000 });
    await c.wait(40);
  }
};

/** The spots of this board that carry the chain's next charm. */
const chainNext = (puzzle: PlayCtx["puzzle"], links: number, used: number[][]): number => {
  const board = chainBoardIndex(links, puzzle), need = chainRequiredAt(puzzle, links)!;
  return (puzzle.boards[board] as { shape: string; colour: string }[]).findIndex((n, i) => !(used[board] ?? []).includes(i) && n.shape === need.shape && n.colour === need.colour);
};
const chain = (links: number) => async (c: PlayCtx) => {
  const used: number[][] = [];
  const total = (c.puzzle.chainLevel?.links as number) ?? 40;
  const block = (c.puzzle.chainLevel?.block as number) ?? 8;
  for (let k = 0; k < Math.min(total, links); k++) {
    if (k % block === 0 && k) await c.wait(350);
    const node = chainNext(c.puzzle, k, used);
    await click(c.page, `${S} [data-pointer-index="${node}"]`);
    (used[chainBoardIndex(k, c.puzzle)] ??= []).push(node);
    await c.wait(120);
  }
};

/** Double Take: the middle of each difference, tapped on the second picture (panelFit's scale and crop, from the panel's size). */
const spotdiff = (all: boolean) => async (c: PlayCtx) => {
  const pictures = c.puzzle.painted as { scene: string; changes: string[]; hidden?: string }[];
  for (const [i, pic] of pictures.entries()) {
    await c.page.locator(`${S} [data-dt-scene="${pic.scene}"]`).waitFor({ timeout: 10_000 });
    await c.wait(250);
    const counted = pic.changes.filter((id) => id !== pic.hidden).map((id) => paintDiff(pic.scene as never, id)!);
    for (const d of all ? counted : counted.slice(0, 2)) {
      const p = (await c.page.locator(`${S} [data-dt-paint-panel]`).first().boundingBox())!;
      const s = p.width / PAINT_W, seen = p.height / s;
      const y0 = Math.max(PAINT_Y0, Math.min(PAINT_Y1 - seen, PAINT_PLAY_H / 2 - seen / 2));
      await c.page.mouse.click(p.x + Math.max(3, Math.min(p.width - 3, d.x * s)), p.y + Math.max(3, Math.min(p.height - 3, (d.y - y0) * s)));
      await c.wait(160);
    }
    if (!all) return;
    if (i < pictures.length - 1) await c.wait(400);
  }
};

const maze = (share: number) => async (c: PlayCtx) => {
  const { page, puzzle } = c;
  const cols = puzzle.cols as number, rows = puzzle.rows as number;
  // The fastest way out, keys and gates included (the round's own search); older boards have only their solution.
  const tour = mazeFastest(puzzle as never, 125)?.route ?? (puzzle.solution as number[]);
  const svg = (await page.locator(`${S} [data-maze-board]`).boundingBox())!;
  const at = (cell: number) => ({ x: svg.x + ((cell % cols) + 0.5) * (svg.width / cols), y: svg.y + (Math.floor(cell / cols) + 0.5) * (svg.height / rows) });
  const list = tour.slice(0, Math.ceil(tour.length * share));
  await page.mouse.move(at(list[0]!).x, at(list[0]!).y);
  await page.mouse.down();
  for (let i = 1; i < list.length; i++) {
    await page.mouse.move(at(list[i]!).x, at(list[i]!).y);
    // Turning back would take squares off the plan the ball has not walked yet (the way in to a key): let it arrive first.
    if (list[i + 1] === list[i - 1])
      for (let k = 0; k < 900 && !(await c.ended()) && (await page.locator(`${S} [data-maze-head]`).first().getAttribute("data-maze-head")) !== String(list[i]); k++) await c.wait(40);
  }
  if (share < 1) await c.wait(6000);
  else for (let i = 0; i < 900 && !(await c.ended()); i++) await c.wait(100);
  await page.mouse.up();
};

const bomb = (left: number) => async (c: PlayCtx) => {
  const steps = (c.puzzle.sequence as string).split(",");
  for (const s of steps.slice(0, steps.length - left)) {
    await click(c.page, s[0] === "b" ? `${S} [data-bomb-key="${s.slice(1)}"]` : `${S} [data-bomb-wire-row="${Number(s.slice(1)) + 1}"]`);
    await c.wait(350);
  }
  if (!left) await c.page.getByRole("button", { name: "Defuse" }).click();
};

const pairmatch = (share: number) => async (c: PlayCtx) => {
  const cards = c.puzzle.cards as { shape: string; colour: string }[];
  const by = new Map<string, number[]>();
  cards.forEach((x, i) => by.set(`${x.shape}${x.colour}`, [...(by.get(`${x.shape}${x.colour}`) ?? []), i]));
  const pairs = [...by.values()].flatMap((l) => Array.from({ length: l.length / 2 }, (_, k) => [l[k * 2]!, l[k * 2 + 1]!]));
  // The opening look, then the cards turn over.
  await c.page.locator(`${S} [data-pair-look]`).waitFor({ state: "attached", timeout: 8000 }).catch(() => undefined);
  await c.page.locator(`${S} [data-pair-look]`).waitFor({ state: "detached", timeout: 40_000 });
  await c.wait(500);
  for (const pair of pairs.slice(0, Math.ceil(pairs.length * share)))
    for (const i of pair) {
      await click(c.page, `${S} [data-pair-card]`, i);
      await c.wait(230);
    }
};

const commonground = (most: number) => async (c: PlayCtx) => {
  for (let k = 0; k < most && !(await c.ended()); k++) {
    const pair = c.page.locator(`${S} [data-pair="${k}"]`);
    if (!(await pair.waitFor({ timeout: 5000 }).then(() => true, () => false))) return;
    const of = (n: number) => pair.locator("[data-card]").nth(n).locator("[data-symbol]").evaluateAll((els) => els.map((e) => e.getAttribute("data-symbol")!));
    const [a, b] = [await of(0), await of(1)];
    const same = a.find((s) => b.includes(s))!;
    const r = (await pair.locator("[data-card]").first().locator(`[data-symbol="${same}"]`).boundingBox())!;
    await c.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await c.wait(330);
  }
};

const cups = (rounds: number, lateMs = 0) => async (c: PlayCtx) => {
  let at = 0;
  const list = c.puzzle.rounds as never[];
  const stage = c.page.locator("[data-cups-stage]");
  await step(c, async () => {
    if (at >= rounds || (await c.ended())) return true;
    if ((await stage.getAttribute("data-phase")) !== "pick") return false;
    if (lateMs) await c.page.clock.runFor(lateMs);
    await click(c.page, `${S} [data-cups-cup][data-slot="${cupsAnswerOf(list[at]!)}"]`);
    at++;
    await c.page.clock.runFor(160);
    return at >= rounds;
  }, 60);
  await c.page.clock.resume();
};

/** Bonk, Pull! and Landing Lights: the log plays itself; the clock is stepped to its end. */
const engine = (game: "whack" | "clayshoot"): Play => ({
  audit: ({ puzzle, way }) => {
    const play = KITS_ENGINE.find((k) => k.type === game)!.play(puzzle, makeRng(20261204), way === "slow" ? SKILLS.average : SKILLS.near);
    const raw = play.steps.at(-1)?.answer ?? "";
    const run = game === "whack" ? decodeWhackRun(raw) : decodeClayRun(raw, puzzle.clayRev);
    const end = run.endTick || Math.max(...run.events.map((e) => e.t));
    return { events: run.events.filter((e) => way !== "timeout" || e.t < end / 4).map((e) => ({ t: e.t, k: e.k, a: e.a, b: e.b, c: e.c, d: e.d ?? 0 })) };
  },
  half: runOut,
  win: runOut,
  live: {},
});
async function runOut(c: PlayCtx) {
  await step(c, c.ended, 120);
  await c.page.clock.resume();
}
const landing: Play = {
  audit: ({ puzzle, level, way }) => {
    const { events } = dealLanding(puzzle.seed, level, puzzle.landingRev);
    return { events: way === "quick" ? events : events.filter((e) => e.t < (way === "slow" ? 1800 : 700)) };
  },
  half: runOut,
  win: runOut,
  live: {},
};

const onematch: Play = {
  audit: ({ puzzle, way }) => {
    const events = oneMatchLog(puzzle, way === "slow" ? 700 : 40);
    return { events: way === "timeout" ? events.slice(0, 7) : events };
  },
  half: runOut,
  win: runOut,
  live: {},
};
const tightfit: Play = {
  audit: ({ puzzle, way }) => {
    const events = tightFitLog(puzzle, way === "slow" ? 60 : 12);
    return { events: way === "timeout" ? events.slice(0, 12) : events };
  },
  half: runOut,
  win: runOut,
  live: {},
};

/* ------------------------------------------------------------ runs that play themselves, by their recipes */

/** A recipe that steps a held clock: let go of it after, so the finish plays in its own time. */
const held = (play: (c: PlayCtx) => Promise<unknown>) => async (c: PlayCtx) => {
  await play(c);
  await c.page.clock.resume();
};

/** Word Thief banks itself once nothing more can be made: a word its recipe was still spelling then is not a fault. */
const thief = (c: PlayCtx) =>
  recipe("wordthief", "win")(c).catch(async (e) => {
    if (!(await c.ended())) throw e;
  });

export const PLAYS: Record<string, Play> = {
  tilegrid: { half: tilegrid(0.5), win: tilegrid(1) },
  wordslide: { half: wordslide(1), win: wordslide(0) },
  wordhunt: { half: wordhunt(2), win: wordhunt(14), winMs: 25_000 },
  letterwheel: { half: letterwheel(0.5), win: letterwheel(1), winMs: 24_000 },
  wordsearch: { half: wordsearch(false), win: wordsearch(true), winMs: 16_000 },
  strikeout: { half: strikeout(2), win: strikeout(9), winMs: 30_000 },
  swapword: { half: swapword(4), win: swapword(0), winMs: 20_000 },
  numhunt: { half: numhunt(0.5), win: numhunt(1), winMs: 10_000 },
  chain: { half: chain(7), win: chain(999), winMs: 24_000 },
  spotdiff: { half: spotdiff(false), win: spotdiff(true) },
  maze: { half: maze(0.5), win: maze(1), winMs: 62_000 },
  bomb: { half: bomb(1), win: bomb(0) },
  pairmatch: { half: pairmatch(0.5), win: pairmatch(1), winMs: 32_000 },
  commonground: { half: commonground(8), win: commonground(60), winMs: 16_000 },
  cups: { half: cups(3), win: cups(99), live: { slow: cups(99, 900) } },
  whack: engine("whack"),
  clayshoot: engine("clayshoot"),
  landing,
  onematch,
  tightfit,
  // Expert's target is two long words, so its half is one.
  wordsmith: { half: async (c) => (await import("../round-ends/wordsmith")).play(ctxOf(c), (a, b) => b.length - a.length || (a < b ? -1 : 1), c.level === "expert" ? 1 : 2), win: recipe("wordsmith", "win"), winMs: 22_000 },
  wordthief: { half: async (c) => (await import("../round-ends/wordthief")).play(ctxOf(c), 2), win: thief, live: {} },
  // Its field runs on its own ticks, which a jump of the page's clock does not move: its time-out is waited for.
  minesweeper: { half: async (c) => (await recipe("minesweeper", "easy")(c), waitOut(c)), win: async (c) => clearField(c), winMs: 12_000 },
  blockparty: { half: async (c) => (await import("../round-ends/blockparty")).lay(c.page, c.level, half, true), win: async (c) => (await import("../round-ends/blockparty")).lay(c.page, c.level, none), winMs: 16_000 },
  flow: { half: async (c) => (await import("../round-ends/flow")).draw(c.page, c.level, half, true), win: async (c) => (await import("../round-ends/flow")).draw(c.page, c.level, none) },
  gravity: { half: async (c) => (await import("../round-ends/gravity")).tip(c.page, c.level, half, c.level === "easy" ? 0 : 1), win: async (c) => (await import("../round-ends/gravity")).tip(c.page, c.level, none), winMs: 25_000 },
  iceslide: { half: async (c) => (await import("../round-ends/iceslide")).slide(c.page, c.level, half), win: async (c) => (await import("../round-ends/iceslide")).slide(c.page, c.level, none), winMs: 12_000 },
  laser: { half: async (c) => (await import("../round-ends/laser")).shoot(c.page, c.level, true), win: async (c) => (await import("../round-ends/laser")).shoot(c.page, c.level, false) },
  blueprint: { half: async (c) => (await import("../round-ends/blueprint")).build(c.page, 2, true), win: async (c) => (await import("../round-ends/blueprint")).build(c.page, 0, true) },
  codebreaker: { half: async (c) => recipe("codebreaker", c.level)(c), win: recipe("codebreaker", "win"), winMs: 14_000 },
  snap: { half: held(recipe("snap", "loss-clock")), win: held(recipe("snap", "win")), live: {} },
  blowfirst: { half: held(recipe("blowfirst", "loss-clock")), win: held(recipe("blowfirst", "win")), live: {} },
  sprint: { half: held(recipe("sprint", "loss-clock")), win: held(recipe("sprint", "win")), live: {} },
  truecolours: { half: held(recipe("truecolours", "loss-clock")), win: held(recipe("truecolours", "win")), live: {} },
  tendrop: { half: held(recipe("tendrop", "loss-clock")), win: held(recipe("tendrop", "win")), live: {} },
  // Every other game: its recipe plays any deal at any level.
  ...Object.fromEntries(
    "balance target numpyramid checkout numline kakuro balltrack bridges fences fillomino flood lightup nonogram pipes push queens rings roundtrip safe shikaku sudoku tents tower trail trio tubes unblock untangle"
      .split(" ")
      .map((g) => [g, ready(g, 14_000)]),
  ),
};

async function waitOut(c: PlayCtx) {
  for (let i = 0; i < 400 && !(await c.ended()); i++) await c.wait(500);
}

async function clearField(c: PlayCtx) {
  const { clear } = await import("../round-ends/minesweeper");
  await clear(c.page, 0, c.level === "easy");
}
