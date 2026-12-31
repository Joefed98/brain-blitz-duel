/** The incoming Fragile deal, unchanged hand scripts and server grade. */
import { FRAGILE_TIME_MS } from "../../../src/lib/duel/types";
import { LEVELS } from "../../../src/lib/levels/levels";
import { fragileOracle, fragilePlay, fragileServerRun } from "../../fragile-player";
import { generateFragile } from "../../../src/lib/duel/fragileDeal.server";
import { replayAudit } from "./replay";

const audit = replayAudit();
const prove = process.argv.includes("--prove");
const count = prove ? 200 : 24;
for (const level of LEVELS) {
  const scores = { good: 0, great: 0, perfect: 0 };
  for (let i = 0; i < count; i++) {
    const p = generateFragile(i, level);
    const rev = p.fragileRev;
    if (rev !== 2) throw Error("Expected revision 2");
    for (const hand of (prove ? ["perfect"] : ["good", "great"]) as Array<keyof typeof scores>) {
      const run =
        hand === "perfect"
          ? fragileOracle(p.seed, level, rev)
          : fragileServerRun(p.seed, level, fragilePlay(p.seed, level, hand, undefined, rev), rev);
      if (!run || run.result.flagged) throw Error("Missing or flagged replay " + p.seed);
      const left = Math.max(0, FRAGILE_TIME_MS - Math.ceil((run.result.state.tick * 1000) / 60));
      const grade = audit.grade(p, run.raw, left, undefined, left);
      if (grade.score !== run.result.score || (prove && (grade.score !== 200 || !grade.isCorrect)))
        throw Error("Grade disagrees " + p.seed);
      scores[hand] += grade.score;
    }
  }
  console.log(
    level,
    count,
    prove
      ? scores.perfect / 200
      : [scores.good / count, scores.great / count, (scores.great - scores.good) / count],
  );
}
audit.close();
