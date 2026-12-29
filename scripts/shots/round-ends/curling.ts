/**
 * Curl Champ's round ends by real play: the dealt end's proved plan (scripts/fixtures/curling-witness-v8.json) as the input
 * log. The win throws it, its last stone a draw to the button; outdrawn sends the last three wide and heavy; the clock
 * loss leaves the last one unthrown. The mid-play pictures throw two from the keyboard and
 * wait at the aim.
 */
import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { CURLING_REV } from "../../../src/lib/arcade/curling";
import { curl7Play } from "../../sports-controls/curling";
import type { Plans } from "../../sports-gameplay-curling-plans";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

type Level = "easy" | "normal" | "hard" | "expert";
type Throw = readonly [bx: number, by: number, weight: number, turn: number, startX: number, strokes: number];

const plans = JSON.parse(readFileSync(new URL("../../fixtures/curling-witness-v8.json", import.meta.url), "utf8")) as Plans;

function throwsFor(puzzle: FullPuzzle): Throw[] {
  const p = puzzle as unknown as { seed: number; level?: Level };
  return (plans[p.level ?? "normal"][p.seed] ?? []).map(([bx, weight, turn]) => [bx, 0, weight, turn, 0, 0] as const);
}

/** The log of these throws, each aimed for `wait` ticks. */
function log(puzzle: FullPuzzle, throws: readonly Throw[], wait = 40): AuditInput {
  const p = puzzle as unknown as { seed: number; level?: Level };
  const events: ArcadeInputEvent[] = curl7Play(p.seed, p.level ?? "normal", throws, CURLING_REV, wait).events;
  return { events };
}

/** Stones thrown past the house's side and short of it: nothing of yours is left nearest the button. */
const WIDE: Throw[] = [
  [-150, 0, 330, 0, -60, 4],
  [150, 0, 322, 1, 60, 4],
  [-130, 60, 300, 0, -80, 4],
];

/** Two draws from the keys (the target moved, Enter at the house's own power), the red between them, then the next aim. */
async function opening({ page, wait }: DriverCtx): Promise<void> {
  for (const [key, n, turn] of [["ArrowLeft", 5, "i"], ["ArrowRight", 11, "o"]] as const) {
    await page.keyboard.press(turn);
    for (let i = 0; i < n; i++) await page.keyboard.press(`Shift+${key}`);
    await page.keyboard.press("Enter");
    await wait(13_000);
  }
  await wait(9000);
  await page.keyboard.press("Shift+ArrowLeft");
}

export default {
  easy: { level: "easy", play: opening },
  expert: { level: "expert", play: opening },
  win: { audit: (p) => log(p, throwsFor(p)) },
  "loss-clock": { audit: (p) => log(p, throwsFor(p).slice(0, 3)) },
  "loss-outdrawn": { audit: (p) => log(p, [...throwsFor(p).slice(0, 1), ...WIDE]) },
} satisfies Recipes;
