/**
 * The Number redesign's review drivers (scripts/shots/number-redesign-shots.ts): each plays a few real moves on the
 * live stage, in today's tree and the branch alike (only selectors both trees share). A tool, not a check.
 */
import type { Page } from "playwright";

import { applyOperation, solveTarget, TARGET_OPERATORS } from "../../../src/lib/duel/target";
import type { PuzzleData, TargetStep } from "../../../src/lib/duel/types";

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

export const DRIVERS: Record<string, (page: Page, puzzle: PuzzleData, kind: DriveKind) => Promise<void>> = {
  target: exact,
};
