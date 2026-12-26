/** bun scripts/forage-verdict-check.ts */
import assert from "node:assert/strict";
import { dealFor } from "./word-redesign-record";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import { openDealOrThrow, sealDeal } from "../src/lib/duel/practiceSeal.server";
import { roundVerdict, scoreOnlyVerdict } from "../src/lib/duel/resultPresentation";
import { ROUND_SUMMARIES } from "../src/lib/duel/roundSummaries";
import { challengesFor, evaluateChallenge } from "../src/lib/duel/practiceChallenges";
import { standings } from "../src/lib/duel/scoring";
import { momentCard } from "../src/lib/replay/cards";
import { resultColumns } from "../src/lib/round/result";
import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";

// The Word gameplay build (22 Dec 2026): this check proves the stamps before it, so new deals are pinned to them.
pinPreWordPlay(true);

process.env["PRACTICE_SEAL_KEY"] ??= "local-forage-check";
const deal = dealFor("wordhunt", "normal", 1);
assert(deal.type === "wordhunt");
const { forageVerdictRev, ...historical } = deal;
assert.equal(forageVerdictRev, 1);
assert.equal(historical.wordHuntRev, 6);
assert.deepEqual(splitPuzzle(deal).pub, splitPuzzle(historical).pub);

const traces = [
  "ABSCESS:24-25-18-19-14-20-27",
  "UNBUCKLE:23-17-11-4-5-10-9-14",
  "SPELLERS:20-15-14-9-16-21-28-27",
  "LUCKLESS:9-4-5-10-16-21-20-27",
  "BUCKLERS:11-4-5-10-16-21-28-27",
  "ABRASIVE:31-25-30-24-18-12-6-1",
  "LIRE:34-35-28-21",
  "BANS:25-31-32-27",
  "IRON:35-29-22-17",
  "APEX:8-15-21-26",
  "COEVAL:19-13-7-2-3-9",
  "LESSORS:16-21-20-27-22-28-33",
  "UNBUCKLES:23-17-11-4-5-10-9-14-20",
  "ABRASIVES:31-25-30-24-18-12-6-1-0",
];
const full = traces.join(",");
const longer = [...traces];
for (const { word, path } of deal.words!) {
  if (!longer.some(entry => entry.startsWith(word + ":"))) longer.unshift(word + ":" + path.join("-"));
  if (longer.length === 29) break;
}
const par = longer.join(",");
const misses = ",!0-1-2-3".repeat(100);
const receipt = { phase: "puzzle" as const, phaseStartedAt: new Date(0).toISOString(), nowMs: puzzleTimeLimitMs(deal) };

for (const puzzle of [historical, deal]) {
  const { pub, priv } = splitPuzzle(puzzle);
  const opened = await openDealOrThrow(await sealDeal(pub, priv), pub);
  const practice = mergePuzzle(opened.pub, opened.priv);
  const stamped: boolean = puzzle === deal;
  const check = (raw: string, success: boolean) => {
    const grade = gradeRoomAnswer(puzzle, receipt, raw, 0).graded;
    const old = gradeAnswer(historical, raw, 0);
    assert.equal(grade.isCorrect, success);
    assert.deepEqual(grade, { ...old, isCorrect: success });
    assert.deepEqual(gradeAnswer(practice, raw, 0), grade);
    const saved = JSON.parse(JSON.stringify(resultColumns(grade)));
    assert.equal(saved.is_correct, success);
    assert.equal(saved.score, old.score);
    return saved;
  };
  const max = check(full, stamped);
  assert.deepEqual([max.score, max.extra.lit, max.extra.points, max.extra.par, max.extra.value], [200, 36, 99, 192, 210]);
  const row = { ...max, player_slot: 1, round_number: 1 };
  const player = {
    id: "seat", duel_id: "room", player_slot: 1, display_name: "Player", user_id: "user",
    ready_round: 1, intro_ready_round: 1, muted_by_host: false, last_reaction_at: null,
    last_seen_at: receipt.phaseStartedAt, status: "active" as const, joined_at: receipt.phaseStartedAt,
  };
  const standing = standings([player], [row], 1)[0]!;
  assert.equal(standing.total, 200);
  assert.equal(roundVerdict(standing, scoreOnlyVerdict(puzzle.type)), stamped ? "correct" : "partial");
  assert.match(ROUND_SUMMARIES.wordhunt(row, puzzle).summary, /200, 14 words/);
  assert.match(momentCard(puzzle, max.answer, max.extra)!.detail, /14 words/);
  const challenges = challengesFor("wordhunt");
  assert.equal(challenges.length, 4);
  for (const challenge of challenges) {
    const run = { score: max.score, extra: max.extra };
    assert.deepEqual(evaluateChallenge(challenge, { ...run, isCorrect: false }), evaluateChallenge(challenge, { ...run, isCorrect: true }));
  }
  assert.deepEqual(max.extra.paths, traces.map(entry => entry.split(":")[1]!.split("-").map(Number)));
  assert.deepEqual(check(full + "," + full, stamped), max);
  const extended = check(par, true);
  assert.deepEqual([extended.score, extended.correct_count, extended.extra.points], [200, 29, 192]);
  assert(check(full + misses, false).score < 200);
  assert(check(par + misses, true).score < 200);
  const cover = check(traces.slice(-8).join(","), false);
  assert.deepEqual([cover.score, cover.extra.lit], [112, 36]);
  assert(check(traces.slice(1).join(","), false).score < 200);
  assert(check(traces[0]!, false).extra.lit < 36);
  assert.equal(check("ABSCESS:24-24-24", false).score, 0);
  assert.equal(check("", false).score, 0);
  console.log({ stamped, max: max.is_correct, par: extended.is_correct, coverageOnly: cover.is_correct });
}
