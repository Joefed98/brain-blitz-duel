/** Small shared pieces for the agreed Logic checks (22 Dec 2026): the tally, live room deals and timed answers. */
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { encodeTimeline } from "../src/lib/duel/standard/timeline";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

export const LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type KitLevel = (typeof LEVELS)[number];
export const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");

let passed = 0;
let failed = 0;
export function ok(cond: unknown, msg: string): void {
  if (cond) passed++;
  else if (++failed <= 40) console.log(`  FAIL ${msg}`);
}
export function done(name: string): void {
  console.log(`${name}: ${passed} passed, ${failed} failed`);
  console.log(failed ? `FAIL ${name}` : `PASS ${name}`);
  process.exit(failed ? 1 : 0);
}

/** Room seeds spread as rooms' are. */
export const roomSeeds = (n: number) => Array.from({ length: n }, (_, i) => (0x51ed + i * 7919) >>> 0);

/**
 * A room deal at a level, as these games were dealt from 22 Dec 2026 (their checks prove those boards and clocks). Since 2 Jan
 * 2027 rooms add the level pace, which wide-boards-check, flood-plan-check and level-pace-check prove (`livePace`).
 */
export function deal<P>(type: PuzzleType, level: KitLevel, seed: number, livePace = false): P {
  const was = setDealPin("preLevelPace", !livePace); // beside any pin the check set
  try {
    return withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, ...(level === "normal" ? {} : { level }) })) as unknown as P;
  } finally {
    setDealPin("preLevelPace", was);
  }
}
export const publicHalf = <P>(p: P): P => splitPuzzle(p as unknown as PuzzleData).pub as unknown as P;

/** Drafts sent one by one, `gapMs` apart from `startMs`, with the phone's timeline on the last. */
export function timed(drafts: readonly string[], gapMs: number, startMs = gapMs): { answer: string; endMs: number } {
  if (!drafts.length) return { answer: "", endMs: 0 };
  const t = drafts.map((draft, i) => ({ t: startMs + i * gapMs, draft }));
  return { answer: drafts[drafts.length - 1]! + encodeTimeline(t), endMs: t[t.length - 1]!.t };
}

export function grade(p: unknown, answer: string, msLeft: number, received?: number) {
  return gradeAnswer(p as PuzzleData, answer, msLeft, undefined, received);
}
export const partsOf = (g: { extra: Record<string, unknown> | null }) => (g.extra as { parts: { kind: string; base: number; efficiency?: number; speed?: number } }).parts;

/** The same seed deals the same puzzle, and the phone's half holds none of `secret`. */
export function dealBasics(type: PuzzleType, level: KitLevel, seed: number, secret: readonly string[]): void {
  const a = deal<Record<string, unknown>>(type, level, seed);
  ok(JSON.stringify(a) === JSON.stringify(deal(type, level, seed)), `${type} ${level} seed ${seed}: the same seed deals the same puzzle`);
  ok((a["level"] ?? "normal") === level, `${type} ${level} seed ${seed}: dealt at its level`);
  const pub = publicHalf(a);
  for (const k of secret) ok(pub[k] === undefined, `${type} ${level} seed ${seed}: the phone's half has no ${k}`);
}
