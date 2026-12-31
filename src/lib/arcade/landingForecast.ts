/** Read-only approach forecast. Only aircraft already in view have a course to compare.
 * Sharing a point in space is fine. Reaching it on the same tick is the danger. */
import {
  landingFlightPath, LL_CLOSE_TICKS, LL_FP, LL_RUN_TICKS, LL_TOUCH, LL_WARN,
  type LandingPlane, type LandingState,
} from "./landing";

export interface LandingConflict {
  kind: "touch" | "close";
  tick: number;
  a: number;
  b: number;
  /** The two places on the routes, in world px. */
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

const LOOK_AHEAD = 8 * 60;
const CONTACT = (LL_TOUCH * LL_FP) ** 2;
const WARNING = (LL_WARN * LL_FP) ** 2;

/** Show the first predicted contact, or the first chargeable close call if no contact is due.
 * While considering a route, prioritise its conflicts within each severity. */
export function landingConflict(s: LandingState, preview: LandingPlane | null): LandingConflict | null {
  if (s.planes.length < 2 || s.armed === undefined) return null;
  const span = Math.min(LOOK_AHEAD, LL_RUN_TICKS - s.tick);
  const planes = s.planes.map((p) => ({
    id: p.id,
    path: landingFlightPath(s, preview?.id === p.id ? preview : p, span).path,
  }));
  let best: LandingConflict | null = null;
  let priority = Infinity;
  for (let i = 0; i < planes.length; i++) {
    const a = planes[i]!;
    for (let j = i + 1; j < planes.length; j++) {
      const b = planes[j]!;
      const active = s.warns.find((w) => w.a === a.id && w.b === b.id);
      let consecutive = active ? s.tick - active.since + 1 : 0;
      const route = !preview || a.id === preview.id || b.id === preview.id;
      const n = Math.min(a.path.length, b.path.length);
      for (let k = 0; k < n; k += 2) {
        const ax = a.path[k]!;
        const ay = a.path[k + 1]!;
        const bx = b.path[k]!;
        const by = b.path[k + 1]!;
        const d = (ax - bx) ** 2 + (ay - by) ** 2;
        consecutive = d < WARNING ? consecutive + 1 : 0;
        const touch = d < CONTACT;
        if (!touch && consecutive !== LL_CLOSE_TICKS + 1) continue;
        const dt = k / 2 + 1;
        const rank = dt + (route ? 0 : LOOK_AHEAD) + (touch ? 0 : 2 * LOOK_AHEAD);
        if (rank < priority) {
          priority = rank;
          best = { kind: touch ? "touch" : "close", tick: s.tick + dt, a: a.id, b: b.id, ax: ax / LL_FP, ay: ay / LL_FP, bx: bx / LL_FP, by: by / LL_FP };
        }
        if (touch) break;
      }
    }
  }
  return best;
}
