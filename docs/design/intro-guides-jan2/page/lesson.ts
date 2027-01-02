import type { ComponentType } from "react";

import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import type { PuzzleStageProps } from "@/puzzles/types";
import type { Recorded } from "./Film";

/** A box in px of the play region (390 across), or the name the recorder gave one. */
export type Box = [x: number, y: number, w: number, h: number];
export type Spot = Box | string;

export interface Mark {
  /** When it comes up, ms of the clip (a mark at a hold's moment comes up as the picture stops), and how long it stays. */
  at: number;
  ms?: number;
  kind: "ring" | "area" | "dim" | "say" | "way";
  on: Spot[];
  round?: boolean;
  /** A word or two beside it. */
  say?: string;
  side?: "above" | "below" | "left" | "right";
}
export interface Part {
  clip: string;
  /** Stops here, ms of the clip, when the lesson needs no more of it. */
  to?: number;
  /** Moments the picture stands still: [ms of the clip, how long]. */
  holds?: [at: number, ms: number][];
  /** Slower or quicker from a moment on: [ms of the clip, rate]. */
  rate?: [at: number, rate: number][];
  /** What fills the picture, and where it goes next. */
  cam: { at: number; on: Spot; ms?: number }[];
  marks?: Mark[];
  /** Stands on its last frame this long. */
  tail?: number;
}
export type Kind = "goal" | "controls" | "skill" | "score" | "master";
export interface Step {
  kind: Kind;
  title: string;
  words: string;
  parts: Part[];
}
/** Where the 200 points are, and which of them the last step wins. */
export interface ScorePart {
  points: number;
  name: string;
  how: string;
  master?: boolean;
}
export interface GuideGame {
  id: PuzzleType;
  name: string;
  /** The goal in one line (the other session's goal screen says the same). */
  goal: string;
  steps: Step[];
  score: ScorePart[];
  clips: () => Promise<Recorded>;
  source: () => Promise<{ Stage: ComponentType<PuzzleStageProps>; sim?: (puzzle: PuzzleData) => unknown }>;
}

export const KIND_NAMES: Record<Kind, string> = { goal: "The goal", controls: "The controls", skill: "First skill", score: "The score", master: "Master’s skill" };

export function boxOf(spot: Spot, notes: Record<string, unknown>): Box {
  if (typeof spot !== "string") return spot;
  const box = notes[spot];
  if (!Array.isArray(box) || box.length !== 4) throw new Error(`no box called ${spot}`);
  return box as Box;
}

export const clipEnd = (part: Part, clipMs: number): number => Math.min(part.to ?? clipMs, clipMs);

/** The moment `g` of a clip, in ms of the picture as it is shown: slowed parts are longer, and every hold before it counts. */
export function wallAt(part: Part, g: number, clipMs: number): number {
  const to = Math.min(g, clipMs);
  let wall = 0;
  let from = 0;
  let rate = 1;
  for (const [at, next] of part.rate ?? []) {
    if (at >= to) break;
    wall += (at - from) / rate;
    from = at;
    rate = next;
  }
  wall += (to - from) / rate;
  for (const [at, ms] of part.holds ?? []) if (at < g) wall += ms;
  return wall;
}
export const partTotal = (part: Part, clipMs: number): number => wallAt(part, clipMs + 1, clipMs) + (part.tail ?? 0);
export const stepTotal = (step: Step, rec: Recorded): number => step.parts.reduce((sum, p) => sum + partTotal(p, clipEnd(p, rec.log.clips.find((c) => c.caption === p.clip)!.ms)), 0);
