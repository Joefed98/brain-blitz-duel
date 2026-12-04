/**
 * Orbit's slips, as the player sees them (stage 12 N2, 3 Dec 2026; display only, every revision, no stamp). The sim decides
 * every slip exactly as before; this only observes it (from the art game's step, which sees the state before, the input
 * and the state after) so the screen can say what happened:
 *  - a lost flight (orbitRev 17: nothing on the course can catch the flight any more): "OUT OF REACH", and the rocket
 *    drifts on along its flight and fades for ORBIT_LOST_DRIFT_TICKS (half a second) after the sim has moved it back;
 *  - a tap at a figure-eight's crossing (innerLobe, which has always been a crash): "AT THE CROSSING", and the crossing
 *    is drawn faintly on every figure-eight path (orbitCrossingSegments);
 *  - an empty tank: "OUT OF FUEL" (as before); anything else (a belt, a rock, a moon): "CRASHED".
 * Nothing here writes to a state; the memory is keyed by the run's planet list and the slip's tick.
 */
import type { ArcadeInputEvent } from "./engine";
import { innerLobe, ORBIT_EIGHT, ORBIT_INPUT_TAP, pathOffset, type Planet } from "./orbit";
import type { OrbitRev3State } from "./orbitRev3";

const FP = 256;
/** How long a lost flight's rocket drifts on and fades, ticks (500 ms). */
export const ORBIT_LOST_DRIFT_TICKS = 30;

export type OrbitSlipCause = "lost" | "dry" | "crossing" | "crash";
/** The hold's word for each slip. */
export const ORBIT_SLIP_LABELS: Readonly<Record<OrbitSlipCause, string>> = {
  lost: "OUT OF REACH",
  dry: "OUT OF FUEL",
  crossing: "AT THE CROSSING",
  crash: "CRASHED",
};

type SlipState = Pick<OrbitRev3State, "tick" | "planets" | "cur" | "angle" | "flying" | "hold" | "warp" | "x" | "y" | "vx" | "vy" | "respawnTick" | "ended" | "dry" | "lostTick">;
interface Slip {
  cause: OrbitSlipCause;
  /** Where the flight was when it slipped, and its velocity (1/256 px, a tick). */
  x: number;
  y: number;
  vx: number;
  vy: number;
}
let memory = new WeakMap<readonly Planet[], Map<number, Slip>>();

/** Forget every observed slip (checks and screenshot tools start clean). */
export function orbitSlipsReset(): void {
  memory = new WeakMap();
}

/** Did `next` slip on its own tick (a respawn, or the run ending as a slip)? */
function slippedAt(prev: SlipState, next: SlipState): boolean {
  if (next.tick === prev.tick) return false;
  return (next.respawnTick === next.tick && prev.respawnTick !== next.tick) || (next.ended === 2 && prev.ended !== 2);
}

/** The cause of the slip `prev` → `next` under `input`, from the sim's own rules and markers. */
export function orbitSlipCauseOf(prev: SlipState, input: ArcadeInputEvent | null, next: SlipState): OrbitSlipCause | null {
  if (!slippedAt(prev, next)) return null;
  if (next.dry === next.tick) return "dry";
  if (next.lostTick === next.tick) return "lost";
  const here = prev.planets[prev.cur];
  if (here && prev.flying === 0 && !((prev.hold ?? 0) > 0) && !((prev.warp ?? 0) > 0) && input?.k === ORBIT_INPUT_TAP && innerLobe(here, prev.angle)) return "crossing";
  return "crash";
}

/** The art game's step calls this with every tick's before, input and after (display only). */
export function orbitSlipObserve(prev: SlipState, input: ArcadeInputEvent | null, next: SlipState): void {
  const cause = orbitSlipCauseOf(prev, input, next);
  if (!cause) return;
  let runs = memory.get(next.planets);
  if (!runs) memory.set(next.planets, (runs = new Map()));
  runs.set(next.tick, { cause, x: prev.x + prev.vx, y: prev.y + prev.vy, vx: prev.vx, vy: prev.vy });
}

/** The cause of the slip shown at `respawnTick` (the markers the sim keeps first, then what the step saw). */
export function orbitSlipCause(state: SlipState): OrbitSlipCause {
  const at = state.respawnTick;
  if (state.dry === at) return "dry";
  if (state.lostTick === at) return "lost";
  return memory.get(state.planets)?.get(at)?.cause ?? "crash";
}

/** The hold's word for the slip at `state.respawnTick`. */
export function orbitSlipLabel(state: SlipState): string {
  return ORBIT_SLIP_LABELS[orbitSlipCause(state)];
}

/**
 * The lost flight's rocket for this frame, world px: drifting on along its flight (still under reduced motion) and fading
 * out over ORBIT_LOST_DRIFT_TICKS; null outside that time or when the step was not seen.
 */
export function orbitLostDrift(state: SlipState, still: boolean): { x: number; y: number; angle: number; alpha: number } | null {
  const at = state.lostTick;
  if (at === undefined || at < 0) return null;
  const age = state.tick - at;
  if (age < 0 || age >= ORBIT_LOST_DRIFT_TICKS) return null;
  const slip = memory.get(state.planets)?.get(at);
  if (!slip || slip.cause !== "lost") return null;
  const move = still ? 0 : age;
  return {
    x: (slip.x + slip.vx * move) / FP,
    y: (slip.y + slip.vy * move) / FP,
    angle: Math.atan2(slip.vy, slip.vx),
    alpha: 1 - age / ORBIT_LOST_DRIFT_TICKS,
  };
}

/**
 * A figure-eight's crossing: the parts of its path where a release crashes (innerLobe), as polylines of offsets from the
 * planet's centre, px. Empty for every other orbit.
 */
export function orbitCrossingSegments(p: Planet, samples = 256): { u: number; v: number }[][] {
  if (p.kind !== ORBIT_EIGHT) return [];
  const step = Math.trunc(65536 / samples);
  const inside = (phase: number) => innerLobe(p, phase & 65535);
  // Start the walk outside the crossing, so no segment wraps across phase 0.
  let start = 0;
  while (start < 65536 && inside(start)) start += step;
  const out: { u: number; v: number }[][] = [];
  let cur: { u: number; v: number }[] | null = null;
  for (let k = 0; k <= samples; k++) {
    const phase = (start + k * step) & 65535;
    if (inside(phase)) {
      const o = pathOffset(p, phase);
      (cur ??= []).push({ u: o.u / FP, v: o.v / FP });
    } else if (cur) {
      out.push(cur);
      cur = null;
    }
  }
  if (cur) out.push(cur);
  return out;
}
