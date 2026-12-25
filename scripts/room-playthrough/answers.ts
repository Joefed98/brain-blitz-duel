/**
 * What the room playthrough's players send. A puzzle's full answer comes from the kits and drivers the checks already use
 * (as standard-live-check builds it); an arcade run's is a recorded input log (scripts/fixtures/replay-runs.json, read
 * only), which the server replays on the room's own deal, so the stored score is that log's true score there.
 */
import { readFileSync } from "node:fs";
import type { Page } from "playwright";

import type { CheckoutDart } from "../../src/lib/duel/checkout";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { dartSpot } from "../../src/puzzles/checkout";
import { makeRng, type Skill, type Step } from "../puzzle-fairness/kit";
import { KITS } from "../puzzle-fairness/kits";
import { DRIVERS } from "../shots/drivers";
import { wordAnswer } from "../shots/word-answers";
import { asPhoneSends } from "../standard-lib";

const PERFECT: Skill = { level: "near", pace: 0.3, err: 0, reactionMs: 150, reactionSd: 1 };
const RUNS = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; answer: string; score: number }[] }).runs;

export interface Plan {
  /** Drafts on the way, then the answer. */
  steps: string[];
  answer: string;
  source: string;
}

/** `pick` varies which recorded run (or which kit seed) a player uses. */
export function planFor(puzzle: PuzzleData, pick: number): Plan {
  const type = puzzle.type as PuzzleType;
  const runs = RUNS.filter((r) => r.type === type);
  if (runs.length) {
    const run = runs[runs.length - 1 - (pick % Math.min(3, runs.length))]!;
    return { steps: [], answer: run.answer, source: "recorded run" };
  }
  const attempt = (source: string, make: () => Step[] | string | null | undefined): Plan | null => {
    try {
      const made = make();
      if (!made || made.length === 0) return null;
      if (typeof made === "string") return { steps: [], answer: made, source };
      return { steps: made.slice(0, -1).map((s) => s.answer), answer: made[made.length - 1]!.answer, source };
    } catch {
      return null;
    }
  };
  const tries: (Plan | null)[] = [
    attempt("word answers", () => wordAnswer(puzzle)),
    ...[1, 2, 3, 4].map((k) =>
      attempt("kit", () => {
        const kit = KITS[type];
        return kit ? asPhoneSends(puzzle, kit.play(puzzle, makeRng(k + pick), PERFECT, puzzleTimeLimitMs(puzzle)).steps) : null;
      }),
    ),
    attempt("driver answer", () => DRIVERS[type]?.answer?.(puzzle)),
  ];
  // The first that the grader calls a finish, else the best of them.
  let best: { plan: Plan; score: number } | null = null;
  for (const plan of tries) {
    if (!plan) continue;
    const g = gradeAnswer(puzzle, plan.answer, puzzleTimeLimitMs(puzzle) * 0.5) as { score: number; isCorrect: boolean };
    if (!best || g.score > best.score) best = { plan, score: g.score };
    if (g.isCorrect) break;
  }
  return best?.plan ?? { steps: [], answer: "", source: "none" };
}

/**
 * Checkout's darts, thrown on the real board. Its winning finish is drawn from the darts on the board, and every other way
 * to submit (the stage's own prop, as the other puzzles use) leaves the board empty, which no player can do.
 */
export async function throwDarts(page: Page, answer: string, gapMs: number): Promise<void> {
  for (const [n, dart] of answer.split(",").entries()) {
    const [wedge, ring] = dart.split(":").map(Number) as [number, number];
    const spot = dartSpot({ wedge, ring } as CheckoutDart, false, 1);
    const box = await page.locator("svg[data-checkout-tap]").first().boundingBox();
    if (!box) throw new Error(`no board for dart ${n + 1}`);
    await page.mouse.click(box.x + (spot.x / 200) * box.width, box.y + (spot.y / 200) * box.height);
    await page.waitForTimeout(Math.max(1600, gapMs));
  }
}
