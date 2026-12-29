/**
 * Records number-gameplay-check's legacy fixture: run from a checkout of main before the agreed Number gameplay
 * (73e2e2bc2) with this file copied in:
 *   bun scripts/number-gameplay-record.ts | gzip -9n > scripts/fixtures/number-gameplay-legacy.json.gz
 * The six games at every level on six room seeds: the dealt puzzle (whole), and answers graded there at three times
 * left: blank, spam, and the kits' play at three skills, part way and at its end, each with its timeline.
 */
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { dealAt } from "./level-tune";
import { asPhoneSends, sentAnswer } from "./standard-lib";
import { KITS } from "./puzzle-fairness/kits";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";

const GAMES = ["target", "balance", "numpyramid", "checkout", "numline", "kakuro"] as const;
const out: unknown[] = [];
for (const type of GAMES)
  for (const level of ["easy", "normal", "hard", "expert"] as const)
    for (let n = 0; n < 6; n++) {
      const puzzle = dealAt(type, level, n);
      const limit = puzzleTimeLimitMs(puzzle);
      const kit = KITS[type]!;
      const answers: string[] = [""];
      for (const s of kit.spam(puzzle, makeRng(hashText(`legacy:${type}:${level}:${n}`)), limit).slice(0, 3)) answers.push(s.answer);
      for (const skill of ["average", "good", "near"] as const) {
        const play = kit.play(puzzle, makeRng(hashText(`legacy:${type}:${level}:${n}:${skill}`)), SKILLS[skill], limit);
        const steps = asPhoneSends(puzzle, play.steps);
        for (const share of [0.3, 0.7, 1]) answers.push(sentAnswer(puzzle, steps.slice(0, Math.ceil(steps.length * share))));
      }
      const grades = [...new Set(answers)].flatMap((answer) =>
        [0, 20_000, 60_000].map((ms) => {
          const g = gradeAnswer(puzzle, answer, ms);
          return { answer, ms, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
        }),
      );
      out.push({ type, level, n, puzzle, grades });
    }
console.log(JSON.stringify(out));
