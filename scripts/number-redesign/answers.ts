/**
 * The answers the Number redesign's legacy fixture grades for each game (scripts/number-redesign-record.ts on the base,
 * number-redesign-check on the branch): the stored solution, partial work and seeded random play. Pure, seeded.
 */
import { decodeSteps, encodeSteps, TARGET_OPERATORS, applyOperation } from "../../src/lib/duel/target";
import { joinTargetRounds, targetRoundsOf, usesTargetRounds } from "../../src/lib/duel/targetRounds";
import type { PuzzleData, TargetNumberPuzzleData, TargetStep } from "../../src/lib/duel/types";

export const NUMBER_REDESIGN_GAMES = ["target"] as const;
export const LEVELS = ["easy", "normal", "hard", "expert"] as const;

function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return (n: number) => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return s % n;
  };
}

/** Random legal steps on a rack (k steps at most). */
function randomSteps(tiles: number[], k: number, rnd: (n: number) => number): TargetStep[] {
  let pool = [...tiles];
  const out: TargetStep[] = [];
  for (let i = 0; i < k && pool.length > 1; i++) {
    for (let tries = 0; tries < 20; tries++) {
      const a = rnd(pool.length);
      let b = rnd(pool.length - 1);
      if (b >= a) b++;
      const op = TARGET_OPERATORS[rnd(4)]!;
      const r = applyOperation(pool[a]!, pool[b]!, op);
      if (r === null) continue;
      out.push({ a: pool[a]!, b: pool[b]!, operator: op, result: r });
      pool = [...pool.filter((_, j) => j !== a && j !== b), r];
      break;
    }
  }
  return out;
}

function exactAnswers(p: TargetNumberPuzzleData, seed: number): string[] {
  const rnd = rng(seed + 17);
  const rounds = targetRoundsOf(p);
  const sols = usesTargetRounds(p) ? (p.solutions ?? []) : [p.solution];
  const solved = rounds.map((_, i) => encodeSteps(sols[i] ?? []));
  const answers = [
    joinTargetRounds(solved),
    joinTargetRounds(solved.map((s, i) => (i === rounds.length - 1 ? encodeSteps(decodeSteps(s).slice(0, 1) as TargetStep[]) : s))),
    "",
  ];
  for (let k = 0; k < 4; k++) answers.push(joinTargetRounds(rounds.map((r) => encodeSteps(randomSteps(r.tiles, 1 + rnd(5), rnd)))));
  return answers;
}

export function answersFor(p: PuzzleData, seed: number): string[] {
  if (p.type === "target") return exactAnswers(p, seed);
  return [""];
}
