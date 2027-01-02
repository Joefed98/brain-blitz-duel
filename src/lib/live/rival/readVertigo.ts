/**
 * Vertigo's reading for the ranked ghost (reads.ts): the rolling race's ball in the world the picture is laid out in, 1/256 of a
 * course unit, so a ghost on the other road of a split, round an edge or underneath is where its player really was.
 */
import { vrCourseOf, type VrState } from "@/lib/arcade/vertigoRoll";
import { vrBody, vrWorld } from "@/lib/arcade/vertigoRollView";

import type { RivalRead } from "./rules";

export const vertigo: RivalRead = (raw) => {
  const s = raw as Partial<VrState> | null;
  if (!s || typeof s.pi !== "number" || typeof s.best !== "number" || typeof s.at !== "number") return null;
  const p = vrBody(vrWorld(vrCourseOf(s as VrState)), s as VrState).p;
  return [Math.round(p[0] * 256), Math.round(p[1] * 256), Math.round(p[2] * 256), s.best];
};
