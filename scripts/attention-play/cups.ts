/** Three Cups cupsRev 2 (docs/gameplay/games/cups.md): every shuffle played, swaps an eye can follow, honest fakes, and 200 on every deal. */
import { CUPS_MAX_STEP, CUPS_REV_PLAY, cupsFakeReach, cupsHardestMiss, cupsPlay, cupsSlowed } from "../../src/lib/duel/attentionPlay/threeCups";
import { CUPS_PICK_MS, CUPS_RESULT_MS, cupsAnswerOf, cupsLimitFor, cupsOpenMs, cupsPoses, cupsShuffleMs, cupsTimeLimitMs, encodeCupsLog, replayCups, CUPS_INTRO_MS, type CupsPick, type CupsPuzzleData, type CupsRound } from "../../src/lib/duel/cups";
import { puzzlePrepMs } from "../../src/lib/duel/catalogue";
import { TIME_CLAIM_TOLERANCE_MS } from "../../src/lib/duel/grade";
import { practiceReceiptMsRemaining, practiceTrustedMs } from "../../src/lib/duel/practiceReceipt";
import { gradeRoomAnswer } from "../../src/lib/duel/roomGrade.server";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

/** The page's table: swaps first and last, the shuffle (from 1) the 4th and 5th cups join, fakes, right picks to finish, seconds. */
const WANT = { easy: [2, 6, 7, 99, 1, 10, 115], normal: [3, 9, 5, 9, 3, 10, 120], hard: [4, 10, 4, 8, 4, 10, 120], expert: [5, 11, 3, 7, 6, 11, 120] } as const;

/** A run deciding each shuffle after `ms`: "right", "wrong" or "late" (no pick) by shuffle. */
function run(p: CupsPuzzleData, ms: number, how: (i: number) => "right" | "wrong" | "late" = () => "right"): CupsPick[] {
  const picks: CupsPick[] = [];
  let start = CUPS_INTRO_MS;
  p.rounds.forEach((round, i) => {
    const open = cupsOpenMs(start, round);
    const right = cupsAnswerOf(round);
    if (how(i) === "late") {
      start = open + CUPS_PICK_MS + CUPS_RESULT_MS;
      return;
    }
    picks.push({ slot: how(i) === "right" ? right : (right + 1) % round.cups, t: open + ms });
    start = open + ms + CUPS_RESULT_MS;
  });
  return picks;
}

/** The furthest any cup goes between two frames at `fps`, over every frame phase tried. */
function furthestStep(round: CupsRound, fps: number): number {
  const dt = 1000 / fps;
  let far = 0;
  for (const phase of [0, 0.25, 0.5, 0.75]) {
    let before = cupsPoses(round, 0);
    for (let t = phase * dt; t <= cupsShuffleMs(round) + dt; t += dt) {
      const now = cupsPoses(round, t);
      now.forEach((q, c) => (far = Math.max(far, Math.abs(q.slot - before[c]!.slot))));
      before = now;
    }
  }
  return far;
}

/**
 * closeRev 1 (24 Dec 2026): the same log sent at the same moment settles the same in a room, however long it took to
 * arrive within the network allowance, and in Practice with a receipt or without one; proved a millisecond each side of the last window's close.
 */
function checkLastClose(p: CupsPuzzleData, tag: string, fail: Fail) {
  const limit = cupsTimeLimitMs(p);
  const everywhere = (puzzle: CupsPuzzleData, log: string, sentAt: number) => {
    const ms = limit - sentAt;
    const start = 1_000_000;
    const at = (lag: number) => start + puzzlePrepMs(puzzle as never) + sentAt + lag;
    const room = (lag: number) => gradeRoomAnswer(puzzle as never, { phase: "puzzle", phaseStartedAt: new Date(start).toISOString(), nowMs: at(lag) }, log, ms).graded;
    const practice = (lag: number) => {
      const received = practiceReceiptMsRemaining(puzzle as never, { dealtAt: start - 9_000, startAt: start, nowMs: at(lag) });
      return gradeAnswer(puzzle, log, practiceTrustedMs(puzzle as never, ms, received).ms, undefined, received);
    };
    // Past the network allowance both hold the claim to the server's own receipt: still the same as each other.
    if (norm(room(4_000)) !== norm(practice(4_000))) fail(`${tag}: a log ${sentAt} ms in, 4 s on its way, grades differently in a room and in Practice`);
    return [gradeAnswer(puzzle, log, ms), ...[0, 80, 1_200, TIME_CLAIM_TOLERANCE_MS].flatMap((lag) => [room(lag), practice(lag)])];
  };
  const missed = (g: { extra?: unknown }) => extraOf(g as never)["missed"];
  const one = (all: ReturnType<typeof everywhere>, what: string) => {
    if (new Set(all.map(norm)).size !== 1) fail(`${tag}: ${what} grades differently by path or delay (${all.map((g) => `${g.score}/${String(missed(g))}`).join(" ")})`);
    return all[0]!;
  };
  // Nothing picked: the last window closes at `close`, and a claim is allowed TIME_CLAIM_TOLERANCE_MS.
  const close = replayCups(p, []).endMs!;
  const edge = close - TIME_CLAIM_TOLERANCE_MS;
  const [before, on] = [one(everywhere(p, "", edge - 1), "an empty log 1 ms before the last close"), one(everywhere(p, "", edge), "an empty log at the last close")];
  if (missed(before) !== 11 || missed(on) !== 12 || before.score !== 0 || on.score !== 0) fail(`${tag}: an empty log misses ${String(missed(before))} before the last close and ${String(missed(on))} at it`);
  if (missed(one(everywhere(p, "", limit), "an empty log at the buzzer")) !== 12) fail(`${tag}: an empty log at the buzzer misses other than 12`);
  // Eleven right and the last window left to close: sent as the phone sends it, at the close, it is a finish everywhere.
  const eleven = run(p, 800, (k) => (k === 11 ? "late" : "right"));
  const shut = replayCups(p, eleven).endMs!;
  const done = one(everywhere(p, encodeCupsLog(eleven), shut), "eleven right and a missed last");
  if (!done.isCorrect || missed(done) !== 1) fail(`${tag}: eleven right and a missed last is no finish (${done.score})`);
  // A last pick is kept to the millisecond it was made, whatever the time left says.
  const twelve = run(p, 800);
  if (one(everywhere(p, encodeCupsLog(twelve), twelve[11]!.t), "twelve right").score !== 200) fail(`${tag}: twelve right, sent on the last pick, is not 200`);
  // A round stored before closeRev keeps its own rule: Practice walks to the round's end.
  const older: CupsPuzzleData = { ...p, play: { fullPickMs: p.play!.fullPickMs } };
  if (missed(gradeAnswer(older, "", limit - edge + 1)) !== 12) fail(`${tag}: a round with no closeRev grades differently from before`);
}

export function checkCups(fail: Fail): string {
  // A fake: a real swap's own motion at first, never past half way, then all the way back.
  const real: CupsRound = { cups: 3, start: 0, swapMs: 1_000, moves: [[0, 1, 0]] };
  const fake: CupsRound = { ...real, moves: [[0, 1, 2]] };
  for (let ms = 0; ms <= 340; ms += 10) if (norm(cupsPoses(real, ms)) !== norm(cupsPoses(fake, ms))) fail(`cups: a fake gives itself away ${ms} thousandths in`);
  let high = 0;
  for (let k = 0; k <= 1_000; k++) {
    const r = cupsFakeReach(k / 1_000);
    if (r < -1e-9 || r >= 0.5 || (k > 550 && r > cupsFakeReach((k - 1) / 1_000) + 1e-9)) fail(`cups: a fake is ${r.toFixed(3)} of the way at ${k}`);
    if (k && Math.abs(r - cupsFakeReach((k - 1) / 1_000)) > 0.0025) fail(`cups: a fake jumps at ${k}`);
    high = Math.max(high, r);
  }
  if (high < 0.38 || Math.abs(cupsFakeReach(1)) > 1e-9) fail(`cups: a fake reaches ${high.toFixed(2)} and ends at ${cupsFakeReach(1)}`);

  let deals = 0;
  let step30 = 0;
  let step60 = 0;
  for (const level of LEVELS) {
    const [first, last, fourth, fifth, fakes, need, secs] = WANT[level];
    for (let i = 0; i < dealsPerLevel(40, 400); i++) {
      const seed = 7_301 + i * 43;
      const p = dealAt("cups", level, seed) as CupsPuzzleData;
      const tag = `cups ${level} seed ${seed}`;
      deals++;
      const limit = cupsTimeLimitMs(p);
      if (p.cupsRev !== CUPS_REV_PLAY || !cupsPlay(p)) { fail(`${tag}: rev ${p.cupsRev}`); continue; }
      if (p.rounds.length !== 12 || 12 - p.allowedErrors !== need || limit !== secs * 1000 || cupsLimitFor(p.rounds) > limit) fail(`${tag}: ${p.rounds.length} shuffles, ${limit} ms, slowest ${cupsLimitFor(p.rounds)}`);
      if (i < 12) checkLastClose(p, tag, fail);
      const swaps = (r: CupsRound) => r.moves.filter((m) => !m[2]).length;
      if (swaps(p.rounds[0]!) !== first || swaps(p.rounds[11]!) !== last || p.rounds.flatMap((r) => r.moves).filter((m) => m[2] === 2).length !== fakes || p.rounds.some((r) => r.moves.some((m) => m[2] === 1))) fail(`${tag}: ${swaps(p.rounds[0]!)} to ${swaps(p.rounds[11]!)} swaps`);
      if (p.rounds.some((r, k) => r.cups !== (k + 1 >= fifth ? 5 : k + 1 >= fourth ? 4 : 3))) fail(`${tag}: cups ${p.rounds.map((r) => r.cups)}`);
      if (norm(dealAt("cups", level, seed)) !== norm(p) || norm(splitPuzzle(p).pub) !== norm(p)) fail(`${tag}: not the same shuffles twice`);
      p.rounds.forEach((r, k) => {
        if (r.moves.some((m, j) => j > 0 && m[0] === r.moves[j - 1]![0] && m[1] === r.moves[j - 1]![1])) fail(`${tag}: shuffle ${k + 1} moves one pair twice running`);
        if (i < 12) {
          const s30 = furthestStep(r, 30);
          step30 = Math.max(step30, s30);
          step60 = Math.max(step60, furthestStep(r, 60));
          if (s30 > CUPS_MAX_STEP + 1e-9) fail(`${tag}: a cup jumps ${s30.toFixed(2)} slots in a frame of shuffle ${k + 1}`);
        }
        // Drawn, normally and slowed, the charge's cup stops where the answer says.
        for (const x of [r, cupsSlowed(r)]) if (Math.round(cupsPoses(x, cupsShuffleMs(x) + 1)[x.start]!.slot) !== cupsAnswerOf(r)) fail(`${tag}: the picture and the answer disagree`);
      });

      const grade = (picks: CupsPick[]) => gradeAnswer(p, encodeCupsLog(picks), 0);
      const best = grade(run(p, 800));
      if (best.score !== 200 || !best.isCorrect) fail(`${tag}: every pick right in 0.8 s scores ${best.score}`);
      // Deciding time only: how long the shuffles run is never in it. Halfway from 0.8 s to 5 s is half the speed.
      if (grade(run(p, 2_900)).score !== 185 || grade(run(p, 5_000)).score !== 170) fail(`${tag}: slower picks score ${grade(run(p, 2_900)).score} and ${grade(run(p, 5_000)).score}`);
      // Misses: 8 each while it is still a finish; every shuffle is played whatever is missed.
      for (let n = 1; n <= p.allowedErrors; n++) if (grade(run(p, 100, (k) => (k < n ? "wrong" : "right"))).score !== 200 - 8 * n) fail(`${tag}: ${n} wrong picks score ${grade(run(p, 100, (k) => (k < n ? "wrong" : "right"))).score}`);
      const early = grade(run(p, 500, (k) => (k < 4 ? "wrong" : "right")));
      if (early.isCorrect || early.score !== Math.round((130 * 4) / 12) || extraOf(early)["played"] !== 12) fail(`${tag}: four early misses end the run or score ${early.score}`);
      const late = grade(run(p, 500, (k) => (k % 3 === 0 ? "late" : "right")));
      if (late.isCorrect || late.score !== Math.round((130 * 8) / 12) || extraOf(late)["missed"] !== 4) fail(`${tag}: four late picks score ${late.score}`);
      if (grade(run(p, 500, () => "wrong")).score !== 0 || grade([]).score !== 0) fail(`${tag}: nothing right scores`);
      // Nothing before the cups stop is a pick.
      const clean = run(p, 800);
      const jumpy = clean.flatMap((x) => [{ slot: (x.slot + 1) % 3, t: x.t - 801 }, x]);
      if (grade(jumpy).score !== 200) fail(`${tag}: taps before the stop count (${grade(jumpy).score})`);
      const facts = extraOf(grade(run(p, 500, (k) => (k === 2 || k === 7 ? "wrong" : "right"))))["picks"] as { pick: number | null; answer: number }[];
      if (cupsHardestMiss(facts) !== 7 || cupsHardestMiss(extraOf(best)["picks"] as typeof facts) !== null) fail(`${tag}: the hardest miss is shuffle ${cupsHardestMiss(facts)}`);
    }
  }
  return `cups: ${deals} deals reach 200 with every shuffle played; the furthest a cup moves in a frame is ${step30.toFixed(2)} slots at 30 fps, ${step60.toFixed(2)} at 60`;
}
