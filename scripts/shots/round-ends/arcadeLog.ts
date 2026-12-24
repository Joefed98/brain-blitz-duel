/**
 * Played runs for the 3D action games' recipes (bastion, orbit, vertigo, flip): a deal's own bot writes the input log, and
 * the page applies it tick by tick as a player's own (src/lib/arcade/auditInput.ts). Mid-play runs on a real deal of its
 * level, read off the page, for a set number of seconds; the ends are on the intro's fixed deal.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipe } from "./recipe";
import { stageDeal } from "./stageDeal";

export type Deal = { seed: number; level?: "easy" | "medium" | "hard" | "expert" };
type Log = readonly ArcadeInputEvent[];

/** The tool asks once a size, and a proof takes seconds. */
function once(play: (deal: Deal) => Log): (deal: Deal) => AuditInput {
  const kept = new Map<string, AuditInput>();
  return (deal) => {
    const key = `${deal.seed}/${deal.level ?? ""}`;
    if (!kept.has(key)) kept.set(key, { events: [...play(deal)] });
    return kept.get(key)!;
  };
}

/** An end on the intro's deal. */
export function endOf(play: (deal: Deal) => Log): Recipe {
  const log = once(play);
  return { audit: (puzzle: FullPuzzle) => log(puzzle as unknown as Deal) };
}

/** Mid-play on a real deal, `seconds` after the countdown's own three. */
export function midPlay(level: NonNullable<Recipe["level"]>, seconds: number, play: (deal: Deal) => Log): Recipe {
  const log = once(play);
  return {
    level,
    play: async ({ page, wait }: DriverCtx) => {
      const deal = await stageDeal<Deal>(page, "[data-arcade-play] canvas, [data-arcade-stage] canvas");
      await page.evaluate((input) => void ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = input), log(deal));
      // The tool waits 1.5 s more before it takes the picture.
      await wait((seconds + 3 - 1.5) * 1000);
    },
  };
}
