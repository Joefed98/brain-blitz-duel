/**
 * Vertigo's oracle (vertigoRev 1; docs/arcade-standard/vertigo.md): on any seed at any level, the deal's proved run
 * (vgDeal: the course is drawn again until this run reaches the gate with every gem, under the plain pace) played
 * through the server's own replay to 200.
 *
 *   bun scripts/vertigo-oracle.ts
 */
import { VG_CHECKPOINT_INTERVAL, VG_LEVEL_ORDER, vertigoGameFor, vgCheckpoint, vgOracleEvents, type VgLevel } from "../src/lib/arcade/vertigo";
import { encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";

/** The oracle's run for a seed at a level: its encoded log and the server's replay of it. */
export function vertigoOracleRun(seed: number, level: VgLevel = "normal") {
  const game = vertigoGameFor(level);
  const events = vgOracleEvents(seed, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % VG_CHECKPOINT_INTERVAL === 0) checkpoints.push(vgCheckpoint(s));
  }
  const raw = encodeVertigoRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, events, result: replayVertigoRun(seed, raw, 1, level === "normal" ? undefined : level) };
}

if (import.meta.main) {
  for (const level of VG_LEVEL_ORDER) {
    for (const seed of [1, 2, 3, 10000]) {
      const r = vertigoOracleRun(seed, level).result;
      console.log(`${level} seed ${seed}: ${r.score} · ${r.gems}/${r.gemsTotal} gems, ${r.coursePct} % of the course, ${r.hops} hops, ${r.boosts} boosts, ${(r.state.endTick / 60).toFixed(1)} s`);
    }
  }
}
