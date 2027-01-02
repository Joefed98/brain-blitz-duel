/**
 * downhill-race-check: Downhill's race as rooms deal it, downhillRev 6 (2 Jan 2027: its levels made real), and with --rev=5 as first built
 * (31 Dec 2026; scripts/downhill-race/proof.ts).
 *
 *  1. Rooms deal the race at every level from the proved deal, the same for the same room; with the era pin of the stamp before, that stamp.
 *  2. The best run reaches exactly 200 on EVERY dealt seed at every level through the server's grade (gradeAnswer), unflagged, with legal
 *     inputs under the real clock and every part full.
 *     No gate missed on purpose pays for its two seconds.
 *  3. The parts sum to exactly 200, an untouched run scores 0, a tampered claim changes nothing.
 *  4. The live band, the standard's spec, the help and the level mirror (gameLevels.ts) all read the new stamp.
 *  5. The race's own rules (the proof's `rules`): the skis, the push, the gates, the rolls, the falls, the clock, the five others, the thumb.
 *
 *   bun scripts/downhill-race-check.ts [--level=<level>] [--rev=5]
 *
 * `--level` proves one level's dealt seeds only (the four can run side by side).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import "../src/lib/duel/wordfallDict.server";
import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { DR_MISS_TICKS } from "../src/lib/arcade/downhillRace";
import { bestTrail, parAtOf, proof, proofV5 } from "./downhill-race/proof";
import { worstSaving } from "./downhill-race/shortcuts";
import { LEVELS, phoneAnswer, proofRun, reaches200 } from "./sports-gameplay/proof";

const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
console.error = () => {}; // the tampered logs note a desync on every checkpoint

// downhillRev 5 is dealt by its own era pin; its band, its help and its level settings are the newer stamp's now.
const rev = process.argv.includes("--rev=5") ? 5 : 6, p = rev === 5 ? proofV5 : proof;
if (rev === 5) setDealPin("downhillPreLevels", true);
const [eraPin, was] = rev === 5 ? (["downhillPreRace", 4] as const) : (["downhillPreLevels", 5] as const);
let checks = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) failed++, console.log(`FAIL ${label}`);
};
for (const level of LEVELS) {
  if (only && level !== only) continue;
  const all = p.seeds(level);
  const puzzle = generatePuzzle("downhill", { level }) as any;
  ok(puzzle.downhillRev === rev && (puzzle.level ?? "normal") === level, `rooms deal downhillRev ${rev} at ${level} (got ${puzzle.downhillRev}, ${puzzle.level ?? "normal"})`);
  ok(all.length >= 50 && new Set(all).size === all.length && all.includes(puzzle.seed) && JSON.stringify(puzzle.parAt) === JSON.stringify(parAtOf(level, puzzle.seed, rev)), `${level}'s mountain and its par come from its proved deal of ${all.length}`);
  setDealPin(eraPin, true);
  const before = generatePuzzle("downhill", { level }) as any;
  setDealPin(eraPin, false);
  ok(before.downhillRev === was && (was === 5 ? before.parAt?.length > 0 : before.parAt === undefined), `with the era pin, ${level} deals downhillRev ${was} (got ${before.downhillRev})`);
  let bad = 0;
  const times: number[] = [];
  for (const seed of all) {
    const r = proofRun(p, level, seed);
    const parts = r.state ? p.parts(r.state) : null;
    times.push(r.ticks);
    if (!reaches200(r) || !parts || parts.some((x) => x.points !== x.max)) {
      bad++;
      if (bad <= 3) console.log(`  ${level} seed ${seed}: ${r.score}${r.flagged ? " flagged" : ""}${r.legal ? "" : " illegal"}`);
    }
  }
  ok(bad === 0, `${level}: ${all.length - bad} of ${all.length} dealt seeds reach 200 with every part full through the server's grade`);
  console.log(`  ${level}: ${all.length - bad}/${all.length} dealt seeds at 200, best runs ${(Math.min(...times) / 60).toFixed(1)} to ${(Math.max(...times) / 60).toFixed(1)} s`);
  const idle = phoneAnswer(p, level, puzzle, []);
  // Two of the level's mountains; the deal itself measured them all (downhill-race-deal.ts --measure).
  const cuts = [all[0]!, all[all.length >> 1]!].map((seed) => worstSaving(level, seed, bestTrail(level, seed, rev), 3, rev));
  ok(cuts.every((c) => c.s < DR_MISS_TICKS), `${level}: no gate missed on purpose pays for its two seconds (${cuts.map((c) => `${(c.s / 60).toFixed(2)} s`).join(", ")} saved at the most)`);
  ok((gradeAnswer(puzzle, idle.raw, 0) as any).score === 0, `${level}: an untouched run scores 0`);
  ok((gradeAnswer(puzzle, idle.raw.replace(/^(\d+)\|\d+\|/, "$1|200|"), 0) as any).score === 0, `${level}: a claimed 200 changes nothing`);
}
ok(p.spec.rev === p.rev && p.spec.parts.map((x) => `${x.key} ${x.max}`).join() === "core 150,time 50", "the parts are the course 150 and the time 50");
const band = LIVE_BANDS["downhill"] as any;
ok(band?.field === proof.field && band.rev === proof.rev && band.std === proof.spec, "the live band reads the new stamp and spec");
ok((ARCADE_STANDARD as any).downhill?.spec === proof.spec, "the arcade standard's registry holds the new spec");
const help = PUZZLE_INSTRUCTIONS.downhill as any;
ok(/Total 200\.$/.test(help.score) && p.spec.parts.every((x) => help.score.includes(x.label)), `the help names every part and the total: ${help.score}`);
for (const level of ["easy", "hard", "expert"] as const) if (rev === 6) ok(JSON.stringify((GAME_LEVELS as any).downhill?.levels?.[level]?.settings) === JSON.stringify(p.levels![level]), `gameLevels mirrors the sim's ${level} settings`);
if (!only || only === "normal") p.rules(ok);
console.log(`${failed ? "FAIL" : "PASS"} downhill-race-check: ${checks - failed}/${checks} checks`);
if (failed) process.exit(1);
