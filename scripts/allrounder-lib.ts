/**
 * All-Rounder's prover (docs/arcade-standard/allrounder.md): a run from scripts/allrounder-players.ts sent the way a phone sends it
 * (every input recorded on its tick, the checkpoints, the encoded log) and scored by the server replay.
 */
import { AR_CHECKPOINT_INTERVAL, rounderCheckpoint, rounderGameFor } from "../src/lib/arcade/allrounder";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeRounderRun, replayRounderRun, type RounderResult } from "../src/lib/duel/allrounder";
import type { Level } from "../src/lib/levels/levels";
import { meet, player, type Player } from "./allrounder-players";

export interface RounderRun {
  events: ArcadeInputEvent[];
  raw: string;
  result: RounderResult;
}

/** The log stepped through the game as the stage steps it, encoded and replayed. */
export function throughServer(seed: number, level: Level, events: ArcadeInputEvent[]): RounderRun {
  const game = rounderGameFor(level);
  const checkpoints: ReturnType<typeof rounderCheckpoint>[] = [];
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % AR_CHECKPOINT_INTERVAL === 0) checkpoints.push(rounderCheckpoint(s));
  }
  const raw = encodeRounderRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { events, raw, result: replayRounderRun(seed, raw, level) };
}

/** One of the computer players' rounds, through the server. */
export function playedRun(seed: number, level: Level, who: Player): RounderRun {
  return throughServer(seed, level, meet(seed, level, who).log.map((e) => ({ t: e.t, k: e.k, a: e.a, b: e.b, c: 0, d: 0 })));
}

/** The seed taken to 200 by a hand with no error, or null. */
export function proveRun(seed: number, level: Level): RounderRun | null {
  for (let n = 1; n <= 3; n++) {
    const run = playedRun(seed, level, player("perfect", n));
    if (!run.result.flagged && run.result.score === 200) return run;
  }
  return null;
}
