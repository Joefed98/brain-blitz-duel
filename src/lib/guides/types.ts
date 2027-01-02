/**
 * The intro guides (Joe, 2 Jan 2027; docs/intro-guides/README.md): what a game's intro shows in place of a film of it being
 * played. A guide is three to five steps, one idea each: the goal, the controls, a skill, where the 200 points are, and the
 * skill a master has. Each step is a few seconds of the real game (the staged demos' recorded clips, played on the real play
 * screen) under a title and a line of words. Display only: nothing here is read by a sim, a grader or a live round.
 *
 * A guide is built from scripts/guides/games/<type>.ts into public/guides/<type>.json (scripts/guides.ts) and carries the
 * stamps it was recorded on: it plays only while the game still deals exactly those (index.ts).
 */
import type { StagedDemoLog, StagedLight } from "@/lib/demo/staged";
import type { PuzzleData } from "@/lib/duel/types";

/** A box in px of the recorded play region. */
export type GuideBox = [x: number, y: number, w: number, h: number];

export type GuideStepKind = "goal" | "controls" | "skill" | "score" | "master";

/** What the guide draws over a clip: a ring or a soft area round a box, everything else dimmed, a few words beside it. */
export interface GuideMark {
  /** When it comes up, ms of the clip (at a hold's moment: as the picture stops), and how long it stays (shown time). */
  at: number;
  ms: number;
  kind: "ring" | "area" | "dim" | "say" | "way";
  on: GuideBox[];
  /** A "way": the line something takes, dashes running out along these points. */
  way?: [x: number, y: number][];
  round?: boolean;
  say?: string;
  side?: "above" | "below" | "left" | "right";
}

/** One stretch of a recorded clip. */
export interface GuidePart {
  /** Index into the guide's `log.clips`. */
  clip: number;
  /** Stops here, ms of the clip (absent: its end). */
  to?: number;
  /** Moments the picture stands still: [ms of the clip, how long]. */
  holds?: [at: number, ms: number][];
  /** Arcade: slower or quicker from a moment on: [ms of the clip, rate]. */
  rate?: [at: number, rate: number][];
  /** What fills the picture, and where the camera goes next. Absent: what the clip's content fills. */
  cam?: { at: number; on: GuideBox; ms?: number }[];
  marks?: GuideMark[];
  /** Stands on its last frame this long. */
  tail?: number;
  /** How it follows the part before it: straight on, the same run a little later (run forward quickly), or a dissolve. */
  join?: "on" | "run";
  /** Its board runs on the real clock, so it opens afresh when the score step before it goes, however long that stood. */
  fresh?: true;
}

export interface GuideStep {
  kind: GuideStepKind;
  title: string;
  words: string;
  parts: GuidePart[];
  /** Under Reduce Motion the step is this one still: a part and a moment of it (absent: worked out, stillOf). */
  still?: [part: number, at: number];
}

/** One share of the 200 points. `master`: what the last step wins. */
export interface GuideScoreRow {
  points: number;
  name: string;
  how: string;
  master?: boolean;
}

export interface Guide {
  guide: 1;
  puzzle: PuzzleData;
  log: StagedDemoLog;
  steps: GuideStep[];
  score: GuideScoreRow[];
  /** A 3D game: its first picture is kept beside it (<type>.webp) and stands there until the game's own view is up. */
  poster?: true;
}

/** Where the picture's window is on the play region: how much larger, and the middle of what is seen (px of the region). */
export interface GuideLook {
  k: number;
  x: number;
  y: number;
}
/** A picture of this size over `want`: filled across and down where the region reaches, `want` in the middle. */
export function lookOver(width: number, height: number, region: { w: number; h: number }, want: GuideBox): GuideLook {
  const k = Math.min(width / want[2], height / want[3]);
  const axis = (size: number, from: number, span: number, all: number) => {
    const half = size / k / 2;
    return half * 2 >= all ? all / 2 : Math.max(half, Math.min(all - half, from + span / 2));
  };
  return { k, x: axis(width, want[0], want[2], region.w), y: axis(height, want[1], want[3], region.h) };
}

export const KIND_NAMES: Record<GuideStepKind, string> = {
  goal: "The goal",
  controls: "The controls",
  skill: "First skill",
  score: "The score",
  master: "Master’s skill",
};

/** The score step has no clip of its own: it stands this long over the picture. */
export const SCORE_STEP_MS = 4400;
/** No step is shorter: a title and a line take this long to read. */
export const STEP_MIN_MS = 3200;
/** A whole guide, all its steps once: inside the 30 s a room's intro has before its 3-2-1. */
export const GUIDE_MAX_MS = 28_500;
export const TITLE_MAX = 26;
export const WORDS_MAX = 76;
/** What a join takes before its clip runs on: a dissolve's first moment, a run forward. */
export const JOIN_MS = { cut: 140, run: 560, on: 0 } as const;

export const clipOf = (guide: Guide, part: GuidePart) => guide.log.clips[part.clip]!;
export const partEnd = (guide: Guide, part: GuidePart): number => Math.min(part.to ?? Infinity, clipOf(guide, part).ms);

/** Moment `g` of a part's clip, in ms of the picture as shown: slowed stretches are longer and every hold before it counts. */
export function wallAt(part: GuidePart, g: number, end: number): number {
  const to = Math.min(g, end);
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

/** How long a part is shown, its join left out. */
export const partMs = (guide: Guide, part: GuidePart): number => wallAt(part, partEnd(guide, part) + 1, partEnd(guide, part)) + (part.tail ?? 0);

/** How long a step is shown in a room (and at least this long anywhere). */
export function stepMs(guide: Guide, step: GuideStep): number {
  if (!step.parts.length) return SCORE_STEP_MS;
  const film = step.parts.reduce((sum, p) => sum + JOIN_MS[p.join ?? "cut"] + partMs(guide, p), 0);
  return Math.max(STEP_MIN_MS, Math.round(film));
}

export const guideMs = (guide: Guide): number => guide.steps.reduce((sum, s) => sum + stepMs(guide, s), 0);

/** The step a room is on `elapsed` ms into its intro, and how far into it: the last one stands until the 3-2-1. */
export function stepAt(guide: Guide, elapsed: number): { step: number; into: number } {
  let sum = 0;
  const last = guide.steps.length - 1;
  for (let i = 0; i < last; i++) {
    const ms = stepMs(guide, guide.steps[i]!);
    if (elapsed < sum + ms) return { step: i, into: Math.max(0, elapsed - sum) };
    sum += ms;
  }
  return { step: last, into: elapsed - sum };
}

/** The picture a step is under Reduce Motion: the moment it stops at, else its first mark, else two thirds of the way in. */
export function stillOf(guide: Guide, step: GuideStep): [part: number, at: number] {
  if (step.still) return step.still;
  for (const [i, part] of step.parts.entries()) {
    const at = part.holds?.at(-1)?.[0] ?? (part.marks?.[0] ? part.marks[0].at + 1 : undefined);
    if (at !== undefined) return [i, at];
  }
  const i = step.parts.length - 1;
  return [i, Math.round(partEnd(guide, step.parts[i]!) * 0.66)];
}

export const lightOf = (mark: GuideMark): StagedLight["kind"] => (mark.kind === "dim" ? "dim" : mark.kind === "area" ? "glow" : "ring");

export function isGuide(value: unknown): value is Guide {
  const v = value as Guide | null;
  return Boolean(v && v.guide === 1 && v.puzzle && Array.isArray(v.steps) && v.steps.length > 0 && Array.isArray(v.log?.clips));
}
