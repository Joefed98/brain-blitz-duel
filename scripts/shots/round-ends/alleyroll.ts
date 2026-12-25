/**
 * Ringer's round ends by real play: the proved rolls (ringer3-oracle) at the moments the lane is free. The win rolls them
 * all; last ball turns the balls after the fourth to soft, straight ones that fall short; the clock loss stops after five. Mid-play
 * swipes two balls and catches the second on the lane.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { AR_WAIT } from "../../../src/lib/arcade/alleyroll";
import { ar3LevelOf, arInitV3, stepV3 } from "../../../src/lib/arcade/ringer3";
import { ringer3OracleEvents } from "../../ringer3-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";
import { at, stroke } from "./sportsA";

function log(puzzle: FullPuzzle, change: (i: number, e: ArcadeInputEvent) => ArcadeInputEvent | null): AuditInput {
  const p = puzzle as unknown as { seed: number; level?: string; alleyRollRev: number };
  const level = ar3LevelOf(p.level);
  const rolls = ringer3OracleEvents(p.seed, level, p.alleyRollRev) ?? [];
  const events: ArcadeInputEvent[] = [];
  let s = arInitV3(p.seed, level, p.alleyRollRev);
  let next = 0;
  while (!s.ended) {
    let e: ArcadeInputEvent | null = null;
    if (next < rolls.length && s.phase === AR_WAIT && rolls[next]!.t <= s.tick + 1) {
      const roll = change(next, rolls[next]!);
      next++;
      if (roll) events.push((e = { ...roll, t: s.tick + 1 }));
    }
    s = stepV3(s, e);
  }
  return { events };
}

async function rolling({ page, wait }: DriverCtx): Promise<void> {
  const swipe = async (x: number) => stroke(page, await at(page, 0.5, 0.86), await at(page, x, 0.62), 190, true);
  await swipe(0.5);
  await wait(4200);
  await swipe(0.52);
}

export default {
  easy: { level: "easy", play: rolling },
  expert: { level: "expert", play: rolling },
  win: { audit: (p) => log(p, (_, e) => e) },
  "loss-clock": { audit: (p) => log(p, (i, e) => (i < 5 ? e : null)) },
  "loss-last-ball": { audit: (p) => log(p, (i, e) => (i > 3 ? { ...e, a: 60, b: 0, c: Math.round(e.c * 0.8) } : e)) },
} satisfies Recipes;
