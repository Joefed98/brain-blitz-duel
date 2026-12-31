/**
 * Optional round-trip of synthetic measurements against the previous build.
 * Run a profile there with --save=<new scratch file>, then here with --compare=<file>.
 * This never reads from or writes to the stored-run corpus.
 */
import { closeSync, openSync, readFileSync, writeSync } from "node:fs";
import { deepStrictEqual } from "node:assert";
import { gradeAnswer } from "../../../src/lib/duel/gradeAnswer.server";

type Run = Parameters<typeof gradeAnswer>;
type Row = { run: Run; verdict: ReturnType<typeof gradeAnswer> };
const option = (k: string) =>
  process.argv.find((a) => a.startsWith("--" + k + "="))?.slice(k.length + 3);
// Elapsed CPU time in an arcade diagnosis varies on each replay. Keep the
// complete grade (including the server's counters) aside from that duration.
function comparable(value: Row["verdict"]) {
  const grade = JSON.parse(JSON.stringify(value));
  if (grade.extra?.diag?.replayMs !== undefined) delete grade.extra.diag.replayMs;
  return grade;
}
export function replayAudit() {
  const compare = option("compare");
  if (compare) {
    let count = 0;
    for (const line of readFileSync(compare, "utf8").trim().split("\n")) {
      const { run, verdict }: Row = JSON.parse(line);
      const [p, answer, left, extra, received] = run;
      const graded = gradeAnswer(p, answer, left, extra ?? undefined, received ?? undefined);
      deepStrictEqual(
        comparable(graded),
        comparable(verdict),
        `Historical grade mismatch for ${p.type}, run ${count + 1}`,
      );
      count++;
    }
    console.log(count, "historical synthetic grades identical");
  }
  const save = option("save");
  const f = save ? openSync(save, "wx") : null;
  return {
    grade(...run: Run) {
      const verdict = gradeAnswer(...run);
      if (f !== null) writeSync(f, JSON.stringify({ run, verdict }) + "\n");
      return verdict;
    },
    close() {
      if (f !== null) closeSync(f);
    },
  };
}
