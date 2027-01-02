/**
 * All-Rounder's effects spec (rounderRev 1): only the shared miss effect, on a try that comes to nothing (a foul, a bar knocked off, the net,
 * a false start). Every other effect is the meeting's own (allrounder.renderer.ts, src/lib/three/).
 */
import { AR_EV, AR_W, type ArState } from "./allrounder";
import type { ArcadeFxSpec } from "./arcadeFx.renderer";

const LOST: readonly number[] = [AR_EV.falseStart, AR_EV.foul, AR_EV.through, AR_EV.down, AR_EV.net];
/** The tick of the last try lost that the sim still tells of. */
const lostAt = (s: ArState): number => s.ev.reduce((at, e) => (LOST.includes(e.k) ? Math.max(at, e.t) : at), 0);

/** As tall as the stage's own play area (src/puzzles/allrounder.tsx). */
export const ROUNDER_FX: ArcadeFxSpec<ArState> = { game: "allrounder", world: "realworld", width: AR_W, height: 792, fit: "stretch", shake: false, edgeGlow: false, events: [], misses: [{ count: lostAt }] };
