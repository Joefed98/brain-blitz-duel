/**
 * Builds Rainbow Bridge's inkRev 22 deal: 120 seeds a level, each proved to score exactly 200 through the server replay by
 * ink-pluck-oracle.ts at a person's pace, with every drop's answer as written (feel-deal-lib.ts).
 *
 * A seed is left out too where a drop meant for the pluck has a cheap way round (ink-pluck-cheap.ts).
 *
 *   bun scripts/ink-pluck-deal.ts        # write the files (four processes)
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { INK_CHECKPOINT_INTERVAL, INK_REV_PLUCK, inkBridgeGameFor, inkCheckpoint, type InkCheckpoint } from "../src/lib/arcade/inkBridge";
import { inkPluckCourse } from "../src/lib/arcade/inkPluckDeal";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import type { Level } from "../src/lib/levels/levels";
import { buildFeelDeal } from "./feel-deal-lib";
import { cheapestRound } from "./ink-pluck-cheap";
import { solveInkPluck } from "./ink-pluck-oracle";

/** The least ink a way round may take, as a share of the target, and the lines tried on each drop to find one. */
export const INK_PLUCK_LEAST = 1.1;
export const INK_PLUCK_TRIES = 700;
export const INK_PLUCK_WITNESS = "scripts/fixtures/ink-pluck-deal-witness.json.gz";

/** A log as the phone sends it, with its checkpoints, replayed by the server. */
export function inkPluckThroughServer(seed: number, level: Level, log: readonly ArcadeInputEvent[]) {
  const g = inkBridgeGameFor(INK_REV_PLUCK, level);
  const at = new Map(log.map((e) => [e.t, e]));
  const checkpoints: InkCheckpoint[] = [];
  let s = g.init(seed);
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % INK_CHECKPOINT_INTERVAL === 0 || g.isOver(s)) checkpoints.push(inkCheckpoint(s));
  }
  const raw = encodeInkBridgeRun({ seed, claimedScore: g.score(s), events: [...log], endTick: s.tick, checkpoints });
  return { raw, claimed: g.score(s), state: s, result: replayInkBridgeRun(seed, raw, INK_REV_PLUCK, level) };
}

if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "Rainbow Bridge", constant: "INK_PLUCK_DEAL", fn: "inkPluckDealSeed", stamp: "inkRev 22", salt: 0x1b22, out: "src/lib/duel/inkPluckDeal.server.ts", witness: INK_PLUCK_WITNESS, prover: "scripts/ink-pluck-oracle.ts", made: "1 Jan 2027", check: "ink-pluck-check",
    prove: (seed, level) => {
      // Every drop after the first wants the pluck: no firm line rolls in for near its target, and no one bridge does the work of two.
      const round = inkPluckCourse(seed, level).slice(1).map((d) => cheapestRound(d, INK_PLUCK_TRIES));
      if (round.some((c) => c.roll < INK_PLUCK_LEAST || c.one < Infinity)) return null;
      const p = solveInkPluck(seed, level);
      if (p.score !== 200) return null;
      const r = inkPluckThroughServer(seed, level, p.log).result;
      return r.score === 200 && !r.flagged ? p.log : null;
    },
  });
}
