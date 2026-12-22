/**
 * Outpost's oracle (outpostRev 1; docs/arcade-standard/outpost.md): on any seed at any level, the deal's proved run
 * (opDeal: the waves are drawn again until one of the oracle's build plans holds every wave with all four hearts, every
 * wave from the second called early) played through the server's own replay to 200.
 *
 *   bun scripts/outpost-oracle.ts
 */
import { OP_CHECKPOINT_INTERVAL, OP_LEVELS, opCheckpoint, opDeal, opOracleEvents, outpostGameFor, type OpLevel } from "../src/lib/arcade/outpost";
import { encodeOutpostRun, replayOutpostRun } from "../src/lib/duel/outpost";

/** The oracle's run for a seed at a level: its encoded log and the server's replay of it. */
export function outpostOracleRun(seed: number, level: OpLevel = "normal") {
  const game = outpostGameFor(level);
  const events = [...opOracleEvents(seed, level)];
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % OP_CHECKPOINT_INTERVAL === 0) checkpoints.push(opCheckpoint(s));
  }
  const raw = encodeOutpostRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, events, result: replayOutpostRun(seed, raw, 1, level === "normal" ? undefined : level) };
}

if (import.meta.main) {
  for (const level of OP_LEVELS) {
    for (const seed of [1, 2, 3, 10000]) {
      const r = outpostOracleRun(seed, level).result;
      const d = opDeal(seed, level);
      console.log(`${level} seed ${seed}: ${r.score} · ${r.held}/${r.waves} waves, ${r.hearts} hearts, ${r.earlyHeld} early, ${r.specials} specials, paths ${d.paths.join(" ") || "none"} (${d.plan}, draw ${d.draws}), ${(r.state.endTick / 60).toFixed(1)} s`);
    }
  }
}
