/**
 * How an intro guide is written down (docs/intro-guides/README.md). One file a game, scripts/guides/games/<type>.ts, names its
 * steps and the recorded clips each shows; `bun scripts/guides.ts <type>` builds public/guides/<type>.json from it.
 *
 * Clips come from the game's staged demo (scripts/fixtures/staged-demos/<type>.json) by caption, and from the guide's own
 * recording where the demo has no such moment (scripts/fixtures/guides/<type>.json, played by scripts/guides/plays/<type>.ts).
 */
import type { GuideBox, GuideMark, GuideStepKind } from "../../src/lib/guides/types";

/** A band of the play region for the camera: its top, middle or foot at the picture's height, or all of it; or a box in px of it. */
export type Look = "top" | "mid" | "low" | "all" | GuideBox | string;
export type MarkSpec = Omit<GuideMark, "on" | "ms"> & { ms?: number; on: (GuideBox | string) | (GuideBox | string)[] };

interface Moving {
  /** Moments the picture stands still: [ms, how long]. */
  holds?: [at: number, ms: number][];
  rate?: [at: number, rate: number][];
  cam?: Look | { at: number; on: Look; ms?: number }[];
  marks?: MarkSpec[];
  tail?: number;
  /** Always a dissolve, never run forward to. */
  cut?: true;
  /** Straight after the score step, a board that runs on the real clock: it opens again as the score goes, so it is at its recorded moment. */
  fresh?: true;
}
/** A recorded clip by its caption ("caption#2": the second of that name), or only `from` to `to` ms of it. */
export interface ClipPlay extends Moving {
  clip: string;
  from?: number;
  to?: number;
}
/** Arcade: any stretch of a recorded run, in sim ticks. `src`: which recording’s run (absent: the guide’s own, where it has one). */
export interface RunPlay extends Moving {
  ticks: [from: number, to: number];
  run?: number;
  src?: "demo" | "guide";
}
export type PartSpec = ClipPlay | RunPlay;

export interface StepSpec {
  kind: GuideStepKind;
  title: string;
  words: string;
  /** Times are ms of the recorded clip (a stretch's: of the stretch). */
  play?: PartSpec | PartSpec[];
  still?: [part: number, at: number];
}
export interface GuideSpec {
  /** Three to five steps, a "score" one among them, the master's skill last. */
  steps: StepSpec[];
  /**
   * What each part of the score pays for, by its name on the intro's score row (scoreRowParts.data.ts, which has the points).
   * A puzzle's Finish and Speed have their own words. `master`: the part the last step wins.
   */
  score?: Record<string, string>;
  master: string | string[];
  /**
   * Only for a game whose intro row ends in "and more" (the brief says AND MORE): the parts that row leaves out, by the names its
   * own results use, with the points its scoring code gives them. Everything together must come to 200.
   */
  rows?: { name: string; points: number; how: string }[];
  /** A heavy first board: its picture stands there while it opens (a 3D game always has one). */
  poster?: true;
}

export const defineGuide = (spec: GuideSpec): GuideSpec => spec;
