/**
 * What the six Logic part C recipes share: the deal the page is showing, solved here from its public half, and played by
 * taps and drags on the live board. No recipe seeds a board or asks for a finish.
 */
import type { Page } from "playwright";

import { vialRulesOf } from "../../../src/lib/duel/agreed/potions";
import { vialPour, vialPourAmount, type VialBoard } from "../../../src/lib/duel/agreed/vials";
import { solveVials } from "../../../src/lib/duel/agreed/vialsSolve.server";
import { solveKiller, type KillerPuzzle } from "../../../src/lib/duel/killerSudoku";
import { tubesPourLimit } from "../../../src/lib/duel/moveLimits";
import { rectCells, rectValid, type ShikakuClue, type ShikakuRect } from "../../../src/lib/duel/shikaku";
import { countTentSolutions, type TentsBoard } from "../../../src/lib/duel/tents";
import type { TowerMove } from "../../../src/lib/duel/tower";
import { scatterCode, scatterFramePeg, scatterRoute } from "../../../src/lib/duel/towerScatterSolve";
import { trCountSolutions, trRules, trSide } from "../../../src/lib/duel/trail";
import { tubesCapacity, tubesSolved, type TubeMove } from "../../../src/lib/duel/tubes";
import type { TowerPuzzleData, TrailPuzzleData, TubesPuzzleData } from "../../../src/lib/duel/types";
import type { Recipe } from "./recipe";

/** The public deal of the live stage, read from the page's own React props (a dealt level's answer is never in it). */
export async function dealt<T>(page: Page, selector = "[data-look]"): Promise<T> {
  await page.locator(selector).first().waitFor({ state: "attached" });
  return page.evaluate((sel) => {
    const el = document.querySelector(sel) as unknown as Record<string, unknown>;
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!;
    type Fiber = { return: Fiber | null; memoizedProps: { puzzle?: unknown } | null };
    for (let f = el[key] as Fiber | null; f; f = f.return) if (f.memoizedProps?.puzzle) return JSON.parse(JSON.stringify(f.memoizedProps.puzzle));
    throw new Error(`no puzzle above ${sel}`);
  }, selector) as Promise<T>;
}

async function centre(page: Page, selector: string): Promise<{ x: number; y: number }> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function tap(page: Page, selector: string): Promise<void> {
  const at = await centre(page, selector);
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(30);
}

/** Plays the first `take(total)` steps of a solve. */
type Take = (total: number) => number;
export const all: Take = (n) => n;
export const half: Take = (n) => Math.ceil(n / 2);
export const but =
  (left: number): Take =>
  (n) =>
    Math.max(1, n - left);

/** The one way to cut the grid, first free square first. */
function cut(clues: readonly ShikakuClue[], size: number, height: number): ShikakuRect[] {
  const used = new Array<boolean>(size * height).fill(false);
  const out: ShikakuRect[] = [];
  const walk = (): boolean => {
    const first = used.indexOf(false);
    if (first < 0) return true;
    const r0 = Math.floor(first / size);
    const c0 = first % size;
    for (let r1 = r0; r1 < height; r1++)
      for (let c1 = c0; c1 < size; c1++) {
        const rect = { r0, c0, r1, c1 };
        const cells = rectCells(rect, size);
        if (cells.some((c) => used[c])) break;
        if (!rectValid(rect, clues, size)) continue;
        for (const c of cells) used[c] = true;
        out.push(rect);
        if (walk()) return true;
        out.pop();
        for (const c of cells) used[c] = false;
      }
    return false;
  };
  if (!walk()) throw new Error("no way to cut this deal");
  return out;
}

export async function shikaku(page: Page, take: Take): Promise<void> {
  const p = await dealt<{ clues: ShikakuClue[]; size: number; height?: number }>(page);
  const rects = cut(p.clues, p.size, p.height ?? p.size);
  const rows = p.height ?? p.size;
  // Easy is drawn on its side (shikaku.tsx shikakuShownCell).
  const turned = (await page.locator("[data-look] [data-logic2='shikaku'][data-turned]").count()) > 0;
  const square = (r: number, c: number) => centre(page, `[data-look] [data-logic2='shikaku'] > :nth-child(${(turned ? c * rows + (rows - 1 - r) : r * p.size + c) + 1})`);
  for (const r of rects.slice(0, take(rects.length))) {
    const a = await square(r.r0, r.c0);
    const b = await square(r.r1, r.c1);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 2 });
    await page.mouse.move(b.x, b.y, { steps: 2 });
    await page.mouse.up();
    await page.waitForTimeout(30);
  }
}

export async function sudoku(page: Page, take: Take): Promise<void> {
  const p = await dealt<KillerPuzzle>(page);
  const solution = solveKiller(p.givens, p.cages)!;
  const open = solution.map((_, cell) => cell).filter((cell) => !p.givens[cell]);
  for (const cell of open.slice(0, take(open.length))) {
    await tap(page, `[data-killer-cell="${cell}"]`);
    await tap(page, `.killer-pad .killer-key:nth-child(${solution[cell]!})`);
  }
}

export async function tents(page: Page, take: Take): Promise<void> {
  const p = await dealt<TentsBoard>(page);
  let found: number[] = [];
  countTentSolutions(p, 1, (t) => (found = [...t]));
  for (const cell of found.slice(0, take(found.length))) await tap(page, `[data-puzzle-play] [data-tent-cell="${cell}"]`);
}

export async function tower(page: Page, take: Take): Promise<void> {
  const p = await dealt<TowerPuzzleData>(page);
  const { targetPeg, discs } = p;
  const real = (frame: number) => [0, 1, 2, 3].find((peg) => scatterFramePeg(peg, targetPeg) === frame)!;
  const route: TowerMove[] = scatterRoute(scatterCode(p.start!, targetPeg, discs), discs)!.map((m) => ({ from: real(m.from), to: real(m.to) }));
  for (const move of route.slice(0, take(route.length))) {
    await tap(page, `[data-tower-post="${move.from}"]`);
    await tap(page, `[data-tower-post="${move.to}"]`);
    await page.waitForTimeout(260);
  }
}

export async function trail(page: Page, take: Take): Promise<void> {
  const p = await dealt<TrailPuzzleData>(page);
  let found: number[] = [];
  trCountSolutions(p.givens, 1, trSide(p.givens.length), (path) => (found = [...path]), undefined, trRules(p));
  const steps = found.slice(1);
  for (const cell of steps.slice(0, take(steps.length))) await tap(page, `[data-puzzle-play] [data-trail-cell="${cell}"]`);
}

const flask = (n: number) => `[data-puzzle-play] [data-tubes-slot]:has([data-flask="${n}"])`;

/** Legal pours that never sort the rack, up to the deal's limit. */
function wander(p: TubesPuzzleData): TubeMove[] {
  const rules = vialRulesOf(p)!;
  const limit = tubesPourLimit(p)!;
  const capacity = tubesCapacity(p.tubes);
  const walk = (board: VialBoard, moves: TubeMove[]): TubeMove[] | null => {
    if (moves.length === limit) return moves;
    for (let from = 0; from < board.tubes.length; from++)
      for (let to = board.tubes.length - 1; to >= 0; to--) {
        if (vialPourAmount(rules, board, from, to, capacity) <= 0) continue;
        const next = vialPour(rules, board, { from, to }, capacity);
        if (tubesSolved(next.tubes, capacity)) continue;
        const found = walk(next, [...moves, { from, to }]);
        if (found) return found;
      }
    return null;
  };
  return walk({ tubes: p.tubes, uses: rules.vial.uses }, []) ?? [];
}

async function pour(page: Page, moves: readonly TubeMove[]): Promise<void> {
  for (const move of moves) {
    // As a thumb does: the second flask once the first is seen to rise, the next pour once this one has gone in.
    await tap(page, flask(move.from));
    await page.locator(`[data-flask="${move.from}"][data-lifted]`).waitFor({ state: "attached" });
    await tap(page, flask(move.to));
    await page.locator("[data-flask][data-lifted]").waitFor({ state: "detached" });
    await page.waitForTimeout(400);
  }
}

export async function tubes(page: Page, take: Take): Promise<void> {
  const p = await dealt<TubesPuzzleData>(page);
  const solved = solveVials(p.tubes, vialRulesOf(p)!, tubesPourLimit(p) ?? Infinity);
  if (solved.kind !== "solved") throw new Error(`the search could not sort this rack (${solved.kind})`);
  await pour(page, solved.route.slice(0, take(solved.route.length)));
}

/** The mouse off the board: the app lights the button under a mouse, which no phone ever shows. */
const aside = (page: Page): Promise<void> => page.mouse.move(1, 1);

export async function tubesSpent(page: Page): Promise<void> {
  await pour(page, wander(await dealt<TubesPuzzleData>(page)));
  await aside(page);
  await followClock(page);
}

/**
 * The compare tool stops the page's clock and moves it by hand, but css animations keep to real time, so its "half way" and
 * "settled" frames would catch a css finish at whatever moment the photograph was taken. This ties every animation on the
 * page to the page's own clock from here on, for the tool's pictures only.
 */
async function followClock(page: Page): Promise<void> {
  if (!process.argv[1]?.endsWith("signed-compare.ts")) return;
  await page.evaluate(() => {
    const begun = new Map<Animation, number>();
    setInterval(() => {
      const now = performance.now();
      for (const a of document.getAnimations()) {
        if (a.playState === "finished") continue;
        if (!begun.has(a)) begun.set(a, now - Number(a.currentTime ?? 0));
        const at = now - begun.get(a)!;
        const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
        if (at >= end) a.finish();
        else {
          a.pause();
          a.currentTime = at;
        }
      }
    }, 16);
  });
}

/** One picture: a real deal at a level, played by `solve` as far as `take` says. */
export const at = (level: "easy" | "expert", solve: (page: Page, take: Take) => Promise<void>, take: Take): Recipe => ({
  level,
  play: async ({ page }) => {
    await solve(page, take);
    await aside(page);
    if (take !== half) await followClock(page);
  },
});
