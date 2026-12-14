/**
 * The Number redesign's review drivers (scripts/shots/number-redesign-shots.ts): each plays a few real moves on the
 * live stage, in today's tree and the branch alike (only selectors both trees share). A tool, not a check.
 */
import type { Page } from "playwright";

import { applyOperation, solveTarget, TARGET_OPERATORS } from "../../../src/lib/duel/target";
import type { BalancePuzzleData, KakuroPuzzleData, NumberPyramidPuzzleData, NumlinePuzzleData, PuzzleData, TargetStep } from "../../../src/lib/duel/types";
import { numlineShare, numlineValue } from "../../../src/lib/duel/numline";

export type DriveKind = "mid" | "win" | "loss";

/** A route in the fewest steps (the same search as numberRedesign.ts, inlined so today's tree can run it). */
function fewest(tiles: number[], target: number): TargetStep[] | null {
  const n = tiles.length;
  for (let k = 2; k <= n; k++) {
    const pick: number[] = [];
    let found: TargetStep[] | null = null;
    const rec = (start: number) => {
      if (found) return;
      if (pick.length === k) {
        const r = solveTarget(pick.map((i) => tiles[i]!), target);
        if (r && r.length === k - 1) found = r;
        return;
      }
      for (let i = start; i < n; i++) {
        pick.push(i);
        rec(i + 1);
        pick.pop();
      }
    };
    rec(0);
    if (found) return found;
  }
  return null;
}
void applyOperation;
void TARGET_OPERATORS;

async function clickTile(page: Page, value: number): Promise<void> {
  await page.evaluate((v) => {
    const tiles = [...document.querySelectorAll<HTMLButtonElement>("[data-game-stage] [data-tile-id]")].filter((b) => !b.disabled && !b.hasAttribute("aria-pressed") || b.getAttribute("aria-pressed") === "false");
    const hit = tiles.find((b) => (b.querySelector(".exact-face")?.textContent ?? b.textContent ?? "").trim() === String(v));
    hit?.click();
  }, value);
  await page.waitForTimeout(260);
}

async function clickOp(page: Page, op: string): Promise<void> {
  const shown = op === "-" ? "−" : op;
  await page.evaluate((o) => {
    const btn = [...document.querySelectorAll<HTMLButtonElement>("[data-game-stage] .exact-op")].find((b) => b.textContent?.trim() === o);
    btn?.click();
  }, shown);
  await page.waitForTimeout(200);
}

async function exact(page: Page, puzzle: PuzzleData, kind: DriveKind): Promise<void> {
  if (puzzle.type !== "target") return;
  const first = puzzle.targets?.[0] ?? { tiles: puzzle.tiles, target: puzzle.target };
  const route = fewest(first.tiles, first.target) ?? [];
  const steps = kind === "win" ? route : route.slice(0, Math.max(1, route.length - 1));
  for (const step of steps) {
    await clickTile(page, step.a);
    await clickOp(page, step.operator);
    await clickTile(page, step.b);
  }
  if (kind === "mid") {
    // A number and a sign picked for the next step, as a player mid-move.
    const next = route[steps.length];
    if (next) {
      await clickTile(page, next.a);
      await clickOp(page, next.operator);
    }
  }
}

/** Ballpark: a touch at a share of the line, on today's tape (x) or the redesign's ruler (y), then Place. */
async function placeAt(page: Page, share: number): Promise<void> {
  const at = await page.evaluate((s) => {
    const glass = document.querySelector<SVGRectElement>("[data-game-stage] [data-ruler] rect[fill='url(#bpr-glass)']");
    if (glass) {
      const r = glass.getBoundingClientRect();
      const top = r.top + 8;
      const bot = r.bottom - 8;
      return { x: r.left + r.width / 2, y: bot - s * (bot - top) };
    }
    const tape = document.querySelector<SVGGElement>("[data-game-stage] [data-numline-ruler]");
    const svg = tape?.ownerSVGElement;
    if (!tape || !svg) return null;
    const box = svg.getBoundingClientRect();
    const t = tape.getBoundingClientRect();
    return { x: box.left + 22 + s * (box.width - 44), y: t.top + t.height / 2 };
  }, share);
  if (!at) return;
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(120);
}
async function pressPlace(page: Page): Promise<void> {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll<HTMLButtonElement>("[data-game-stage] [data-game-controls='actions'] button")].find((x) => x.textContent?.trim() === "Place");
    b?.click();
  });
  await page.waitForTimeout(260);
}

async function ballpark(page: Page, puzzle: PuzzleData, kind: DriveKind): Promise<void> {
  if (puzzle.type !== "numline") return;
  const p = puzzle as NumlinePuzzleData;
  const truths = p.stages.map((st, s) => st.items.map((_, i) => Math.max(0, Math.min(1, numlineShare(st, numlineValue(p.values![s]![i]!))))));
  // A believable spread: mostly close, one a little out, one wide on the loss.
  const offs = kind === "loss" ? [0.06, -0.12, 0.24] : [0.008, -0.022, 0.012, -0.045, 0.004];
  const lines = kind === "win" ? 3 : 1;
  const count = kind === "win" ? 5 : kind === "loss" ? 3 : 2;
  for (let s = 0; s < lines; s++) {
    for (let i = 0; i < count; i++) {
      const t = truths[s]![i]!;
      const d = offs[i % offs.length]!;
      await placeAt(page, Math.max(0, Math.min(1, t + d > 1 ? t - d : t + d)));
      await pressPlace(page);
    }
    if (kind === "win" && s < lines - 1) await page.waitForTimeout(1900);
  }
  if (kind === "mid") await placeAt(page, Math.max(0, Math.min(1, truths[0]![2]! + 0.05)));
}

/** Integer Pyramid: tap a tray stone showing `value`, then the place `cell` (both trees share these selectors). */
async function setStone(page: Page, value: number, cell: number): Promise<void> {
  const tile = await page.evaluate((v) => {
    const t = [...document.querySelectorAll<HTMLElement>("[data-game-stage] .pyramid-tray-tile")].find((el) => el.textContent?.trim() === String(v) && !el.classList.contains("opacity-30"));
    if (!t) return null;
    const r = t.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, value);
  if (!tile) return;
  await page.mouse.click(tile.x, tile.y);
  await page.waitForTimeout(120);
  const at = await page.evaluate((c) => {
    const els = [...document.querySelectorAll<HTMLElement>(`[data-game-stage] [data-np-cell="${c}"]`)];
    const el = els[els.length - 1];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, cell);
  if (!at) return;
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(220);
}

async function pyramid(page: Page, puzzle: PuzzleData, kind: DriveKind): Promise<void> {
  if (puzzle.type !== "numpyramid") return;
  const p = puzzle as NumberPyramidPuzzleData;
  const boards = kind === "win" ? p.pyramids.length : 1;
  for (let i = 0; i < boards; i++) {
    const b = p.pyramids[i]!;
    // Bottom row first, so each sum is judged as it is built.
    const cells = b.givens.map((g, c) => (g == null ? c : -1)).filter((c) => c >= 0).sort((x, y) => y - x);
    const take = kind === "win" ? cells.length : kind === "loss" ? Math.max(1, cells.length - 3) : Math.min(2, cells.length);
    for (const c of cells.slice(0, take)) await setStone(page, p.solutions![i]![c]!, c);
    if (kind === "win" && i < boards - 1) await page.waitForTimeout(1300);
  }
}

/** Counterweight: tap tray cup `tray`, then the notch `peg` (by its index among the notch buttons, both trees). */
async function hangWeight(page: Page, tray: number, peg: number): Promise<void> {
  await page.evaluate((t) => document.querySelector<HTMLButtonElement>(`[data-game-stage] [data-tray-cup="${t}"]`)?.click(), tray);
  await page.waitForTimeout(150);
  await page.evaluate((g) => [...document.querySelectorAll<HTMLButtonElement>("[data-game-stage] .balance-notch")][g]?.click(), peg);
  await page.waitForTimeout(300);
}

async function counterweight(page: Page, puzzle: PuzzleData, kind: DriveKind): Promise<void> {
  if (puzzle.type !== "balance") return;
  const p = puzzle as BalancePuzzleData;
  const scales = kind === "win" ? p.scales.length : 1;
  for (let i = 0; i < scales; i++) {
    const sol = p.solutions![i]!;
    // The loss leaves the last weight off (the beam tips); mid hangs one.
    const n = kind === "win" ? sol.length : kind === "loss" ? Math.max(1, sol.length - 1) : 1;
    for (let t = 0; t < n; t++) await hangWeight(page, t, sol[t]!);
    if (kind === "win" && i < scales - 1) await page.waitForTimeout(1500);
  }
}

/** Kakuro: tap a square, then the digit key (both trees share these selectors). */
async function setDigit(page: Page, cell: number, digit: number): Promise<void> {
  await page.evaluate((c) => document.querySelector<HTMLElement>(`[data-game-stage] [data-kakuro-cell="${c}"]`)?.click(), cell);
  await page.waitForTimeout(60);
  await page.evaluate(([c, d]) => {
    void c;
    const key = [...document.querySelectorAll<HTMLButtonElement>("[data-game-stage] .kakuro-key")].find((b) => b.textContent?.trim() === String(d));
    key?.click();
  }, [cell, digit] as const);
  await page.waitForTimeout(140);
}

async function kakuro(page: Page, puzzle: PuzzleData, kind: DriveKind): Promise<void> {
  if (puzzle.type !== "kakuro") return;
  const p = puzzle as KakuroPuzzleData;
  const sol = p.solution ?? [];
  const cells = p.white.filter((c) => (sol[c] ?? 0) > 0);
  const take = kind === "win" ? cells.length : kind === "loss" ? Math.max(1, cells.length - 4) : Math.min(3, cells.length);
  for (const c of cells.slice(0, take)) await setDigit(page, c, sol[c]!);
  if (kind === "mid") {
    // The redesign's clue tap: the first clue's across half (top right), to show its digit sets (today: nothing).
    const at = await page.evaluate(() => {
      const clue = document.querySelector<HTMLElement>("[data-game-stage] .kakuro-clue[role='button']");
      if (!clue) return null;
      const r = clue.getBoundingClientRect();
      return { x: r.left + r.width * 0.75, y: r.top + r.height * 0.25 };
    });
    if (at) await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(300);
  }
}

export const DRIVERS: Record<string, (page: Page, puzzle: PuzzleData, kind: DriveKind) => Promise<void>> = {
  target: exact,
  numline: ballpark,
  numpyramid: pyramid,
  balance: counterweight,
  kakuro,
};
