/** Codebreaker's agreed deal and grade (codebreakerRev 2, 22 Dec 2026), server only: agreed/codebreaker.ts's numbers. */
import { codebreakerMarks, decodeCodebreakerLog, replayCodebreaker, type CodebreakerPuzzleData } from "../codebreaker";
import { ORACLE_OPENING } from "../codebreakerOracle";
import type { CodebreakerLevelName } from "../codebreakerLevels";
import { generateCodebreaker } from "../codebreaker.server";
import type { Graded } from "../grade";
import { codebreakerFreeRows } from "../puzzlesB/codebreaker";
import { saltSeed, seededRng } from "../seededRng";
import { parPoints, speedPoints } from "../standard/shape";
import { CODEBREAKER_AGREED, CODEBREAKER_REV_AGREED, codebreakerCodesLeft, codebreakerNarrowed, type CodebreakerProbe } from "./codebreaker";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";

/**
 * The code as it always was, plus the opening row: the level's standard opening (Normal 0011) with its colours and places
 * dealt afresh, so the oracle's proof for that opening holds for it (codebreaker-check). Drawn again while it is the code
 * or leaves too few codes possible.
 */
export function dealCodebreakerAgreed(seed: number, level?: CodebreakerLevelName | null): CodebreakerPuzzleData {
  const base = generateCodebreaker(seed, level);
  const code = base.code!;
  const shape = ORACLE_OPENING[`${base.pegs}x${base.colours}`]!;
  const rng = seededRng(saltSeed(seed, "codebreaker:opening"));
  for (let attempt = 0; attempt < 500; attempt++) {
    const colours = rng.shuffle(Array.from({ length: base.colours }, (_, i) => i));
    const pegs = rng.shuffle(shape.map((c) => colours[c]!));
    const probe: CodebreakerProbe = { pegs, ...codebreakerMarks(code, pegs) };
    if (probe.beads === base.pegs) continue;
    if (codebreakerCodesLeft(base, [probe]).left < CODEBREAKER_AGREED.leastCodes[base.level ?? "normal"]) continue;
    return { ...base, codebreakerRev: CODEBREAKER_REV_AGREED, probe };
  }
  throw new Error(`codebreaker: no opening row for seed ${seed}`);
}

export function gradeCodebreakerAgreed(run: AgreedRun<CodebreakerPuzzleData>): Graded {
  const p = run.puzzle;
  const { tries, diag } = decodeCodebreakerLog(run.body, p, run.latestMs);
  const r = replayCodebreaker(p.code ?? [], tries, p.tries);
  const facts = {
    codebreakerRev: p.codebreakerRev,
    ...(p.level ? { level: p.level } : {}),
    tries: r.rows.length,
    cracked: r.cracked,
    crackedOn: r.crackedOn,
    par: p.par,
    rows: r.rows.map((x) => ({ pegs: x.pegs.join(""), beads: x.beads, rings: x.rings })),
    inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped, first: diag.first },
  };
  const beads = r.rows.length ? Math.max(...r.rows.map((x) => x.beads)) : 0;
  if (r.cracked && r.crackMs !== null) {
    const used = r.crackedOn ?? p.tries;
    const msLeft = Math.max(0, run.limitMs - r.crackMs);
    return agreedFinish(run, {
      speed: speedPoints(CODEBREAKER_AGREED.speed, msLeft, run.limitMs, p.fullByMs),
      bonus: parPoints(CODEBREAKER_AGREED.tries, used, p.par, p.tries),
      measure: "par",
      msLeft,
      correctCount: beads,
      errors: used - 1,
      facts,
    });
  }
  // The codes left are counted from every free row: one (codebreakerRev 2) or two (3).
  const free = codebreakerFreeRows(p);
  const seen = r.rows.length && free.length ? codebreakerCodesLeft(p, [...free, ...r.rows], free.length) : null;
  return agreedUnfinished(run, {
    credit: seen ? codebreakerNarrowed(seen.afterFirst, seen.left) : 0,
    correctCount: beads,
    errors: r.rows.length,
    facts: { ...facts, ...(seen ? { codesAtStart: seen.afterFirst, codesLeft: seen.left } : {}) },
  });
}
