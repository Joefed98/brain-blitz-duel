/**
 * swerve-sight-legacy-check: Swerve's race was made readable and tuned again on swerveRev 7 (2 Jan 2027). Every swerveRev 6 run
 * recorded before it (scripts/fixtures/swerve-sight-legacy.json.gz: proved runs, computer players of three strengths and wild
 * thumbs, every level) grades to the identical score, verdict and extra and replays to the identical final state on today's code.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { stateHash } from "./comebacks-legacy-hash";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { serverReplay } from "./replay-server-table";

type Run = {
  label: string;
  puzzle: any;
  answer: string;
  score: number;
  correct: boolean;
  extra: string;
  hash: string;
};
const data = JSON.parse(
  gunzipSync(
    readFileSync(new URL("./fixtures/swerve-sight-legacy.json.gz", import.meta.url)),
  ).toString(),
) as { recorded: string; runs: Run[] };
console.error = console.warn = () => {};
let fails = 0;
const counts = new Map<string, number>();
for (const r of data.runs) {
  const kind = r.label.split(" ")[1]!;
  counts.set(kind, (counts.get(kind) ?? 0) + 1);
  const g = gradeAnswer(r.puzzle, r.answer, 0) as any;
  const extra = stateHash(stableFlipExtra(g.extra)) === r.extra,
    state = stateHash((serverReplay(r.puzzle, r.answer) as any).state) === r.hash;
  if (g.score !== r.score || g.isCorrect !== r.correct || !extra || !state) {
    fails++;
    console.log(
      `FAIL ${r.label} seed ${r.puzzle.seed}: score ${g.score} (was ${r.score}), extra ${extra ? "same" : "differs"}, state ${state ? "same" : "differs"}`,
    );
  }
}
if (data.runs.length !== 120) {
  fails++;
  console.log(`FAIL ${data.runs.length} recorded runs (expected 120)`);
}
console.log([...counts].map(([k, n]) => `${k}: ${n}`).join(" · "));
console.log(
  `${fails ? "FAIL" : "PASS"} swerve-sight-legacy-check: ${data.runs.length - fails}/${data.runs.length} runs grade and replay identically (${data.recorded})`,
);
if (fails) process.exit(1);
