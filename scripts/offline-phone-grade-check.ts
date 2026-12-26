/**
 * offline-phone-grade-check (24 Dec 2026; docs/offline-practice.md "The phone's own score"): the phone's marking of an
 * offline round equals the server's, for every game the switch covers (src/config/offlineScoresConfig.ts).
 *
 *   1. The switch is off by default, and its games are exactly offline games, each once.
 *   2. The phone's marking code (phoneGradePlugin.ts, the bundle the app ships) takes in only the marking rules it lists;
 *      every other server-only file (word lists, answer banks, board banks, the database) is a stand-in that throws, and
 *      so is every solver of a puzzle the phone doesn't mark (SOLVERS).
 *   3. For every game: recorded runs on today's stamps, or fresh deals played by the repo's own player kits (whole and
 *      half played, and nothing at all), marked by the phone on the public deal alone and by the server on the whole
 *      deal: the same score, verdict, answer, time and breakdown. At least one of each game's rounds scores.
 *   4. A sealed game's hidden fields are never read; a stand-in that is read gives no result.
 *   5. What a queued run sends holds the deal, the seal, the inputs and the time left, and no score or phone result.
 *
 *   bun scripts/offline-phone-grade-check.ts
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { OFFLINE_SCORED_TYPES, OFFLINE_SCORES_ON, OPEN_DEAL_TYPES, SEALED_DEAL_TYPES, phoneScores } from "../src/config/offlineScoresConfig";
import { isPlayable, puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { dealOne, gradeAnswer } from "../src/lib/duel/generate.server";
import { practiceTrustedMs } from "../src/lib/duel/practiceReceipt";
import { sealedKeysOf, splitPuzzle } from "../src/lib/duel/secrets";
import { ONLINE_ONLY_TYPES } from "../src/lib/offline/offlineStatus";
import { gradeOnPhone, type Marking } from "../src/lib/offline/phoneGrade";
import { RULES, SOLVERS, phoneGradeBundle } from "../src/lib/offline/phoneGradePlugin";
import { queuedPayload, type QueuedRun } from "../src/lib/offline/queue";
import { goodRounds } from "./offline-good-rounds";
import { SKILLS, makeRng } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";

let passes = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (cond) passes++;
  else failures.push(label);
};

/* 1. The switch. */
ok(!OFFLINE_SCORES_ON && !phoneScores("hover"), "the switch is off by default");
ok([...OPEN_DEAL_TYPES].every((t) => !SEALED_DEAL_TYPES.has(t)), "no game is both open and sealed");
for (const t of OFFLINE_SCORED_TYPES) ok(isPlayable(t) && !ONLINE_ONLY_TYPES.has(t), `${t} is a game that can be played offline`);

/* 2. What the phone's copy holds. */
const bundle = await phoneGradeBundle();
ok(bundle.included.every((f) => RULES.includes(f)), `only the listed rules are included (${bundle.included.filter((f) => !RULES.includes(f)).join(", ")})`);
ok(bundle.left.length > 0 && bundle.left.every((f) => !RULES.includes(f)), "every other server-only file is a stand-in");
ok(["dictionary", "ballTrack", "queens"].every((n) => bundle.left.includes(`lib/duel/${n}.server.ts`)), "the dictionary and the board banks are left out");
ok(!/supabase|SERVICE_ROLE|process\.env/.test(bundle.code), "no database or server settings in it");
for (const name of new Set(Object.values(SOLVERS).flat())) {
  const bodies = [...bundle.code.matchAll(new RegExp(`function ${name}(?:\\$\\d+)?\\([^)]*\\) \\{\\n\\s*(.*)`, "g"))].map((m) => m[1]!);
  ok(bodies.every((b) => b.startsWith(`throw new Error("not on the phone: ${name}")`)), `${name}, which works a puzzle out, is not on the phone`);
  ok(!new RegExp(`import \\{[^}]*\\b${name}\\b`).test(bundle.code), `nor brought in from the app's files (${name})`);
}
const dir = mkdtempSync(join(tmpdir(), "phone-grade-"));
const file = join(dir, "phoneGrade.mjs");
writeFileSync(file, bundle.code);
const marking = (await import(file)) as Marking;
rmSync(dir, { recursive: true, force: true });

/* 3 and 4. Phone against server. */
/** How long the server's replay took: the one figure that is the machine's, not the round's. */
const TIMING = new Set(["replayMs", "diag"]);
const same = (g: { score: number; isCorrect: boolean; correctCount: number | null; errors: number | null; reactionAvgMs: number | null; extra?: Record<string, unknown> | null }, answer: string, ms: number) =>
  JSON.stringify([g.score, g.isCorrect, answer, ms, g.correctCount, g.errors, g.reactionAvgMs, g.extra ? Object.fromEntries(Object.entries(g.extra).filter(([k]) => !TIMING.has(k))) : null]);

let rounds = 0;
for (const type of OFFLINE_SCORED_TYPES) {
  const list = await goodRounds(type);
  const fresh = dealOne(type, { bankSeed: 777 });
  list.push({ puzzle: fresh, answer: "", left: 0 }, { puzzle: fresh, answer: "", left: puzzleTimeLimitMs(fresh) / 2 });
  const wrong: string[] = [];
  let best = 0;
  for (const { puzzle, answer, left } of list) {
    const server = gradeAnswer(structuredClone(puzzle), answer, practiceTrustedMs(puzzle, left, undefined).ms, undefined, undefined);
    const pub = splitPuzzle(structuredClone(puzzle)).pub;
    const phone = gradeOnPhone(marking, pub, answer, left);
    rounds++;
    best = Math.max(best, server.score);
    if (!phone) wrong.push(`no phone result (server ${server.score})`);
    else if (same(phone.result, phone.answer, phone.result.msRemaining) !== same(JSON.parse(JSON.stringify(server)), server.answer, server.storedMs)) wrong.push(`phone ${phone.result.score}, server ${server.score}`);
  }
  ok(wrong.length === 0, `${type}: the phone's result is the server's on ${list.length} rounds (${wrong.slice(0, 3).join("; ")})`);
  ok(best > 0, `${type}: at least one of its rounds scores (best ${best})`);
}

{
  // A sealed game not covered: its marking reads the solution, so the phone gives nothing rather than a guess.
  const sudoku = dealOne("sudoku", { bankSeed: 5 });
  const play = KITS.sudoku!.play(sudoku, makeRng(5), SKILLS.near, puzzleTimeLimitMs(sudoku));
  ok(!phoneScores("sudoku") && sealedKeysOf(sudoku).length > 0, "a puzzle whose marking needs its solution is not covered");
  ok(gradeOnPhone(marking, splitPuzzle(sudoku).pub, play.steps.at(-1)!.answer, 20_000) === null, "marking that reads a hidden field gives no result");
}

/* 5. What is sent. */
{
  const run = { id: "x", type: "hover", stamp: "s", packSeed: 1, puzzle: { type: "hover" }, sealed: "seal", answer: "a", msRemaining: 1, playedAt: 1, status: "queued", attempts: 0, provisional: 187, player: "p", phone: { provisional: true, score: 187 } } as unknown as QueuedRun;
  const sent = queuedPayload(run);
  ok(JSON.stringify(Object.keys(sent).sort()) === JSON.stringify(["answer", "clientVersion", "msRemaining", "puzzle", "sealed"]), `a queued run sends only the deal, seal, inputs and time (${Object.keys(sent).join(", ")})`);
  ok(!JSON.stringify(sent).includes("187"), "no score is sent");
}

console.log(`offline-phone-grade-check: ${passes} passed, ${failures.length} failed (${OFFLINE_SCORED_TYPES.size} games, ${rounds} rounds, ${bundle.included.length} rule files, ${bundle.left.length} left out)`);
for (const f of failures) console.log(`  FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
