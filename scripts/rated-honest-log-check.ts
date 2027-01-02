/**
 * rated-honest-log-check (Joe, 25 Dec 2026): an honest game log is never treated as broken in a rated match. Under the
 * broken-log rule (src/lib/duel/brokenLog.ts) a log the server's replay flags scores its player 0, so an honest one that
 * was flagged would cost them the game.
 *
 * For every game a rated match can deal whose answer the server can flag, on deals made as a rated room makes them and
 * graded by the room's own grader (gradeRoomAnswer), an honest log keeps its score, is never flagged and never 0 for it:
 *  - a run played to its end, by a busy player, a slow one and one who touches nothing, and the stored good runs of
 *    today's games played again (scripts/fixtures/replay-runs.json, read only);
 *  - the draft a time-out sends, cut at the first ticks, on, before and after a checkpoint and anywhere in the run;
 *  - received at once, late in the round and in the reveal phase;
 *  - no run at all (the game never started on the phone): 0, not flagged, and never kept as an opponent's run.
 * Each game's log is encoded by the encoder, checkpoint and interval its own stage uses (scripts/honest-logs.ts), and
 * the check fails when a dealt game that can be flagged has no row there or its stage no longer uses them.
 *
 *   bun scripts/rated-honest-log-check.ts [types…] [--part=k/n]
 */
import { readFileSync } from "node:fs";

import { gradedNoRun, puzzleUsesLogRev, scoredZeroForLog, stampLogRev } from "../src/lib/duel/brokenLog";
import { dealtSignature } from "../src/lib/duel/dealSignature";
import { isDealt, puzzleRunMs, puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { buildRoomPuzzles } from "../src/lib/duel/generate.server";
import { ANSWER_MAX } from "../src/lib/duel/inputLimits";
import { stampPlaceRev } from "../src/lib/duel/placeRule";
import { PUZZLE_TYPES } from "../src/lib/duel/registry";
import { gradeRoomAnswer, type RoomReceipt } from "../src/lib/duel/roomGrade.server";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { gameVersionOf } from "../src/lib/rated/matchmaking";
import { gradeFlagged } from "../src/lib/rated/practiceDeals.server";
import { followSourceFor } from "../src/lib/replay/steppers";
import { honestRun, PHONE_LOGS, randomPlayer, samePlayer, type Player } from "./honest-logs";

const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith("--"));
const [K, N] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const DEALS = 2;
/** Inputs in 1,000 ticks: nothing, one every few seconds, several a second. */
const RATES = [0, 8, 90] as const;

let checks = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): boolean {
  checks++;
  if (!ok) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
  return ok;
}
// The graders log every disagreement they meet; the ones this check makes on purpose are judged below.
console.warn = () => {};
console.info = () => {};
console.error = () => {};

function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}

const deal = (type: PuzzleType, n: number): PuzzleData =>
  stampLogRev(stampPlaceRev(buildRoomPuzzles({ seed: 25_122_026 + 7_919 * n, roundOrder: [type], recent: [], recentBankKeys: new Set() }).puzzles[0]!));

const T0 = Date.parse("2026-12-25T12:00:00Z");
/** The answer reached the server this long into the puzzle phase, or in the reveal phase (null). */
const receipt = (intoMs: number | null): RoomReceipt =>
  intoMs === null
    ? { phase: "reveal", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + 900 }
    : { phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + intoMs };
const grade = (p: PuzzleData, answer: string, at: RoomReceipt) => gradeRoomAnswer(p, at, answer, 0).graded;
const flagged = (extra: unknown) => (extra as { flagged?: unknown } | null)?.flagged === true;

// Every dealt game, on Ranked's roster or not (rankedRoster.ts, 1 Jan 2027): a match dealt before it, and a tournament's, hold the others.
const dealt = PUZZLE_TYPES.filter((t) => isDealt(t) && (!only.length || only.includes(t)));
/** Whether the server can flag an answer to this game at all: a log that claims points it never made. */
const canFlag = (p: PuzzleData) => {
  const seed = (p as unknown as { seed?: number }).seed ?? 1;
  const g = grade(p, `${seed}|199|1:9:9:9:9:9|5|`, receipt(null));
  return flagged(g.extra) && check(g.score === 0 && scoredZeroForLog(g.extra), `${p.type}: a log that claims points it never made scores 0 (${g.score})`);
};
const games = dealt.filter((t) => canFlag(deal(t, 0)));
const without = games.filter((t) => !PHONE_LOGS[t]);
check(without.length === 0, `every dealt game the server can flag has its phone's log here (missing: ${without.join(", ") || "none"})`);
check(only.length > 0 || games.length >= 45, `the games the server can flag are found (${games.length})`);
for (const t of games) {
  const row = PHONE_LOGS[t];
  if (!row) continue;
  const src = readFileSync(`src/puzzles/${row.stage}.tsx`, "utf8");
  const absent = row.names.filter((n) => !new RegExp(`\\b${n}\\b`).test(src.replace(/import[\s\S]*?from "[^"]+";/g, "")));
  check(absent.length === 0, `${t}: its stage still encodes its log with ${row.names.join(", ")} (not used: ${absent.join(", ") || "none"})`);
}

const stored = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: PuzzleType; puzzle: PuzzleData; answer: string }[] }).runs;
let logs = 0;
let good = 0;
const mine = games.filter((t, i) => PHONE_LOGS[t] && i % N === K - 1);
for (const type of mine) {
  const started = performance.now();
  let bad = 0;
  let sent = 0;
  let best = 0;
  let why = "";
  const rand = mulberry(type.length + type.charCodeAt(0) * 31 + type.charCodeAt(1) * 977);
  const { interval } = PHONE_LOGS[type]!;
  /** One run and every log of it, each graded as it could reach the server. */
  const play = (p: PuzzleData, player: Player, label: string) => {
    if (!puzzleUsesLogRev(p)) throw new Error("a deal without the stamp");
    const ticks = followSourceFor(p)!.game.runTicks;
    const [limit, late] = [puzzleTimeLimitMs(p), (puzzleRunMs(p) ?? puzzleTimeLimitMs(p)) + 400];
    const c = interval * (1 + rand(6));
    for (const log of honestRun(p, player, [0, 1, c - 1, c, c + 1, 1 + rand(ticks), 1 + rand(ticks)])) {
      sent++;
      const short = log.answer.length <= ANSWER_MAX;
      for (const at of log.ended ? [receipt(Math.min(limit, late)), receipt(null)] : [receipt(null)]) {
        const g = grade(p, log.answer, at);
        best = Math.max(best, g.score);
        if (short && !flagged(g.extra) && g.score === log.score) continue;
        bad++;
        why ||= `${label}, ${log.ended ? "ended" : "cut"} at tick ${log.tick}: ${log.score} on the phone, ${g.score} graded${flagged(g.extra) ? `, flagged (${(g.extra as { reason?: string }).reason ?? "desync"})` : ""}${short ? "" : `, ${log.answer.length} characters`}`;
      }
    }
  };
  for (let n = 0; n < DEALS; n++) {
    const p = deal(type, n);
    for (const rate of RATES) play(p, randomPlayer(p, rate, rand), `${rate} inputs in 1,000 ticks`);
    // The game never started on the phone: no answer, or an answer with no run in it.
    const seed = (p as unknown as { seed: number }).seed;
    for (const answer of ["", `${seed}|0||0|`, `${seed}|0|||`]) {
      const g = grade(p, answer, receipt(null));
      check(g.score === 0 && !flagged(g.extra) && !scoredZeroForLog(g.extra), `${type}: ${answer ? "an answer with no run in it" : "no answer"} scores 0 and is not flagged (${g.score})`);
      check(!gradedNoRun(g.extra) || gradeFlagged(g.extra), `${type}: it is never an opponent's run`);
    }
  }
  for (const r of stored.filter((x) => x.type === type && gameVersionOf(x.puzzle) === dealtSignature(type))) {
    const p = stampLogRev(stampPlaceRev(r.puzzle));
    play(p, samePlayer(p, r.answer), "a stored run played again");
  }
  if (best >= 60) good++;
  logs += sent;
  check(bad === 0, `${type}: every honest log keeps its score and is never flagged (${bad} of ${sent} not: ${why})`);
  console.log(`${bad ? "    " : "ok  "}${type.padEnd(12)} ${sent} honest logs, best ${best}, ${((performance.now() - started) / 1000).toFixed(1)} s`);
}

check(only.length > 0 || good >= mine.length * 0.6, `most games' honest logs hold a good run too (${good} of ${mine.length} at 60 or more)`);
if (failures.length) {
  console.log(`FAIL: ${failures.length} of ${checks} checks`);
  process.exit(1);
}
console.log(`PASS: ${logs} honest logs of ${mine.length} games keep their scores${N > 1 ? ` (part ${K}/${N})` : ""} (${checks} checks)`);
process.exit(0);
