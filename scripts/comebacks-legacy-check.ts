/**
 * comebacks-legacy-check: every run recorded on main before the comebacks build (scripts/fixtures/comebacks-legacy.json.gz,
 * written by scripts/comebacks-legacy-record.ts at bf811eed) replays through today's server replay to the identical
 * score, end tick and final state: Ringer's alleyRollRev 1 and 2, Swish's binRev 1–9, Flightpath's bullRev 1–9 and
 * Swerve's unstamped rounds (CLAUDE.md rule 2: older stamps replay and score exactly as before).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { replayAlleyRollRun } from "../src/lib/duel/alleyroll";
import { replayBinTossRun } from "../src/lib/duel/binToss";
import { replayBullseyeRun } from "../src/lib/duel/bullseye";
import { replaySwerveRun } from "../src/lib/duel/swerve";
import { stateHash } from "./comebacks-legacy-hash";

type Run = { type: string; rev: number | null; seed: number; label: string; raw: string; score: number; tick: number; hash: string; winds?: number[] };
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/comebacks-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: Run[] };

function replay(r: Run): { score: number; state: { tick: number } } {
  if (r.type === "alleyroll") return replayAlleyRollRun(r.seed, r.raw, r.rev);
  if (r.type === "bintoss") return replayBinTossRun(r.seed, r.raw, r.rev);
  if (r.type === "bullseye") return replayBullseyeRun(r.seed, r.raw, r.winds, r.rev);
  if (r.type === "swerve") return replaySwerveRun(r.seed, r.raw);
  throw new Error(`unknown type ${r.type}`);
}

let fails = 0;
const counts = new Map<string, number>();
for (const r of data.runs) {
  const got = replay(r);
  const hash = stateHash(got.state);
  const key = `${r.type} rev ${r.rev ?? 1}`;
  counts.set(key, (counts.get(key) ?? 0) + 1);
  if (got.score !== r.score || got.state.tick !== r.tick || hash !== r.hash) {
    fails++;
    if (fails <= 20) console.log(`FAIL ${key} seed ${r.seed} ${r.label}: score ${got.score} (was ${r.score}), tick ${got.state.tick} (was ${r.tick}), state ${hash === r.hash ? "same" : "differs"}`);
  }
}
if (data.runs.length < 500) {
  fails++;
  console.log(`FAIL only ${data.runs.length} recorded runs (expected 564)`);
}
console.log([...counts].map(([k, n]) => `${k}: ${n}`).join(" · "));
console.log(`${fails ? "FAIL" : "PASS"} comebacks-legacy-check: ${data.runs.length - (fails > 0 ? fails : 0)}/${data.runs.length} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
