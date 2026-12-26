/**
 * action-gameplay-legacy-check: every run of the nine Action games recorded on main before the agreed gameplay changes
 * (scripts/fixtures/action-gameplay-legacy.json.gz, written once by scripts/action-gameplay-legacy-record.ts at 73e2e2bc)
 * grades to the identical score, verdict and extra, and replays to the identical final state, on today's code
 * (CLAUDE.md rule 2: older stamps replay and score exactly as before).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import "../src/lib/duel/wordfallDict.server";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { replayGameFor } from "../src/lib/replay/steppers";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { stateHash } from "./comebacks-legacy-hash";
import { serverReplay } from "./replay-server-table";

type Run = { type: string; level: string; label: string; puzzle: any; answer: string; score: number; correct: boolean; extra: string; hash: string };
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/action-gameplay-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: Run[] };

/** The final state, by the replay viewer's own stepper (the recorder's second path, for the games whose server table reads no level). */
function stepped(r: Run): unknown {
  const game = replayGameFor(r.puzzle) as any;
  const [seed, , log, end] = r.answer.split("|");
  const ranges = game.inputRanges ?? [];
  const taps = new Set(ranges.length ? [] : (log ?? "").split(",").filter(Boolean).map((e) => Number(e.split(":")[0])));
  const at = new Map((ranges.length ? decodeInputEvents(log ?? "") : []).map((e) => [e.t, e]));
  let s = game.init(Number(seed));
  while (!game.isOver(s) && s.tick < Number(end)) s = game.step(s, ranges.length ? (at.get(s.tick + 1) ?? null) : taps.has(s.tick + 1));
  return s;
}

const TABLE = new Set(["nightshift", "vertigo", "swerve"]);
console.error = () => {};
console.warn = () => {};
let fails = 0;
const counts = new Map<string, number>();
for (const r of data.runs) {
  counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
  const g = gradeAnswer(r.puzzle, r.answer, 0);
  const extra = stateHash(stableFlipExtra(g.extra));
  const hash = stateHash(r.level === "normal" || TABLE.has(r.type) ? (serverReplay(r.puzzle, r.answer) as any).state : stepped(r));
  if (g.score !== r.score || g.isCorrect !== r.correct || extra !== r.extra || hash !== r.hash) {
    fails++;
    if (fails <= 20) console.log(`FAIL ${r.type} ${r.level} ${r.label} seed ${r.puzzle.seed}: score ${g.score} (was ${r.score}), extra ${extra === r.extra ? "same" : "differs"}, state ${hash === r.hash ? "same" : "differs"}`);
  }
}
if (data.runs.length !== 180) {
  fails++;
  console.log(`FAIL ${data.runs.length} recorded runs (expected 180)`);
}
console.log([...counts].map(([k, n]) => `${k}: ${n}`).join(" · "));
console.log(`${fails ? "FAIL" : "PASS"} action-gameplay-legacy-check: ${data.runs.length - fails}/${data.runs.length} runs grade and replay identically (${data.recorded})`);
if (fails) process.exit(1);
