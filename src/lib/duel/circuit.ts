/**
 * Circuit Duel round plumbing (circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md), the first half: written,
 * unregistered. The phone sends its input log; the server replays it on the STORED seed (a seed from the level's proved
 * deal, circuitDeal.server.ts) and keeps its own score (makeArcadeRun). The puzzle data's interface lives here until the
 * second half adds it to types.ts' PuzzleData union; `circuitDealOf` reads a stored puzzle without that union.
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import {
  CIRCUIT_REV, CT_CHECKPOINT_INTERVAL, CT_CHECKPOINT_KEYS, CT_RUN_TICKS, circuitGameFor, circuitStdParts, ctCheckpoint, type CtCheckpoint, type CtState,
} from "@/lib/arcade/circuit";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { TICK_MS } from "@/lib/arcade/engine";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export interface CircuitPuzzleData {
  type: "circuit";
  seed: number;
  circuitRev: 1;
  /** Absent: Normal. */
  level?: Level;
}

/** The round's clock: the 75 s run and 3 s more, as other arcade games give. */
export const CIRCUIT_TIME_MS = Math.round(CT_RUN_TICKS * TICK_MS) + 3_000;

/** A stored puzzle read as Circuit Duel's (null when it isn't one): the stage and reveal read it without the PuzzleData union. */
export function circuitDealOf(puzzle: unknown): CircuitPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "circuit" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || p["circuitRev"] !== CIRCUIT_REV) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  return { type: "circuit", seed: p["seed"] as number, circuitRev: 1, ...(level ? { level: level as Level } : {}) };
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<CtState, CtCheckpoint>>>();
function runFor(level?: Level | null) {
  const key: Level = level ?? "normal";
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<CtState, CtCheckpoint>({ tag: "circuit", game: circuitGameFor(key), checkpoint: ctCheckpoint, keys: CT_CHECKPOINT_KEYS, interval: CT_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

/** The wire format is the same at every level. */
export const encodeCircuitRun = runFor("normal").encode;
export const decodeCircuitRun = runFor("normal").decode;

export interface CircuitResult extends FlatReplay<CtState, CtCheckpoint> {
  fresh: number;
  odFresh: number;
  loops: number;
  best: number;
  burns: number;
  /** True when the last spark burnt out before the buzzer. */
  dead: boolean;
  parts: StdPart[];
}

/** The single place a Circuit Duel score is worked out. */
export function replayCircuitRun(seed: number, raw: string, level?: Level | null, observe?: (state: CtState) => void): CircuitResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, fresh: s.fresh, odFresh: s.odFresh, loops: s.loops, best: s.best, burns: s.burns, dead: s.ended === 2, parts: circuitStdParts(s) ?? [] };
}
