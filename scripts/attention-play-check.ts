/**
 * The Attention gameplay build (22 Dec 2026, src/lib/duel/attentionPlay/, docs/gameplay/games/).
 *
 *   1. Legacy (scripts/fixtures/attention-play-legacy.json.gz, recorded on the base by attention-play-record.ts): with
 *      the build pinned off, every seed and level deals the same puzzle; with it live, every recorded answer still
 *      grades to the same score, verdict and stored extra.
 *   2. Each game's rules on its new stamp, and 200 through the server's grade on every deal tried
 *      (scripts/attention-play/<game>.ts; more deals at full depth).
 *
 *   bun scripts/attention-play-check.ts [game…]     # only these games' sections
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pinPreAttentionPlay } from "../src/lib/duel/attentionPlay/pin";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { dealAt, gradeAnswer, norm, type Fail } from "./attention-play/lib";
import { checkBomb } from "./attention-play/bomb";
import { checkGround } from "./attention-play/commonground";
import { checkCups } from "./attention-play/cups";
import { checkLanding } from "./attention-play/landing";
import { checkMaze } from "./attention-play/maze";
import { checkPair } from "./attention-play/pairmatch";
import { checkSpot } from "./attention-play/spotdiff";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const SECTIONS: Partial<Record<PuzzleType, (fail: Fail) => string>> = { spotdiff: checkSpot, pairmatch: checkPair, maze: checkMaze, bomb: checkBomb, commonground: checkGround, cups: (f) => withDealOptions({ pins: ["prePuzzlesA"] }, () => checkCups(f)), landing: checkLanding };
// Three Cups is held on cupsRev 2: cupsRev 3 (26 Dec 2026) is puzzles-a-check's.

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const wanted = (type: string) => only.length === 0 || only.includes(type);
const failures: string[] = [];
const fail: Fail = (m) => {
  failures.push(m);
  if (failures.length <= 40) console.log(`FAIL ${m}`);
};

interface Fixture {
  deals: { type: PuzzleType; level: string; seed: number; puzzle: PuzzleData }[];
  cases: { d: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[];
}
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/attention-play-legacy.json.gz")).toString()) as Fixture;
const prev = pinPreAttentionPlay(true);
let deals = 0;
try {
  for (const d of fixture.deals.filter((x) => wanted(x.type))) {
    if (norm(dealAt(d.type, d.level, d.seed)) !== norm(d.puzzle)) fail(`${d.type} ${d.level} seed ${d.seed}: the pinned deal differs from the base's`);
    deals++;
  }
} finally {
  pinPreAttentionPlay(prev);
}
// The replay's own wall-clock time (diag.replayMs) is the one stored field that is never the same twice.
const kept = (extra: unknown) => JSON.stringify(extra ?? null, (k, v: unknown) => (k === "replayMs" ? undefined : v));
// Landing Lights logs an empty log as a desync on the server; the recorded grade already covers it.
const logged = { log: console.log, warn: console.warn, error: console.error };
let grades = 0;
const wrong: string[] = [];
Object.assign(console, { log: () => {}, warn: () => {}, error: () => {} });
for (const c of fixture.cases) {
  const d = fixture.deals[c.d]!;
  if (!wanted(d.type)) continue;
  const g = gradeAnswer(d.puzzle, c.answer, c.msLeft);
  if (g.score !== c.score || g.isCorrect !== c.correct || kept(g.extra) !== kept(c.extra))
    wrong.push(`${d.type} ${d.level} seed ${d.seed} answer ${c.answer.slice(0, 40)} at ${c.msLeft}: ${g.score}/${g.isCorrect}, base ${c.score}/${c.correct}`);
  grades++;
}
Object.assign(console, logged);
wrong.forEach(fail);
console.log(`legacy: ${deals} deals and ${grades} grades read against the base`);

for (const [type, run] of Object.entries(SECTIONS)) if (wanted(type)) console.log(run!(fail));

if (failures.length) {
  console.log(`FAIL attention-play-check: ${failures.length} problems`);
  process.exit(1);
}
console.log("PASS attention-play-check");
