/**
 * Codebreaker's two free rows (codebreakerRev 3, 26 Dec 2026; docs/gameplay/games/codebreaker.md). ~25 s; CHECKS_FULL=1
 * more seeds a level.
 *  1. The deal: both free rows truly marked, different, never the code, on the phone's half (the code is not); the codes
 *     they leave are inside the level's band; clocks no longer than the round had before.
 *  2. They say nothing beyond their marks: the second row splits what the first leaves about as evenly as a row can,
 *     and over many seeds the code is anywhere in the list of codes left, not at one end of it.
 *  3. For EVERY code a deal leaves possible, a line of play that sees only the marks cracks it within the target; the
 *     deal's own code scores 200 through gradeAnswer, as a room's receipt and as a practice round.
 *  4. The edges: a free row or a repeat is dropped, the tries points, the unfinished credit from both free rows, the
 *     buzzer; an untouched round scores 0.
 *  5. The words: the help, the intro and the level lines state the deal's own numbers.
 */
import { checkCodebreakerMoves, codebreakerMarks, encodeCodebreakerLog, type CodebreakerPuzzleData } from "../src/lib/duel/codebreaker";
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data"; // the page describes today's game
import { CODEBREAKER_LEVELS } from "../src/lib/duel/codebreakerLevels";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { shownTimeLimitMs } from "../src/lib/duel/catalogue";
import { CODEBREAKER_PACE_LEVELS } from "../src/lib/duel/puzzlesB/codebreakerLevels";
import { CODEBREAKER_PROBES_LEVELS } from "../src/lib/duel/puzzlesB/codebreaker";
import { dealCodebreakerProbes } from "../src/lib/duel/puzzlesB/codebreaker.server";
import { allCodes, codesFitting, packCode, playLine, splitOf, unpackCode } from "../src/lib/duel/puzzlesB/codebreakerSolve.server";
import { gameSeconds } from "../src/components/games/gameMeta";
import { levelAbout } from "../src/lib/levels/levelAbout";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, publicHalf, roomSeeds } from "./logic-agreed-b-kit";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const SEEDS = { easy: 300, normal: 200, hard: 60, expert: 16 } as const;

for (const level of LEVELS) {
  const L = CODEBREAKER_PROBES_LEVELS[level];
  const was = CODEBREAKER_LEVELS[level];
  ok(L.timeLimitMs < was.timeLimitMs && L.fullByMs <= was.fullByMs && L.fullByMs < L.timeLimitMs, `${level}: a shorter clock`);
  ok(L.par < L.tries && L.tries < was.tries, `${level}: fewer tries, the target below them`);
  const all = allCodes(L);
  const seeds = roomSeeds(SEEDS[level] * (FULL ? 5 : 1));
  let top = 0;
  let codes = 0;
  let worst = 0;
  let luck = 0;
  let place = 0;
  let evenOff = 0;
  let least = Infinity;
  let most = 0;
  const distinct = new Set<string>();
  for (const [n, seed] of seeds.entries()) {
    const at = `${level} seed ${seed}`;
    const p = deal<CodebreakerPuzzleData>("codebreaker", level, seed);
    if (n < 3) dealBasics("codebreaker", level, seed, ["code"]);
    distinct.add(JSON.stringify([p.code, p.probe, p.probe2]));
    const pub = publicHalf(p);
    const [a, b] = [pub.probe!, pub.probe2!];
    ok(p.codebreakerRev === 3 && (p as { puzzleScoreRev?: number }).puzzleScoreRev === 3 && p.pegs === L.pegs && p.colours === L.colours && p.repeats === L.repeats && p.tries === L.tries && p.par === L.par && p.timeLimitMs === L.timeLimitMs && p.fullByMs === L.fullByMs, `${at}: the stamp and the level's numbers`);
    for (const row of [a, b]) {
      const m = codebreakerMarks(p.code!, row.pegs);
      ok(m.beads === row.beads && m.rings === row.rings && m.beads < p.pegs, `${at}: a free row is truly marked and is not the code`);
    }
    ok(a.pegs.join() !== b.pegs.join(), `${at}: two different free rows`);
    ok(L.repeats || (new Set(a.pegs).size === L.pegs && new Set(b.pegs).size === L.pegs), `${at}: no repeats in a no-repeat row`);

    const first = codesFitting(all, a);
    const left = codesFitting(first, b);
    ok(left.length >= L.left[0] && left.length <= L.left[1], `${at}: ${left.length} codes left after both free rows`);
    least = Math.min(least, left.length);
    most = Math.max(most, left.length);
    luck += 1 / left.length;
    const where = left.indexOf(packCode(p.code!));
    ok(where >= 0, `${at}: the code is one of them`);
    place += where / (left.length - 1);
    // Against every row there is on the small levels, against 300 spread ones on the big ones.
    const rows = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 1300)) === 0);
    const near = first.length > 3000 ? first.filter((_, i) => i % 40 === 0) : first;
    const best = Math.min(...(n < 40 ? Array.from(rows, (r) => splitOf(near, r, L.pegs).even) : [Infinity]));
    if (n < 40) evenOff = Math.max(evenOff, splitOf(near, packCode(b.pegs), L.pegs).even / best);

    const { line, puzzle } = dealCodebreakerProbes(seed, level);
    ok(JSON.stringify([puzzle.probe, puzzle.probe2, puzzle.code]) === JSON.stringify([p.probe, p.probe2, p.code]), `${at}: the room's deal is this one`);
    for (const x of left) {
      const code = unpackCode(x, L.pegs);
      const played = playLine(line, code);
      worst = Math.max(worst, played.length);
      ok(played.length <= L.par && played[played.length - 1]!.join() === code.join(), `${at}: code ${code.join("")} falls in ${played.length} tries (target ${L.par})`);
      codes++;
    }
    const mine = playLine(line, p.code!);
    const log = (list: readonly (readonly number[])[], step = 1000) => encodeCodebreakerLog(list.map((pegs, i) => ({ pegs: [...pegs], t: (i + 1) * step })));
    const end = Math.floor(L.fullByMs / mine.length) * mine.length;
    const answer = log(mine, end / mine.length);
    const room = grade(p, answer, L.timeLimitMs - end, L.timeLimitMs - end);
    const practice = grade(p, answer, L.timeLimitMs - end);
    if (room.score === 200 && room.isCorrect && practice.score === 200) top++;
    else ok(false, `${at}: a marks-only player scores 200 (got ${room.score} and ${practice.score})`);
    if (n >= 4) continue;

    const wrong = [...all].filter((x) => x !== packCode(p.code!) && x !== packCode(a.pegs) && x !== packCode(b.pegs)).filter((_, i, l) => i % Math.max(1, Math.floor(l.length / 23)) === 1).slice(0, L.tries).map((x) => unpackCode(x, L.pegs));
    const again = [a.pegs, wrong[0]!, b.pegs, wrong[0]!, p.code!];
    const g = grade(p, log(again), L.timeLimitMs - 5000);
    ok((g.extra as { crackedOn: number }).crackedOn === 2 && g.score === 200, `${at}: free rows and repeats are dropped, the crack is try 2 (${g.score})`);
    const live = checkCodebreakerMoves(p, log(again), { revealOnLoss: false });
    ok(live.marks.length === 2 && live.cracked, `${at}: the live check agrees`);
    const lost = checkCodebreakerMoves(p, log(wrong), { revealOnLoss: false });
    ok(lost.out && lost.code === undefined, `${at}: every row used in a room, the code stays shut`);
    for (let used = 1; used <= L.tries; used++) {
      const s = grade(p, log([...wrong.slice(0, used - 1), p.code!]), L.timeLimitMs - used * 1000);
      const want = Math.round(20 * Math.min(1, (L.tries - used) / (L.tries - L.par)));
      ok(s.isCorrect && partsOf(s).efficiency === want && s.score === 180 + want, `${at}: cracked on try ${used} scores ${s.score} (want ${180 + want})`);
    }
    const late = grade(p, log([p.code!], L.timeLimitMs), 0);
    ok(late.isCorrect && late.score === 170, `${at}: cracked first try on the buzzer scores ${late.score} (want 170)`);
    ok(!grade(p, log([p.code!], L.timeLimitMs + 1), 0).isCorrect, `${at}: a try after the buzzer is no crack`);
    ok(grade(p, "", 0).score === 0, `${at}: untouched scores 0`);
    let before = 0;
    for (let k = 1; k <= L.tries; k++) {
      const s = grade(p, log(wrong.slice(0, k)), 0);
      let still = left;
      for (const pegs of wrong.slice(0, k)) still = codesFitting(still, { pegs, ...codebreakerMarks(p.code!, pegs) });
      const want = Math.round(130 * (1 - Math.log(still.length) / Math.log(left.length)));
      ok(!s.isCorrect && s.score === want && s.score >= before && s.score <= 130, `${at}: ${k} wrong tries score ${s.score} (want ${want})`);
      ok((s.extra as { codesAtStart: number }).codesAtStart === left.length, `${at}: counted from both free rows`);
      before = s.score;
    }
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  ok(distinct.size > seeds.length * 0.95, `${level}: ${distinct.size} different deals from ${seeds.length} seeds`);
  // A uniform place has mean 0.5 and spread 0.29 (a little more on short lists): five of its own errors either way.
  const mean = place / seeds.length;
  ok(Math.abs(mean - 0.5) < (5 * 0.38) / Math.sqrt(seeds.length), `${level}: the code is anywhere among the codes left (mean place ${mean.toFixed(2)})`);
  // The small levels choose from every row there is, within a tenth of the best; the big ones from 160.
  ok(evenOff < (L.pegs < 5 ? 1.11 : 2), `${level}: the second free row splits what is left almost as evenly as any row (at worst ${evenOff.toFixed(2)} × the best)`);
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200; ${codes} codes, each cracked in at most ${worst} tries (target ${L.par}); ${least} to ${most} codes left; a lucky first try 1 in ${Math.round(seeds.length / luck)}; second row at worst ${evenOff.toFixed(2)} × the best split`);
}

{
  const L = CODEBREAKER_PROBES_LEVELS;
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.codebreaker);
  ok(/Two Free rows are already marked/.test(help) && !/The Free row is/.test(help), "the help says there are two free rows");
  for (const level of LEVELS) ok(help.includes(`${L[level].fullByMs / 1000} s`), `the help gives ${level}'s full-speed time`);
  ok(help.includes("up to 200") || help.includes("200"), "the help's total is 200");
  const older = withDealOptions({ pins: ["prePuzzlesB"] }, () => JSON.stringify(PUZZLE_INSTRUCTIONS.codebreaker));
  ok(older !== help && /The Free row is already marked/.test(older), "pinned to the rules before, the help is the one from then");
  const short = INTRO_SHORT.codebreaker!;
  ok(`${short.goal} ${short.how}`.split(/\s+/).length <= 15, "the intro is at most 15 words");
  for (const level of ["easy", "hard", "expert"] as const) {
    const line = levelAbout("codebreaker", level);
    ok(line.includes(`${CODEBREAKER_PACE_LEVELS[level].pegs} pegs`) && line.includes(`${CODEBREAKER_PACE_LEVELS[level].colours} colours`) && line.includes(`${CODEBREAKER_PACE_LEVELS[level].tries} tries`) && line.includes(`${LEVEL_PACE.codebreaker![level].timeS} s`), `${level}'s line gives its numbers: ${line}`);
  }
  ok(shownTimeLimitMs("codebreaker") === LEVEL_PACE.codebreaker!.normal.timeS * 1000, "the game's page shows Normal's clock");
  for (const level of LEVELS) ok(gameSeconds("codebreaker", level) === LEVEL_PACE.codebreaker![level].timeS, `the game's page shows ${level}'s clock`);
}
done("codebreaker-probes");
