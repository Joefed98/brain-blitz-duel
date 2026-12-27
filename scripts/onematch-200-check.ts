/**
 * One Match (Dec 2026, oneMatchRev 1): every dealt deal reaches 200 through the server's own path, at every level.
 *
 * Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level: the stored puzzle); its public half
 * (secrets.ts `splitPuzzle`) is what the phone gets. The winning bomb of each board is worked out from the public boards alone (onematchDeal.ts `omWin`).
 * That log, played as a phone plays it on the PUBLIC half (scripts/onematch-run.ts) and sent with its checkpoints, is graded by
 * `gradeAnswer` (the server's single entry): it must score 200 and count as a win. Then: no input scores 0, a claimed 200 on an
 * idle log is not believed, a slow match and a wrong bomb each cost what they should, and a log with an event out of range is refused.
 *
 *   bun scripts/onematch-200-check.ts                  40 room seeds a level
 *   CHECKS_FULL=1 bun scripts/onematch-200-check.ts    250 room seeds a level
 */
import { ONE_MATCH_LEVEL_SPECS, ONE_MATCH_LEVELS, ONE_MATCH_REV } from "../src/lib/arcade/onematch";
import { omBankBoard, omBoardFault } from "../src/lib/arcade/onematchDeal";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { decodeOneMatchRun, encodeOneMatchRun, type OneMatchPuzzleData } from "../src/lib/duel/onematch";
import { ONE_MATCH_BANK } from "../src/lib/duel/onematchBank.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { oneMatchLog, oneMatchPhoneRun, oneMatchWorst } from "./onematch-run";

const SEEDS = process.env["CHECKS_FULL"] === "1" ? 250 : 40;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const LEFT = 500;
const deal = (roomSeed: number, level: (typeof ONE_MATCH_LEVELS)[number]) => generatePuzzle("onematch", { bankSeed: roomSeed, ...(level !== "normal" ? { level } : {}) }) as OneMatchPuzzleData;

for (const level of ONE_MATCH_LEVELS) {
  let at200 = 0;
  for (let i = 0; i < SEEDS; i++) {
    const roomSeed = 0x4d61 + i * 7919;
    const at = `${level} ${roomSeed}`;
    const stored = deal(roomSeed, level);
    const pub = splitPuzzle(stored as PuzzleData).pub as unknown as OneMatchPuzzleData;
    ok(stored.type === "onematch" && stored.oneMatchRev === ONE_MATCH_REV, `${at}: dealt on oneMatchRev ${ONE_MATCH_REV}`);
    ok((stored.level ?? "normal") === level && (level !== "normal" || !("level" in stored)), `${at}: dealt at its level (a Normal deal carries none)`);
    ok(JSON.stringify(pub.boards) === JSON.stringify(stored.boards), `${at}: the phone gets every board`);
    if (i < 4) ok(JSON.stringify(deal(roomSeed, level)) === JSON.stringify(stored), `${at}: the same room seed deals the same round`);
    stored.boards.forEach((board, n) => {
      const fault = omBoardFault(board, ONE_MATCH_LEVEL_SPECS[level], n);
      ok(fault === null, `${at}: board ${n + 1} keeps its level's rules (${fault})`);
    });
    const run = oneMatchPhoneRun(pub, oneMatchLog(pub));
    const g = gradeAnswer(stored as PuzzleData, run.answer, LEFT);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `${at}: the winning log scores 200 through gradeAnswer (got ${g.score}, ${JSON.stringify(g.extra)})`);
    const idle = oneMatchPhoneRun(pub, []);
    ok(gradeAnswer(stored as PuzzleData, idle.answer, LEFT).score === 0, `${at}: no input scores 0`);
    const d = decodeOneMatchRun(idle.answer);
    ok(d !== null && gradeAnswer(stored as PuzzleData, encodeOneMatchRun({ ...d, claimedScore: 200 }), LEFT).score === 0, `${at}: a claimed 200 on an idle log is not believed`);
    if (i < 6) {
      // Lit with a quarter of the match left: the lot, but not all of Match left.
      const slow = gradeAnswer(stored as PuzzleData, oneMatchPhoneRun(pub, oneMatchLog(pub, 760)).answer, LEFT);
      ok(slow.score >= 160 && slow.score < 200 && slow.isCorrect, `${at}: the lot, lit late, is below 200 and still a win (got ${slow.score})`);
      const poor = gradeAnswer(stored as PuzzleData, oneMatchPhoneRun(pub, oneMatchLog(pub, 20, oneMatchWorst)).answer, LEFT);
      ok(poor.score > 0 && poor.score < 90 && !poor.isCorrect, `${at}: the worst bomb on every board is a poor loss (got ${poor.score})`);
    }
  }
  ok(at200 === SEEDS, `${level}: ${at200}/${SEEDS} room deals reach 200`);
  console.log(`  onematch ${level}: ${at200}/${SEEDS} room deals reach 200 through gradeAnswer`);
}

// Expert is dealt from a bank, so every board it can ever deal is proved, in each of its four mirrored forms.
{
  const spec = ONE_MATCH_LEVEL_SPECS.expert;
  const base = deal(0x0e11, "expert");
  const most = Math.max(...ONE_MATCH_BANK.map((lines) => lines.length));
  let rounds = 0;
  let clear = 0;
  for (let i = 0; i < most; i++)
    for (let mirror = 0; mirror < 4; mirror++) {
      const stored: OneMatchPuzzleData = { ...base, boards: ONE_MATCH_BANK.map((lines) => omBankBoard(lines[i % lines.length]!, spec, mirror)) };
      const g = gradeAnswer(stored as PuzzleData, oneMatchPhoneRun(stored, oneMatchLog(stored)).answer, LEFT);
      rounds++;
      if (g.score === 200 && g.isCorrect && stored.boards.every((b, n) => omBoardFault(b, spec, n) === null)) clear++;
    }
  ok(clear === rounds, `expert: ${clear} of ${rounds} rounds of the bank reach 200`);
  console.log(`  onematch expert: all ${ONE_MATCH_BANK.reduce((n, l) => n + l.length, 0)} boards of the bank in 4 forms each, ${clear}/${rounds} rounds reach 200`);
}

// An event out of range is refused (rejectInvalidInputs): the run earns nothing.
{
  const stored = deal(0x4d61, "normal");
  const bad = oneMatchLog(stored).map((e, i) => (i === 1 ? { ...e, a: 9999 } : e));
  const g = gradeAnswer(stored as PuzzleData, oneMatchPhoneRun(stored, bad).answer, LEFT);
  ok(g.score === 0, `an event out of range is refused (got ${g.score})`);
}

console.log(`${failed ? "FAIL" : "PASS"}: onematch-200-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
