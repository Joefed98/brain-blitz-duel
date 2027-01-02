/** The review's three players for a puzzle with a puzzle-fairness kit (human-like times and slips), played as a phone sends it. */
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { SKILLS, type Skill, type Step } from "../puzzle-fairness/kit";
import { KITS } from "../puzzle-fairness/kits";
import { asPhoneSends, sentAnswer } from "../standard-lib";
import { dealFor, makeRng, type Players, type Run, type Who } from "./lib";
import { RULES } from "./rules";

/** Submitted at the step that solves it, else the draft at the buzzer. */
export function sendSteps(puzzle: PuzzleData, raw: readonly Step[], timed = false): Run {
  const limit = puzzleTimeLimitMs(puzzle);
  const steps = asPhoneSends(puzzle, raw).filter((s) => s.atMs <= limit);
  const last = steps.at(-1);
  if (!last) return { answer: "", msLeft: 0, facts: { solved: 0, seconds: limit / 1000 } };
  if (timed) {
    const ok = gradeAnswer(puzzle, last.answer, limit - last.atMs).isCorrect;
    return { answer: last.answer, msLeft: ok ? limit - last.atMs : 0, facts: { solved: +ok, seconds: (ok ? last.atMs : limit) / 1000 } };
  }
  for (let i = 0; i < steps.length; i++) {
    const answer = sentAnswer(puzzle, steps.slice(0, i + 1));
    if (gradeAnswer(puzzle, answer, limit - steps[i]!.atMs).isCorrect) return { answer, msLeft: limit - steps[i]!.atMs, facts: { solved: 1, seconds: steps[i]!.atMs / 1000 } };
  }
  return { answer: sentAnswer(puzzle, steps), msLeft: 0, facts: { solved: 0, seconds: limit / 1000 } };
}
export function kitWho(type: string, skill: Skill): Who {
  const kit = KITS[type as PuzzleType]!;
  return (puzzle, rng) => {
    const play = kit.play(puzzle, rng, skill, puzzleTimeLimitMs(puzzle));
    return sendSteps(puzzle, play.steps, play.timed);
  };
}
/** A beginner is slower and slips more than the kits' "average"; good is "good"; master is "near-perfect". */
export const BEGINNER: Skill = { level: "average", pace: 2.4, err: 0.28, reactionMs: 380, reactionSd: 70 };
export function kitPlayers(type: string): Players | null {
  if (!KITS[type as PuzzleType]) return null;
  // Every mindless play the kit knows, by its own label (the labels can differ a level).
  const kit = KITS[type as PuzzleType]!;
  const labels = new Set((["easy", "normal", "expert"] as const).flatMap((l) => { const p = dealFor(type, l, 0); return kit.spam(p, makeRng(1), puzzleTimeLimitMs(p)).map((x) => x.label); }));
  const spam = Object.fromEntries([...labels].map((label): [string, Who] => [label, (puzzle, rng) => ({ answer: kit.spam(puzzle, rng, puzzleTimeLimitMs(puzzle)).find((x) => x.label === label)?.answer ?? "", msLeft: 0 })]));
  return {
    beginner: kitWho(type, BEGINNER),
    good: kitWho(type, SKILLS.good),
    master: kitWho(type, SKILLS.near),
    rules: { ...spam, ...RULES[type] },
    about: "The repo's human-like puzzle kit: beginner 2.4 times a good player's thinking time and 28 slips in 100; good 1.0 and 10; master 0.5 and 1.5. It plays toward the known answer, so it measures pace and care, not whether a beginner can find the idea.",
  };
}
