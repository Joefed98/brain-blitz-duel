/**
 * What the six Pattern part B recipes share: the deal the page is showing, its stored answer, and real thumbs. A win and a
 * loss play the fixed example, whose answer the tool hands over; Easy and Expert are dealt in the page, so their answers
 * are found again in the game's own deals.
 */
import type { Page } from "playwright";

import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { decodePushSolution, pushShutters, walkPushSolution } from "../../../src/lib/duel/push";
import type { PuzzleType, PushPuzzleData, UnblockPuzzleData } from "../../../src/lib/duel/types";
import { applyMove, decodeMoves } from "../../../src/lib/duel/unblock";
import { unblockLot } from "../../../src/lib/duel/types";
import { untangleCount, untangleDropProblem, type UntanglePuzzleData } from "../../../src/lib/duel/untangle";
import { utToPx } from "../../../src/puzzles/untangleScene";
import type { Recipe } from "./recipe";

/** The live stage's public deal, read from the page's own React props. */
export async function dealt<T>(page: Page): Promise<T> {
  const board = page.locator("[data-game-stage] [data-stage-column]").first();
  await board.waitFor({ state: "attached" });
  return board.evaluate((el) => {
    type Fiber = { return: Fiber | null; memoizedProps: { puzzle?: unknown } | null };
    const own = el as unknown as Record<string, Fiber>;
    for (let f: Fiber | null = own[Object.keys(own).find((k) => k.startsWith("__reactFiber$"))!]!; f; f = f.return) if (f.memoizedProps?.puzzle) return JSON.parse(JSON.stringify(f.memoizedProps.puzzle));
    throw new Error("no deal on the stage");
  }) as Promise<T>;
}

/** The whole deal behind a public one: the bank deals the same boards from a seed, so the answer comes with the match. */
export function answered<T>(type: PuzzleType, level: "easy" | "expert", pub: T, same: (a: T, b: T) => boolean): T {
  for (let bankSeed = 1; bankSeed < 6_000; bankSeed++) {
    const full = generatePuzzle(type, { level, bankSeed } as never) as T;
    if (same(full, pub)) return full;
  }
  throw new Error(`${type}: this ${level} deal is in no bank seed tried`);
}

export async function centre(page: Page, selector: string): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await page.locator(`[data-game-stage] ${selector}`).first().boundingBox();
  if (!box) throw new Error(`nothing at ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width, height: box.height };
}

async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]): Promise<void> {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 2 });
  await page.mouse.move(...to, { steps: 2 });
  await page.mouse.up();
}

/** Heave: the stored pushes walked out by swiping, `left` pushes short of the end. */
export async function heave(page: Page, full: PushPuzzleData, left = 0): Promise<void> {
  const pushes = decodePushSolution(full.solution ?? "");
  const c = await centre(page, ".hv-play");
  const by = { U: [0, -56], D: [0, 56], L: [-56, 0], R: [56, 0] } as const;
  for (const dir of walkPushSolution(full.walls, full.pusher, full.crates, pushes.slice(0, Math.max(0, pushes.length - left)), pushShutters(full))) {
    await drag(page, [c.x, c.y], [c.x + by[dir][0], c.y + by[dir][1]]);
    await page.waitForTimeout(110);
  }
}

/** Gridlock: the stored slides dragged, `left` slides short of the end. */
export async function gridlock(page: Page, full: UnblockPuzzleData, left = 0): Promise<void> {
  const lot = unblockLot(full as never), moves = decodeMoves(full.solution ?? "");
  const grid = (await page.locator("[data-unblock-grid]").first().boundingBox())!;
  const cw = grid.width / lot.cols, ch = grid.height / lot.rows;
  let cars = full.vehicles;
  for (const move of moves.slice(0, Math.max(0, moves.length - left))) {
    const car = cars.find((v) => v.id === move.id)!, across = car.axis === "h";
    const x = grid.x + (car.col + (across ? car.len / 2 : 0.5)) * cw, y = grid.y + (car.row + (across ? 0.5 : car.len / 2)) * ch;
    await drag(page, [x, y], across ? [x + (move.to - car.col) * cw, y] : [x, y + (move.to - car.row) * ch]);
    await page.waitForTimeout(260);
    cars = applyMove(cars, move, lot)!;
  }
}

/** Untangle: one bead carried to a spot on the board's own grid. */
export async function carry(page: Page, dots: readonly (readonly number[])[], k: number, to: readonly number[]): Promise<void> {
  const box = (await page.locator("[data-ut-board]").first().boundingBox())!;
  const at = (q: readonly number[]) => utToPx({ bw: box.width, bh: box.height, pad: 26 }, q).map((v, i) => v + (i ? box.y : box.x)) as [number, number];
  await drag(page, at(dots[k]!), at(to));
  await page.waitForTimeout(180);
}

/** Untangle with no stored answer: the `drops` drags that each undo the most crossings. */
export async function ease(page: Page, deal: UntanglePuzzleData, drops: number): Promise<void> {
  const dots = deal.dots.map((d) => [...d]);
  for (let i = 0; i < drops; i++) {
    let best: { left: number; k: number; to: number[] } | null = null;
    for (let k = 0; k < deal.n; k++)
      for (let x = 100; x <= 900; x += 80)
        for (let y = 100; y <= 900; y += 80) {
          if (untangleDropProblem(deal, dots, k, x, y)) continue;
          const left = untangleCount(dots.map((d, m) => (m === k ? [x, y] : d)), deal.edges);
          if (left > 0 && (!best || left < best.left)) best = { left, k, to: [x, y] };
        }
    if (!best) return;
    await carry(page, dots, best.k, best.to);
    dots[best.k] = best.to;
  }
}

/**
 * The compare tool steps a stopped clock by hand, but a finish's CSS runs on real time, so its pictures would show the two
 * apart (a card back still turning in a settled frame). This holds every running animation to the page's own clock; a whole
 * round played live (pattern-b-rounds.ts) is left alone.
 */
export async function pinned(page: Page): Promise<void> {
  await page.evaluate(() => {
    if ((window as never as { __liveRound?: boolean }).__liveRound) return;
    const from = new WeakMap<Animation, number>();
    setInterval(() => {
      for (const a of document.getAnimations()) {
        const now = performance.now(), end = Number(a.effect?.getComputedTiming().endTime ?? 0);
        if (!from.has(a)) from.set(a, now - Number(a.currentTime ?? 0));
        a.pause();
        a.currentTime = Number.isFinite(end) ? Math.min(end, now - from.get(a)!) : now - from.get(a)!;
      }
    }, 50);
  });
}

/** An end's recipe, its pictures held to the page's clock. */
export const end = (play: Recipe["play"]): Recipe => ({
  play: async (ctx) => {
    await pinned(ctx.page);
    await play?.(ctx);
  },
});
