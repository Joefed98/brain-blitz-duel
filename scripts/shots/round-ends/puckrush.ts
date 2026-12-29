/**
 * Puck Rush's round ends by real play: the deal's proved stick (prOracleEvents). The win reaches the goals the level asks
 * for; save turns every strike from some serve on until the keeper has them and the clock runs out; the clock loss lets go of the
 * stick after three goals, before anything is saved. "conceded" is the live match's picture: nothing can be scored against
 * you here, so it has no recipe and the tool asks for it.
 */
import { prLevelOf, prOracleEvents, prStep, puckRushGameFor, type PrState } from "../../../src/lib/arcade/puckrush";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { puckrushSetback } from "../../../src/lib/roundEnd/setbacks";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";
import { at, stroke } from "./sportsA";

function run(puzzle: FullPuzzle, change: (e: ArcadeInputEvent, s: PrState) => ArcadeInputEvent | null): { events: ArcadeInputEvent[]; end: PrState } {
  const p = puzzle as unknown as { seed: number; level?: string; puckRev: number };
  const level = prLevelOf(p.level);
  const proved = new Map(prOracleEvents(p.seed, level, p.puckRev).map((e) => [e.t, e]));
  const events: ArcadeInputEvent[] = [];
  let s = puckRushGameFor(level, p.puckRev).init(p.seed);
  while (!s.ended) {
    const e = proved.get(s.tick + 1);
    const mine = e ? change(e, s) : null;
    if (mine) events.push(mine);
    s = prStep(s, mine);
  }
  return { events, end: s };
}

/** The strikes from serve `from` on, turned by `d` of the table's half width. */
function saved(puzzle: FullPuzzle): AuditInput {
  for (let from = 6; from >= 2; from--)
    for (const d of [0.3, 0.2, 0.12, 0.05, -0.05, -0.12, -0.25, -0.35]) {
      const r = run(puzzle, (e, s) => (s.serve >= from ? { ...e, a: Math.round(e.a + d * 16384) } : e));
      if (r.end.ended === 2 && puckrushSetback(r.end) === "save") return { events: r.events };
    }
  throw new Error("no saved shot on this deal");
}

/** A thumb brings the stick up at the puck, twice. */
async function strikes({ page, wait }: DriverCtx): Promise<void> {
  for (const x of [0.5, 0.44]) {
    await stroke(page, await at(page, x, 0.93), await at(page, x, 0.72), 130, true);
    await wait(900);
  }
}

export default {
  easy: { level: "easy", play: strikes },
  expert: { level: "expert", play: strikes },
  win: { audit: (p) => ({ events: run(p, (e) => e).events }) },
  "loss-clock": { audit: (p) => ({ events: run(p, (e, s) => (s.goals < 3 ? e : null)).events }) },
  "loss-save": { audit: saved },
} satisfies Recipes;
