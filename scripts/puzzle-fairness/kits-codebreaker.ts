/**
 * The Codebreaker player kit (scripts/puzzle-fairness/kit.ts; Dec 2026, codebreakerRev 1): nothing, spam and a simulated
 * player. The player keeps every code still possible after the marks so far and tries one of them at random (what a
 * careful human does by hand, not the oracle's minimax line), slipping at the skill's error rate to any code at all.
 * BASE 6 s to read the marks and choose a try, then 0.45 s a peg and 0.6 s for Check: a good player cracks Normal in
 * about 5 or 6 tries, 45–60 s. Script-only: floats and Math are fine; every answer is graded by gradeAnswer.
 */
import { allCodebreakerCodes, codebreakerMarks, encodeCodebreakerLog, type CodebreakerPuzzleData, type CodebreakerTry } from "../../src/lib/duel/codebreaker";
import { atLevel, thinkMs, type PuzzleKit, type Step } from "./kit";

const BASE = 6;
const PEG = 0.45;
const CHECK = 0.6;

const codesCache = new Map<string, number[][]>();
function codesOf(p: CodebreakerPuzzleData): number[][] {
  const key = `${p.pegs}x${p.colours}${p.repeats ? "r" : ""}`;
  let all = codesCache.get(key);
  if (!all) codesCache.set(key, (all = allCodebreakerCodes(p.pegs, p.colours, p.repeats)));
  return all;
}

export const codebreakerKit: PuzzleKit = {
  type: "codebreaker",
  nothing: () => encodeCodebreakerLog([]),
  spam(p, rng, limitMs) {
    const pz = p as CodebreakerPuzzleData;
    const all = codesOf(pz);
    const every = (pick: (k: number) => number[]): string =>
      encodeCodebreakerLog(Array.from({ length: pz.tries }, (_, k) => ({ pegs: pick(k), t: Math.round(((k + 1) * limitMs) / (pz.tries + 1)) })));
    return [
      // A random code every row.
      { label: "random-rows", answer: every(() => rng.pick(all)) },
      // One colour per row, colour by colour (the "count the colours" opening, then nothing).
      { label: "one-colour-rows", answer: every((k) => all.find((c) => c.every((x) => x === k % pz.colours)) ?? rng.pick(all)) },
    ];
  },
  play(p, rng, skill) {
    const pz = p as CodebreakerPuzzleData;
    skill = atLevel(skill, p);
    const code = pz.code ?? [];
    let possible = codesOf(pz);
    const tries: CodebreakerTry[] = [];
    const steps: Step[] = [];
    let t = 0;
    for (let row = 0; row < pz.tries; row++) {
      t += thinkMs(rng, BASE, skill);
      const slip = rng.chance(skill.err);
      const guess = slip || possible.length === 0 ? rng.pick(codesOf(pz)) : rng.pick(possible);
      for (let i = 0; i < pz.pegs; i++) t += thinkMs(rng, PEG, skill, 0.2);
      t += thinkMs(rng, CHECK, skill, 0.2);
      tries.push({ pegs: [...guess], t });
      steps.push({ answer: encodeCodebreakerLog(tries), atMs: t });
      const m = codebreakerMarks(code, guess);
      if (m.beads === pz.pegs) break;
      possible = possible.filter((c) => {
        const k = codebreakerMarks(c, guess);
        return k.beads === m.beads && k.rings === m.rings;
      });
    }
    return { steps, timed: true };
  },
};
