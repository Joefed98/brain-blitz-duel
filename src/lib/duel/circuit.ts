/**
 * Circuit Duel round plumbing (circuitRev 1, Dec 2026, circuitRev 2, 22 Dec 2026, and circuitRev 3, 1 Jan 2027; docs/arcade-standard/circuit.md).
 * The phone sends its input log; the server replays it on the STORED seed (a seed from the level's proved
 * deal, circuitDeal.server.ts, circuit3Deal.server.ts) and keeps its own score (makeArcadeRun). Registered in the second half (18 Dec 2026): the
 * puzzle data is in types.ts' PuzzleData union; `circuitDealOf` still reads a stored puzzle defensively.
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import {
  CIRCUIT_REV, CIRCUIT_REV_SPLIT, CIRCUIT_REV_WIRE, CT_CHECKPOINT_INTERVAL, CT_CHECKPOINT_KEYS, CT_RUN_TICKS, circuitGameFor, circuitStdParts, ctCheckpoint, isC3, type CtCheckpoint, type CtState,
} from "@/lib/arcade/circuit";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { CircuitPuzzleData } from "./types";
import type { CircuitPuzzleData } from "./types";

/** The round's clock: the 75 s run and 3 s more, as other arcade games give (kept in types.ts with the other clocks). */
export { CIRCUIT_TIME_MS } from "./types";

/** A stored puzzle read as Circuit Duel's (null when it isn't one): the stage and reveal read it without the PuzzleData union. */
export function circuitDealOf(puzzle: unknown): CircuitPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "circuit" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["circuitRev"] !== CIRCUIT_REV && p["circuitRev"] !== CIRCUIT_REV_WIRE && p["circuitRev"] !== CIRCUIT_REV_SPLIT)) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  return { type: "circuit", seed: p["seed"] as number, circuitRev: p["circuitRev"], ...(level ? { level: level as Level } : {}) };
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<CtState, CtCheckpoint>>>();
function runFor(level?: Level | null, rev: number = CIRCUIT_REV) {
  const key = `${level ?? "normal"}/${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<CtState, CtCheckpoint>({ tag: "circuit", game: circuitGameFor(level, rev), checkpoint: ctCheckpoint, keys: CT_CHECKPOINT_KEYS, interval: CT_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

/** The wire format is the same at every level and stamp. */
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
  /** circuitRev 3 only: what Fresh wire counts, the gold terminals (those inside a loop twice), the loops' tiles, the best loop's and the splits made. */
  split?: { charge: number; golds: number; loopTiles: number; bestLoop: number; splits: number };
}

/** The single place a Circuit Duel score is worked out (circuitRev 1 when no stamp is passed). */
export function replayCircuitRun(seed: number, raw: string, level?: Level | null, observe?: (state: CtState) => void, rev: number = CIRCUIT_REV): CircuitResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, fresh: s.fresh, odFresh: s.odFresh, loops: s.loops, best: s.best, burns: s.burns, dead: s.ended === 2, parts: circuitStdParts(s) ?? [], ...(isC3(s) ? { split: { charge: s.charge, golds: s.golds, loopTiles: s.loopTiles, bestLoop: s.bestLoop, splits: s.splits } } : {}) };
}
