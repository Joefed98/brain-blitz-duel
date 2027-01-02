/**
 * Circuit Duel's run trace for the reveal's picture (round 2, Dec 2026; docs/arcade-standard/circuit.md "The reveal"):
 * the stored run replayed tick by tick through the real sim (replayCircuitRun's observer), noting every tile the pulse
 * ran through (fresh or a loop over used wire, in overdrive or not), every source it was released from and every
 * burn-out with its cell and cause. Display only: the stored score is the server's; nothing here grades.
 */
import type { Level } from "@/lib/levels/levels";
import { CIRCUIT_REV, CIRCUIT_REV_SPLIT, CT_COLS, ctIndex, isC3, type CtState } from "@/lib/arcade/circuit";
import { replayCircuitRun, type CircuitResult } from "./circuit";

/** One tile the pulse ran through: its cell, the sides it came in and left by, and how it counted. */
export interface CtTraceStep {
  x: number;
  y: number;
  from: number;
  to: number;
  fresh: boolean;
  od: boolean;
  tick: number;
}

export interface CtTraceBurn {
  x: number;
  y: number;
  cause: number;
  tick: number;
  /** Off the board: the side the pulse left by (0 otherwise). */
  side: number;
}

export interface CtTraceSource {
  x: number;
  y: number;
  side: number;
}

export interface CircuitTrace {
  steps: CtTraceStep[];
  burns: CtTraceBurn[];
  sources: CtTraceSource[];
  result: CircuitResult;
  /** The final state (the board the picture is drawn on). */
  state: CtState;
  /** circuitRev 3: the loop that counted most, the wire it closed on and what it held (null: none closed). */
  best: { worth: number; wire: { x: number; y: number; from: number; to: number }[]; inside: number[]; golds: number[] } | null;
}

/** The stored run's trace (the real sim, tick by tick). */
export function circuitTraceOf(seed: number, raw: string, level?: Level | null, rev: number = CIRCUIT_REV): CircuitTrace {
  if (rev >= CIRCUIT_REV_SPLIT) return splitTraceOf(seed, raw, level, rev);
  const steps: CtTraceStep[] = [];
  const burns: CtTraceBurn[] = [];
  const sources: CtTraceSource[] = [];
  let prev: CtState | null = null;
  const result = replayCircuitRun(seed, raw, level, (s) => {
    const p = prev;
    prev = s;
    if (!p) {
      if (s.pulse) sources.push({ x: s.src.x, y: s.src.y, side: s.src.side });
      return;
    }
    // A tile finished: the pulse that was in it before this tick, counted fresh or as a loop.
    if (p.pulse && (s.fresh > p.fresh || s.loops > p.loops)) {
      const fresh = s.fresh > p.fresh;
      steps.push({ x: p.pulse.x, y: p.pulse.y, from: p.pulse.from, to: p.pulse.to, fresh, od: fresh ? s.odFresh > p.odFresh : p.od === 1, tick: s.tick });
    }
    if (s.burns > p.burns) burns.push({ x: s.burnX, y: s.burnY, cause: s.burnCause, tick: s.tick, side: p.pulse ? p.pulse.to : 0 });
    // A source released its pulse this tick.
    if (!p.pulse && s.pulse) sources.push({ x: p.src.x, y: p.src.y, side: p.src.side });
  }, rev);
  return { steps, burns, sources, result, state: result.state, best: null };
}

/** circuitRev 3's: read from the sim's own record of what happened on each tick (`events`, circuit3.ts). */
function splitTraceOf(seed: number, raw: string, level: Level | null | undefined, rev: number): CircuitTrace {
  const steps: CtTraceStep[] = [];
  const burns: CtTraceBurn[] = [];
  const sources: CtTraceSource[] = [];
  let best: CircuitTrace["best"] = null;
  let prev: CtState | null = null;
  const result = replayCircuitRun(seed, raw, level, (s) => {
    const p = prev;
    prev = s;
    if (!isC3(s)) return;
    for (const e of s.events) {
      if (e.t !== s.tick) continue;
      const at = { x: e.i % CT_COLS, y: Math.floor(e.i / CT_COLS) };
      if (e.kind === "tile") steps.push({ ...at, from: e.from, to: e.to, fresh: e.worth > 0, od: e.od, tick: s.tick });
      else if (e.kind === "burn") burns.push({ ...at, cause: e.cause, side: e.side, tick: s.tick });
      // A pulse that waited on the board after a loop has no source.
      else if (e.kind === "go" && p && isC3(p) && !p.launch) sources.push({ x: p.src.x, y: p.src.y, side: p.src.side });
      else if (e.kind === "loop" && p && isC3(p) && e.worth > (best?.worth ?? 0))
        best = { worth: e.worth, wire: [...p.trail, ...p.twinTrail].filter((q) => e.ring.includes(ctIndex(q.x, q.y))), inside: e.inside, golds: e.golds };
    }
  }, rev);
  return { steps, burns, sources, result, state: result.state, best };
}
