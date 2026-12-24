/**
 * What the performance box sounds like, and when (docs/sound-cues/round-end.md). Pure: the box's hook
 * (components/roundEnd/useBoxSounds.ts) plays it. It follows the picture and never moves it.
 */
import { BOX_PART_MS, BOX_PART_STAGGER_MS, BOX_SCORE_MS } from "./timing";

/** The box's count: quick at first, settling on the figure. */
const ease = (p: number) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 3;
export const counted = (value: number, t: number, ms: number) =>
  t >= ms ? value : Math.round(value * ease(t / ms));

/**
 * When the counting score first shows its final figure, ms into the count: rounding brings it in before the count's own
 * end, sooner for a small score (0 at once, 1 at 144 ms, 200 at 605 ms).
 */
export function scoreLandsAt(value: number): number {
  if (value <= 0.5) return 0;
  return BOX_SCORE_MS * (1 - Math.cbrt(0.5 / value));
}

/** The count-up takes: even ticks climbing to the top of the file, `tickMs` apart. */
export const COUNT_TAKES = [
  { cue: "shared.box.count1", ticks: 12, tickMs: 61.3 },
  { cue: "shared.box.count2", ticks: 10, tickMs: 65 },
  { cue: "shared.box.count3", ticks: 11, tickMs: 64 },
] as const;

/** The end of a take, in whole ticks, so its last tick leads straight into the landing. Null: too short to count. */
export function countUp(
  take: (typeof COUNT_TAKES)[number],
  landsAt: number,
): { fromMs: number; inMs: number } | null {
  const ticks = Math.min(take.ticks, Math.floor(landsAt / take.tickMs));
  if (ticks < 1) return null;
  return { fromMs: (take.ticks - ticks) * take.tickMs, inMs: landsAt - ticks * take.tickMs };
}

/** After the landing: the paid parts one by one, then the result line. Each waits for the sound before it to be said. */
export const AFTER_LANDING_MS = 260;
export const AFTER_PERFECT_MS = 640;
export const PART_STEP_MS = 120;
export const BEFORE_LINE_MS = 300;

/** When each part sounds, and the line, ms from the count's start: never before its own figure is in. */
export function tally(
  landedAt: number,
  perfect: boolean,
  paid: readonly boolean[],
): { parts: number[]; line: number } {
  let at = landedAt + (perfect ? AFTER_PERFECT_MS : AFTER_LANDING_MS);
  const parts: number[] = [];
  paid.forEach((pays, i) => {
    if (!pays) return;
    at = Math.max(at, BOX_PART_STAGGER_MS * (i + 1) + BOX_PART_MS);
    parts.push(at);
    at += PART_STEP_MS;
  });
  return { parts, line: parts.length ? at - PART_STEP_MS + BEFORE_LINE_MS : at };
}

const TURNS = {
  count: COUNT_TAKES.map((t) => t.cue),
  part: ["shared.box.part1", "shared.box.part2", "shared.box.part3"],
  continue: ["shared.box.continue1", "shared.box.continue2", "shared.box.continue3"],
} as const;
const turn = { count: 0, part: 0, continue: 0 };
/** The next take of a sound that has several: they take turns, so none plays twice running. */
export function nextTake(kind: keyof typeof TURNS): string {
  return TURNS[kind][turn[kind]++ % TURNS[kind].length]!;
}
