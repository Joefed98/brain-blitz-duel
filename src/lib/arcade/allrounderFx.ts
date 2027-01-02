/** All-Rounder's effects spec (rounderRev 1): none of the shared canvas effects, the meeting paints its own (allrounder.renderer.ts, src/lib/three/). */
import { AR_H, AR_W, type ArState } from "./allrounder";
import type { ArcadeFxSpec } from "./arcadeFx.renderer";

export const ROUNDER_FX: ArcadeFxSpec<ArState> = { game: "allrounder", world: "realworld", width: AR_W, height: AR_H, shake: false, edgeGlow: false, events: [], misses: [] };
