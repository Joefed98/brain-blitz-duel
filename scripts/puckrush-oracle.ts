/**
 * Puck Rush's oracle (`rev` 1 or 2; docs/arcade-standard/puckrush.md): on any seed at any level, the deal's proved shots
 * (prDeal: each of the first `target` serves has a shot that scores; on puckRev 1 one that beats the keeper's read), each PR_ORACLE_WAIT (puckRev 2: PR2_ORACLE_WAIT) ticks after
 * its serve is ready, played through the server's own replay to 200.
 *
 *   bun scripts/puckrush-oracle.ts
 */
import {
  PR_CHECKPOINT_INTERVAL, PR_LEVEL_ORDER, prCheckpoint, prOracleEvents, puckRushGameFor, type PrLevel,
} from "../src/lib/arcade/puckrush";
import { encodePuckRushRun, replayPuckRushRun } from "../src/lib/duel/puckrush";

/** The oracle's run for a seed at a level: its encoded log and the server's replay of it. */
export function puckRushOracleRun(seed: number, level: PrLevel = "normal", rev = 1) {
  const game = puckRushGameFor(level, rev);
  const events = prOracleEvents(seed, level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % PR_CHECKPOINT_INTERVAL === 0) checkpoints.push(prCheckpoint(s));
  }
  const raw = encodePuckRushRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, events, result: replayPuckRushRun(seed, raw, rev, level === "normal" ? undefined : level) };
}

if (import.meta.main) {
  for (const level of PR_LEVEL_ORDER) {
    for (const seed of [1, 2, 3, 10000]) {
      const r = puckRushOracleRun(seed, level, 2).result;
      console.log(`${level} seed ${seed}: ${r.score} · ${r.goals}/${r.target} goals, ${r.beats} past the read, ${r.shots} shots, ${r.endedSeconds.toFixed(1)} s`);
    }
  }
}
