/**
 * Swish's round ends by real play: the dealt route's own flicks (sports-controls/swish-routes), called and thrown. The win
 * sinks them; rim sends every throw from the fifth on past the bin; the clock loss stops after six. Mid-play calls an object
 * by its number key after one throw.
 */
import { sw12OracleEvents } from "../../sports-controls/swish-routes";
import { swLevelOf } from "../../../src/lib/arcade/swish10";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

function log(puzzle: FullPuzzle, throws: number, wideFrom = 99): AuditInput {
  const p = puzzle as unknown as { seed: number; level?: string; swCalls: number[] };
  const events = sw12OracleEvents(p.seed, swLevelOf(p.level), p.swCalls).slice(0, throws);
  return { events: events.map((e, i) => (i >= wideFrom ? { ...e, a: e.a + (i % 2 ? -2600 : 2600) } : e)) };
}

async function called({ page, wait }: DriverCtx): Promise<void> {
  await page.keyboard.press("Space");
  await wait(4200);
  await page.keyboard.press("1");
}

export default {
  easy: { level: "easy", play: called },
  expert: { level: "expert", play: called },
  win: { audit: (p) => log(p, 10) },
  "loss-clock": { audit: (p) => log(p, 6) },
  "loss-rim": { audit: (p) => log(p, 10, 4) },
} satisfies Recipes;
