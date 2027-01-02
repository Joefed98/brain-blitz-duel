/**
 * Circuit Duel's script helpers for circuitRev 3 (1 Jan 2027; docs/arcade-standard/circuit.md): a log played and replayed
 * on that stamp, and the stored run that proves each dealt board at 200 (scripts/fixtures/circuit3-deal-witness.json.gz,
 * written beside the deal by scripts/circuit3-deal.ts).
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CIRCUIT_REV_SPLIT, CT_CHECKPOINT_INTERVAL, circuitGameFor, ctCheckpoint } from "../src/lib/arcade/circuit";
import type { C3State } from "../src/lib/arcade/circuit3";
import { encodeCircuitRun, replayCircuitRun, type CircuitResult } from "../src/lib/duel/circuit";
import type { Level } from "../src/lib/levels/levels";
import { C3_WITNESS } from "./circuit3-deal";
import { readFeelWitness, unpackEvents, type Witness } from "./feel-deal-lib";

export interface CircuitRun3 {
  raw: string;
  live: C3State;
  liveScore: number;
  result: CircuitResult;
}

/** Plays a log on circuitRev 3 as the phone does, encodes it and replays it on the server path. */
export function circuitRun3(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): CircuitRun3 {
  const game = circuitGameFor(level, CIRCUIT_REV_SPLIT);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % CT_CHECKPOINT_INTERVAL === 0) checkpoints.push(ctCheckpoint(s));
  }
  const raw = encodeCircuitRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, live: s as C3State, liveScore: game.score(s), result: replayCircuitRun(seed, raw, level, undefined, CIRCUIT_REV_SPLIT) };
}

let all: Record<Level, Witness[]> | null = null;
export const circuit3Witnesses = (level: Level): readonly Witness[] => (all ??= readFeelWitness(C3_WITNESS))[level];

/** The stored 200 run on a dealt seed. */
export function provedEvents3(seed: number, level: Level = "normal"): ArcadeInputEvent[] {
  const w = circuit3Witnesses(level).find((x) => x.seed === seed);
  if (!w) throw new Error(`circuit3: seed ${seed} is not dealt at ${level}`);
  return unpackEvents(w.log);
}
export const provedRun3 = (seed: number, level: Level = "normal") => circuitRun3(seed, provedEvents3(seed, level), level);
