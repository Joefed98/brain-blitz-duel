/**
 * How each course game's state is read as a ghost, one export per game (courseGhosts.ts has the units and gathers them as
 * COURSE_GHOSTS): one export each, so a game's screen loads its own reading and no other game's sim (Dec 2026). The jump
 * size and channel are GHOST_RULES's, which need no sim.
 */
import { STORM_GHOST_OUT, stormIsOut, type StormState } from "@/lib/arcade/storm";
import { crossColumnCentreFp, crossGeomOf, crossLaneCentre, type CrossState } from "@/lib/arcade/cross";
import { flipRunnerPoint, type FlipState } from "@/lib/arcade/flip";
import { ORBIT_TOTAL } from "@/lib/arcade/orbit";
import { isMoonState, moonFullM, ninjaMetres, type NinjaState } from "@/lib/arcade/ricochetNinja";
import { SWING_FINISH_M, swingMetres, type SwingState } from "@/lib/arcade/swing";
import { isSwingRaceState, swingRaceShare } from "@/lib/arcade/swingRace";
import { grPermille, isGrState } from "@/lib/arcade/grapplerRace";

import type { GhostReading } from "./liveGhost";
import { PROGRESS_MAX } from "./packet";
import { CROSSING_STRIDE } from "./courseGhostStride";
import { type CourseGhost, GHOST_RULES } from "./ghostRules";

const FP = 256;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const per = (done: number, total: number) => Math.round(Math.min(1, Math.max(0, total > 0 ? done / total : 0)) * PROGRESS_MAX);

export const flip = {
  ...GHOST_RULES.flip,
  read: (raw) => {
    const s = raw as FlipState;
    if (!s || !num(s.x) || !num(s.warpY)) return null;
    const p = flipRunnerPoint(s);
    return { gx: s.x, gy: Math.round(p.y) };
  },
} satisfies CourseGhost;

export const swing = {
  ...GHOST_RULES.swing,
  read: (raw) => {
    const s = raw as SwingState;
    if (!s || !num(s.x) || !num(s.y)) return null;
    if (isGrState(raw)) return { gx: raw.x, gy: raw.y, pr: per(grPermille(raw), 1000) };
    const pr = isSwingRaceState(s) ? swingRaceShare(s, PROGRESS_MAX) : s.sections?.length ? per(s.sec ?? 0, s.sections.length) : per(swingMetres(s), SWING_FINISH_M);
    return { gx: s.x, gy: s.y, pr };
  },
} satisfies CourseGhost;

export const ricochet = {
  ...GHOST_RULES.ricochet,
  read: (raw) => {
    const s = raw as NinjaState;
    if (!s || !num(s.x) || !num(s.y) || !num(s.best) || !num(s.rev) || s.rev < 2) return null;
    return isMoonState(s) ? { gx: s.x, gy: s.y, pr: per(ninjaMetres(s), moonFullM(s as never)) } : { gx: s.x, gy: s.y };
  },
} satisfies CourseGhost;

export const orbit = {
  ...GHOST_RULES.orbit,
  read: (raw) => {
    const s = raw as { x?: unknown; y?: unknown; best?: unknown };
    if (!s || !num(s.x) || !num(s.y)) return null;
    return num(s.best) ? { gx: s.x, gy: s.y, pr: per(s.best, ORBIT_TOTAL) } : { gx: s.x, gy: s.y };
  },
} satisfies CourseGhost;

export const cross = {
  ...GHOST_RULES.cross,
  read: (raw) => {
    const s = raw as CrossState;
    // crossRev 18: each player picks their own order, so no ghost shows a route.
    if (s?.cargo) return null;
    if (!s || !num(s.col) || !num(s.lane) || !num(s.crossings)) return null;
    const cx = crossColumnCentreFp(s.col) / FP;
    const cy = crossLaneCentre(s.lane, crossGeomOf(s));
    return { gx: Math.round(cx) + s.crossings * CROSSING_STRIDE, gy: Math.round(cy) };
  },
} satisfies CourseGhost;

export const hover = {
  ...GHOST_RULES.hover,
  read: (raw) => {
    // hoverRev 17 keeps its place along the course in `x`; every older round in `distance`.
    const s = raw as { distance?: unknown; skim17?: unknown; x?: unknown; y?: unknown };
    const gx = s?.skim17 ? s.x : s?.distance;
    if (!s || !num(gx) || !num(s.y)) return null;
    return { gx, gy: s.y };
  },
} satisfies CourseGhost;

export const storm = {
  ...GHOST_RULES.storm,
  read: (raw) => {
    const s = raw as StormState;
    if (!s || !num(s.px) || !num(s.py) || !num(s.ended)) return null;
    // stormRev 3: out until the next storm; the others see it come back with its next place.
    return s.ended === 2 || stormIsOut(s) ? { gx: STORM_GHOST_OUT, gy: STORM_GHOST_OUT } : { gx: s.px, gy: s.py };
  },
} satisfies CourseGhost;

export const racing = {
  ...GHOST_RULES.racing,
  read: (raw) => {
    const s = raw as { s?: unknown; x?: unknown };
    if (!s || !num(s.s) || !num(s.x)) return null;
    return { gx: s.s, gy: s.x };
  },
} satisfies CourseGhost;
