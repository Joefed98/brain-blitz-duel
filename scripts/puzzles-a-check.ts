/**
 * puzzles-a-check: "Game changes, Puzzles A" (26 Dec 2026, src/lib/duel/puzzlesA.ts): Ascend `ascendRev 3`, Three Cups
 * `cupsRev 3`, Ballpark `ballparkRev 3`, Integer Pyramid `depthRev 5` and Lookout `wordSearchRev 9`.
 *
 *   1. Legacy: every deal and grade recorded on the commit before the change (scripts/fixtures/puzzles-a-legacy.json.gz)
 *      is the same again with that era pinned; the deals are graded from what was stored, whatever is live.
 *   2. Each game's new deal: its stamp, its clock and its rules, on every seed; answers stay on the server.
 *   3. Each game reaches 200 on every deal through the server's grade, at the level's full-speed time.
 *   4. Each game's new rule, played both ways (what it pays, what it costs).
 *
 *   bun scripts/puzzles-a-check.ts [games…] [--part=k/n]     (CHECKS_FULL=1 for more deals)
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { ASCEND_REV_ROWS, ASCEND_ROW_CLOCKS, ASCEND_ROW_GUARD_MS, ascendRowLevel, ascendRowsStart, ascendRowsTo, type AscendRows } from "../src/lib/duel/ascendRows";
import { CUPS_HEAT_CLOCK_MS, CUPS_HEAT_LEVELS, CUPS_HEAT_NEED, CUPS_HEATS, CUPS_REV_HEATS } from "../src/lib/duel/attentionPlay/cupsHeats";
import { BALLPARK_NAME_CHOICES, BALLPARK_NAME_GAP, BALLPARK_NAMES_TOTAL, ballparkNames, nameSpot } from "../src/lib/duel/ballparkNames";
import { cupsAnswerOf, cupsDealProblems, encodeCupsLog, heatOpenMs, type CupsPuzzleData } from "../src/lib/duel/cups";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { encodeNumline, numlineShare, numlineValue, NUMLINE_SCALE } from "../src/lib/duel/numline";
import { npPairBoard, PYRAMID_ONE_LEVELS, PYRAMID_REV_ONE, pyramidPairsSolution, replayPyramidPairs, type PyramidPairsPuzzle } from "../src/lib/duel/pyramidPairs";
import { npPairLinkSides, npPairPerson } from "../src/lib/duel/pyramidPairs.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { cupsGuessFinishChance } from "../src/lib/duel/standard/cupsRules";
import { encodeNumberTaps, replayAscend, type NumberTap } from "../src/lib/duel/tapLog";
import type { NumberHuntPuzzleData, NumlinePuzzleData, PuzzleData, WordSearchPuzzleData } from "../src/lib/duel/types";
import { gapsOf, LOOKOUT_PLAY, rightSpacing } from "../src/lib/duel/wordPlay/lookout";
import { checkLookoutClues, cluesFor, encodeLookoutClues, LOOKOUT_CLUE, LOOKOUT_CLUES, LOOKOUT_CLUES_CLOCK_MS, LOOKOUT_REV_CLUES, messageCells, replayLookoutClues, uncoveredWord, withLookoutClue, type LookoutCheck } from "../src/lib/duel/wordPlay/lookoutClues";
import { LOOKOUT_SPACE } from "../src/lib/duel/wordPlay/lookout";
import { checkWordSearchPath, wsEncode, wsRowsOf } from "../src/lib/duel/wordSearch";
import { cupsPerfectPicks } from "./cups-kits";
import { LOOKOUT_PLAY_BANK } from "../src/lib/duel/wordPlay/lookoutBank.server";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, tally, type Draft } from "./number-gameplay/lib";
import { fillings, joint } from "./number-gameplay/numpyramid";
import { digest, gradeDigest, legacyDeal, LEGACY_ERAS, PUZZLES_A, type LegacyRow } from "./puzzles-a/legacy";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

/* ------------------------------------------------------------------------------------------------------ Ascend */
function ascendSection(): void {
  const seeds = FULL ? 400 : 100;
  for (const level of LEVELS) {
    const { limitS, fullByS } = ASCEND_ROW_CLOCKS[level];
    let reach = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<NumberHuntPuzzleData>("numhunt", level, n);
      const at = `Ascend ${level} ${n}`;
      const q = p as unknown as PuzzleData;
      const values = p.spots.map((s) => s.n);
      const end = fullByS * 1000;
      ok(p.ascendRev === ASCEND_REV_ROWS && puzzleTimeLimitMs(q) === limitS * 1000 && values.every((v, i) => i === 0 || (level === "expert" ? v < values[i - 1]! : v > values[i - 1]!)), `${at}: the stamp, ${limitS} s and one order`);
      const spec = ascendRowLevel(values.length);
      const rows = p.rows as AscendRows | undefined;
      ok(level === "easy" ? !spec && !rows : !!rows && !!spec && rows.sizes.join() === spec.sizes.join() && [...rows.cells].sort((a, b) => a - b).every((c, i) => c === i) && (rows.shifts.length + 1) * spec.moveMs >= limitS * 1000, `${at}: its rows, every place taken once, and slides to the end of the clock`);
      if (rows && spec) {
        ok(rows.shifts.every((s, k) => s.rows.length === spec.rowsAt[Math.min(k, spec.rowsAt.length - 1)] && new Set(s.rows).size === s.rows.length && s.rows.every((r) => r >= 0 && r < rows.sizes.length) && Math.abs(s.dir) === 1), `${at}: each slide lights its rows and one way`);
        if (n < 20) {
          // A slide moves only unclaimed numbers in its lit rows, one place along those still unclaimed there.
          const state = ascendRowsStart(rows);
          const start = (row: number) => rows.sizes.slice(0, row).reduce((a, b) => a + b, 0);
          const rowOf = (cell: number) => rows.sizes.findIndex((_, r) => cell < start(r) + rows.sizes[r]!);
          let fine = true;
          rows.shifts.forEach((shift, k) => {
            const reached = Math.min(values.length, k * 3);
            const before = [...state.cells];
            ascendRowsTo(rows, spec.moveMs, state, reached, (k + 1) * spec.moveMs);
            before.forEach((cell, i) => {
              const row = rowOf(cell);
              const live = before.filter((c, j) => j >= reached && rowOf(c) === row).sort((a, b) => a - b);
              const want = i < reached || !shift.rows.includes(row) ? cell : live[(live.indexOf(cell) + shift.dir + live.length) % live.length]!;
              if (state.cells[i] !== want) fine = false;
            });
          });
          ok(fine, `${at}: gold numbers and unlit rows stand still, the rest move one place along`);
        }
      }
      // An even run that ends on the full-speed time; a tap on a number that has only just moved waits for it.
      const taps: NumberTap[] = [];
      for (const [i, v] of values.entries()) {
        let t = Math.round((end * (i + 1)) / values.length);
        if (i === values.length - 1 && replayAscend(p, [...taps, { n: v, t }]).outcomes.at(-1) !== "correct") t = Math.max(taps.at(-1)!.t, Math.floor(end / spec!.moveMs) * spec!.moveMs - 1);
        while (replayAscend(p, [...taps, { n: v, t }]).outcomes.at(-1) !== "correct" && t < end + ASCEND_ROW_GUARD_MS) t++;
        taps.push({ n: v, t });
      }
      const grade = (list: NumberTap[]) => gradeAnswer(q, encodeNumberTaps(list), Math.max(0, limitS * 1000 - (list.at(-1)?.t ?? 0)));
      const best = grade(taps);
      if (best.score === 200 && best.isCorrect && taps.at(-1)!.t <= end) reach++;
      else ok(false, `${at}: an even run by ${taps.at(-1)!.t} ms scores ${best.score}`);
      if (n >= 10) continue;
      const wrong = (k: number) => [...taps.slice(0, 5), ...Array.from({ length: k }, () => ({ n: values[9]!, t: taps[4]!.t })), ...taps.slice(5)];
      ok([1, 4, 9].every((k) => grade(wrong(k)).score === 180 + Math.max(0, 20 - 5 * k)), `${at}: a wrong tap costs 5 of the 20`);
      ok(grade([]).score === 0 && grade(taps.slice(0, values.length / 2)).score === 65, `${at}: half is 65, nothing is 0`);
    }
    ok(reach === seeds, `Ascend ${level}: 200 on every deal (${reach} of ${seeds})`);
    console.log(`  numhunt ${level}: 200 on ${reach}/${seeds}, ${limitS} s`);
  }
}

/* -------------------------------------------------------------------------------------------------- Three Cups */
function cupsSection(): void {
  const seeds = FULL ? 400 : 120;
  for (const level of LEVELS) {
    const spec = CUPS_HEAT_LEVELS[level];
    let reach = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<CupsPuzzleData>("cups", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Three Cups ${level} ${n}`;
      eq([p.cupsRev, p.rounds.length, p.allowedErrors, puzzleTimeLimitMs(q)], [CUPS_REV_HEATS, CUPS_HEATS, CUPS_HEATS - CUPS_HEAT_NEED, CUPS_HEAT_CLOCK_MS], `${at}: the stamp, eight heats, seven to finish, the clock`);
      eq(cupsDealProblems(p), [], `${at}: the deal's rules`);
      eq([p.rounds.map((r) => r.cups), p.rounds.flatMap((r) => r.moves).filter((m) => m[2]).length, p.rounds[0]!.moves.length, p.rounds.at(-1)!.moves.length], [spec.cups, spec.fakes, ...spec.moves], `${at}: cups, fakes and moves`);
      ok(p.rounds.every((r, i) => i === 0 || r.swapMs <= p.rounds[i - 1]!.swapMs), `${at}: no heat is slower than the one before`);
      ok(p.rounds.every((r, i) => (spec.doublesFrom !== null && i >= spec.doublesFrom) || r.moves.every((m) => m.length === 3)), `${at}: two pairs at once only from their heat`);
      ok(p.rounds.every((_, i) => heatOpenMs(p.play!.heat!, i) === 1000 + 9000 * (i + 1) - 3100), `${at}: every heat is nine seconds`);
      const picks = cupsPerfectPicks(p);
      const grade = (list: typeof picks) => gradeAnswer(q, encodeCupsLog(list), 0);
      const best = grade(picks);
      if (best.score === 200 && best.isCorrect) reach++;
      if (n >= 10) continue;
      // The heats keep their beat whatever is picked, seven finish, six do not, and a slower pick only loses speed.
      const wrong = (k: number) => picks.map((x, i) => (i < k ? { ...x, slot: (cupsAnswerOf(p.rounds[i]!) + 1) % p.rounds[i]!.cups } : x));
      ok(grade(wrong(1)).isCorrect && grade(wrong(1)).score >= 150 && grade(wrong(1)).score < 200, `${at}: seven of eight finish`);
      ok(!grade(wrong(2)).isCorrect && grade(wrong(2)).score <= 130, `${at}: six do not`);
      const late = grade(cupsPerfectPicks(p, 2_100));
      ok(late.isCorrect && late.score >= 150 && late.score < best.score && partsAdd({ score: late.score, extra: late.extra as never }), `${at}: slow picks still finish, for less (${late.score})`);
    }
    const chance = cupsGuessFinishChance([...spec.cups], CUPS_HEATS - CUPS_HEAT_NEED);
    ok(chance < 0.001, `Three Cups ${level}: guessing finishes less than once in 1,000 (${(chance * 100).toFixed(4)} %)`);
    ok(reach === seeds, `Three Cups ${level}: 200 on every deal (${reach} of ${seeds})`);
    console.log(`  cups ${level}: 200 on ${reach}/${seeds}, guess ${(chance * 100).toFixed(3)} %`);
  }
}

/* ---------------------------------------------------------------------------------------------------- Ballpark */
function ballparkSection(): void {
  const seeds = FULL ? 1000 : 200;
  for (const level of LEVELS) {
    const [limitS, fullByS] = level === "expert" ? [65, 42] : [70, 45];
    let reach = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<NumlinePuzzleData & { speedFullByS?: number }>("numline", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Ballpark ${level} ${n}`;
      const limit = puzzleTimeLimitMs(q);
      eq([p.ballparkRev, limit, p.speedFullByS], [3, limitS * 1000, fullByS], `${at}: the stamp and clocks`);
      ok(p.stages.every((st, s) => st.items.length === 5 && st.items.every((item, i) => (st.names?.[i] != null) === ballparkNames(s, i) && (st.names?.[i] ? item === "" : item !== ""))), `${at}: the steps take turns, a placement first`);
      const { pub } = splitPuzzle(q) as unknown as { pub: NumlinePuzzleData };
      ok(pub.values === undefined, `${at}: the values stay on the server`);
      const truth = p.stages.flatMap((st, s) => st.items.map((_, i) => numlineShare(st, numlineValue(p.values![s]![i]!))));
      let named = 0;
      const right = p.stages.flatMap((st, s) =>
        st.items.map((_, i) => {
          const name = st.names?.[i];
          const share = truth[s * 5 + i]!;
          // A placement 1 % off (nobody needs a perfect mark).
          if (!name) return share + 0.01 <= 1 ? Math.floor((share + 0.01) * NUMLINE_SCALE) : Math.ceil((share - 0.01) * NUMLINE_SCALE);
          named++;
          const spots = name.choices.map((c) => nameSpot(st, c));
          ok(name.choices.length === BALLPARK_NAME_CHOICES && spots.filter((x) => x === name.at).length === 1 && Math.abs(name.at / NUMLINE_SCALE - share) < 1e-4 && spots.every((x, k) => k === 0 || (x - spots[k - 1]!) / NUMLINE_SCALE >= BALLPARK_NAME_GAP[level] - 1e-3) && spots[0]! > 0 && spots.at(-1)! < NUMLINE_SCALE, `${at} line ${s + 1} mark ${i + 1}: four choices well apart, one of them the mark's own value`);
          return name.at;
        }),
      );
      eq(named, BALLPARK_NAMES_TOTAL, `${at}: seven marks to name`);
      const drafts = (spots: number[], end = fullByS * 1000): Draft[] => spots.map((_, i) => ({ answer: encodeNumline(spots.slice(0, i + 1)), atMs: Math.round((end * (i + 1)) / spots.length) }));
      const best = gradePlay(q, drafts(right));
      if (best.score === 200) reach++;
      if (n >= 10) continue;
      ok((fullByS * 1000) / 15 >= 2500, `${at}: a human pace`);
      // One mark named wrong: its share of all three parts, as a wild placement costs, and the average leaves it out.
      const first = p.stages[0]!.names![1]!;
      const slip = [...right];
      slip[1] = nameSpot(p.stages[0]!, first.choices.find((c) => nameSpot(p.stages[0]!, c) !== first.at)!);
      const one = gradePlay(q, drafts(slip));
      ok(one.score === 187 && partsAdd(one) && one.extra["wrongNames"] === 1, `${at}: one wrong name costs its share (187, got ${one.score})`);
      slip[1] = first.at + 37;
      ok(gradePlay(q, drafts(slip)).score < 200, `${at}: a name that is none of the choices is never right`);
      ok(!gradePlay(q, drafts(right).slice(0, 7), false).isCorrect && gradePlay(q, [{ answer: "", atMs: 0 }], false).score === 0, `${at}: unfinished and untouched rounds`);
    }
    ok(reach === seeds, `Ballpark ${level}: 200 on every deal (${reach} of ${seeds})`);
    console.log(`  numline ${level}: 200 on ${reach}/${seeds}, ${limitS} s`);
  }
}

/* --------------------------------------------------------------------------------------------- Integer Pyramid */
function pyramidSection(): void {
  const seeds = FULL ? 200 : 40;
  const paced = (events: readonly string[], endMs: number): Draft[] => events.map((_, i) => ({ answer: events.slice(0, i + 1).join(","), atMs: Math.round(((i + 1) * endMs) / events.length) }));
  for (const level of LEVELS) {
    const spec = PYRAMID_ONE_LEVELS[level];
    let reach = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<PyramidPairsPuzzle>("numpyramid", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Integer Pyramid ${level} ${n}`;
      eq([p.depthRev, p.pairs.length, p.pyramids.map((b) => b.rows), puzzleTimeLimitMs(q), p.speedFullByS], [PYRAMID_REV_ONE, 1, [...spec.rows], 70_000, spec.fullByS], `${at}: the stamp, one pair, its rows and clocks`);
      ok((splitPuzzle(q).pub as unknown as PyramidPairsPuzzle).solutions === undefined, `${at}: the solution stays on the server`);
      const board = npPairBoard(p, 0);
      const [a, b] = [p.solutions![0]!, p.solutions![1]!];
      ok(p.pairs[0]!.links.length === spec.links && p.pairs[0]!.links.every((l) => a[l.a] === b[l.b] && board.givens[0][l.a] == null && board.givens[1][l.b] == null && board.slot(0, l.a) === board.slot(1, l.b)), `${at}: each link is one empty brick of both`);
      eq([board.empty.length, board.stones.length], [spec.empty[0] + spec.empty[1] + spec.links, spec.empty[0] + spec.empty[1] + spec.links + spec.decoys[0] + spec.decoys[1]], `${at}: bricks to fill and stones`);
      eq(joint(board, fillings(board, 0), fillings(board, 1)), 1, `${at}: one answer`);
      const person = npPairPerson(board);
      ok(person.solved, `${at}: a person finishes it without a guess`);
      const sides = npPairLinkSides(board, person);
      ok(level === "easy" ? npPairPerson(board, 0).solved && !npPairPerson(board, 1).solved : new Set(sides).size === 2, `${at}: ${level === "easy" ? "one pyramid settles the link the other needs" : "each pyramid settles a link the other needs"}`);
      const events = pyramidPairsSolution(p, 0);
      const done = replayPyramidPairs(p, events.join(","));
      eq([done.passed, done.failed], [1, [0]], `${at}: the solution passes its Check`);
      if (gradePlay(q, paced(events, spec.fullByS * 1000)).score === 200) reach++;
      ok((spec.fullByS * 1000) / events.length >= 2_000, `${at}: ${Math.round((spec.fullByS * 1000) / events.length)} ms an action is a human pace`);
      if (n >= 8) continue;
      ok(!gradePlay(q, paced(events.slice(0, -1), 30_000), false).isCorrect && gradePlay(q, paced(events.slice(0, -1), 30_000), false).score <= 130, `${at}: built but never checked is unfinished`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
    }
    ok(reach === seeds, `Integer Pyramid ${level}: 200 on every deal (${reach} of ${seeds})`);
    console.log(`  numpyramid ${level}: 200 on ${reach}/${seeds}, 70 s`);
  }
}

/* ----------------------------------------------------------------------------------------------------- Lookout */
function lookoutSection(): void {
  // Full depth deals every board of the bank (300 a level) at least once.
  const seeds = FULL ? 3000 : 200;
  for (const level of LEVELS) {
    const s = LOOKOUT_PLAY[level];
    const clue = LOOKOUT_CLUES[level];
    const fullBy = s.fullByMs;
    let reach = 0, early = 0;
    const boards = new Set<string>();
    for (let n = 0; n < seeds; n++) {
      const p = deal<WordSearchPuzzleData>("wordsearch", level, n);
      boards.add(p.grid);
      const q = p as unknown as PuzzleData;
      const at = `Lookout ${level} ${n}`;
      const limit = puzzleTimeLimitMs(q);
      const listed = p.placements!;
      const line = p.messages![0]!;
      const gaps = gapsOf(line);
      const cells = messageCells(p);
      eq([p.wordSearchRev, limit, p.fullByMs, listed.length], [LOOKOUT_REV_CLUES, LOOKOUT_CLUES_CLOCK_MS, fullBy, s.words], `${at}: the stamp, 90 s and the level's words`);
      const old = withDealOptions({ pins: ["prePuzzlesA"] }, () => deal<WordSearchPuzzleData>("wordsearch", level, n));
      ok(old.wordSearchRev === 8 && old.grid === p.grid && JSON.stringify(old.placements) === JSON.stringify(listed), `${at}: the board rev 8 deals from this seed`);
      eq(cells.map((c) => p.grid[c]).join(""), line.replace(/ /g, ""), `${at}: the letters no word uses spell the message`);
      ok(p.messageLetters === cells.length && [...p.clueLetters!].sort((a, b) => a - b).every((v, i) => v === i) && p.clueLetters!.length === cells.length, `${at}: every letter lights once`);
      ok(p.clueGaps!.every((g) => gaps.includes(g)) && new Set(p.clueGaps).size === p.clueGaps!.length && gaps.length - p.clueGaps!.length >= Math.min(gaps.length, clue.hidden) && p.clueEvery === clue.every && (p.messageWords === undefined) === !clue.count, `${at}: the words set true spaces and leave ${clue.hidden} to the player`);
      const pub = splitPuzzle(q).pub as WordSearchPuzzleData;
      ok(!pub.messages && !pub.placements && !pub.clueLetters && !pub.clueGaps && !pub.messageLengths && pub.messageLetters === cells.length, `${at}: the message, the places and the clues to come stay on the server`);

      const drags = listed.map((x) => x.cells);
      const by = (k: number, end = fullBy) => Math.round((end * k) / listed.length);
      const play = (checks: LookoutCheck[], order = drags, checkMs = 0): Draft[] => {
        const out: Draft[] = [];
        order.forEach((_, i) => {
          for (const c of checks.filter((x) => x.after === i)) out.push({ answer: encodeLookoutClues(order.slice(0, i), checks.slice(0, checks.indexOf(c) + 1)), atMs: by(i) + 1 + checkMs });
          out.push({ answer: encodeLookoutClues(order.slice(0, i + 1), checks.filter((x) => x.after <= i)), atMs: by(i + 1) });
        });
        for (const c of checks.filter((x) => x.after >= order.length)) out.push({ answer: encodeLookoutClues(order, checks.slice(0, checks.indexOf(c) + 1)), atMs: Math.min(limit, by(order.length) + 5_000) });
        return out;
      };
      // Every word by the full-speed time, then the message: 200.
      if (gradePlay(q, play([{ after: drags.length, gaps }])).score === 200) reach++;
      // The message read with two words to go: one is uncovered, so the other alone finishes it, and that is 200 too.
      const found = new Set(listed.map((_, i) => i).slice(0, listed.length - 2));
      const free = uncoveredWord(p, found);
      const rest = listed.map((_, i) => i).filter((i) => !found.has(i) && i !== free).map((i) => drags[i]!);
      const short = [...drags.slice(0, listed.length - 2), ...rest];
      const read = gradePlay(q, play([{ after: listed.length - 2, gaps }], short));
      if (read.score === 200 && read.isCorrect && read.extra["early"] === 2) early++;
      if (n >= 12) continue;

      // Each found word lights more letters and never one a word uses; spaces come as the level says.
      let letters = 0;
      for (let k = 1; k <= listed.length; k++) {
        const c = cluesFor(p, k);
        ok(c.letters.length >= letters && c.letters.every((l) => cells[l.at] === l.cell && p.grid[l.cell] === l.ch) && c.gaps.length === Math.min(p.clueGaps!.length, Math.floor(k / clue.every)), `${at}: ${k} words' clues`);
        letters = c.letters.length;
      }
      eq(letters, cells.length, `${at}: every letter is lit by the last word`);
      const verdict = withLookoutClue(p, listed.slice(0, 2).map((x) => x.word), checkWordSearchPath(listed, p.size, drags[2]!, listed.slice(0, 2).map((x) => x.word), undefined, wsRowsOf(p)));
      ok(verdict.valid && verdict.clue!.found === 3 && !verdict.clue!.uncovered, `${at}: a found word's verdict carries three words' clues`);
      ok(!withLookoutClue(p, [], checkWordSearchPath(listed, p.size, [0, 1], [], undefined, wsRowsOf(p))).clue, `${at}: a drag that is no word earns nothing`);
      ok(withLookoutClue(p, ["NOTAWORD", "NORTHIS"], { valid: true }).clue!.found === 1, `${at}: words made up by the phone earn nothing`);
      // The live Check and the replay uncover the same word, whatever was dragged, and only a right one does.
      const sent = drags.slice(0, 2).map((x) => wsEncode([x]));
      const live = checkLookoutClues(p, LOOKOUT_SPACE, sent, gaps);
      const replay = replayLookoutClues(p, encodeLookoutClues(drags.slice(0, 2), [{ after: 2, gaps }]));
      ok(live.valid && live.clue!.uncovered!.word === listed[replay.uncovered!]!.word && live.clue!.letters.length === cells.length && replay.found.length === 3, `${at}: the live Check uncovers the replay's word and lights the message`);
      const bad = gaps.map((g) => g + 1);
      ok(rightSpacing(p, bad) || JSON.stringify(checkLookoutClues(p, LOOKOUT_SPACE, sent, bad)) === JSON.stringify({ valid: false, points: 0, word: "" }), `${at}: a wrong Check says only that`);
      ok(checkLookoutClues(p, LOOKOUT_CLUE, sent, []).clue!.found === 2 && !checkLookoutClues(p, LOOKOUT_CLUE, sent, []).clue!.uncovered, `${at}: asked again, the clues are two words'`);
      const again = replayLookoutClues(p, encodeLookoutClues(drags.slice(0, 1), [{ after: 1, gaps }, { after: 1, gaps }, { after: 1, gaps }]));
      eq([again.found.length, again.failed], [2, 0], `${at}: a message read twice uncovers one word`);
      // What a wrong Check costs, early or late; the message left unread; unfinished rounds.
      const L = listed.length;
      const none: LookoutCheck = { after: 1, gaps: [] };
      for (const [k, want] of [[1, 195], [2, 190], [4, 180], [6, 180]] as const) eq(gradePlay(q, play([...Array.from({ length: k }, () => none), { after: L, gaps }])).score, want, `${at}: ${k} wrong Checks`);
      eq(gradePlay(q, play([])).score, 180, `${at}: the search alone is 180`);
      const part = gradePlay(q, play([{ after: 2, gaps }], drags.slice(0, 2)), false);
      ok(!part.isCorrect && part.score === Math.round((130 * 3) / L), `${at}: unfinished, an uncovered word counts as found (${part.score})`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
    }
    ok(reach === seeds && early === seeds, `Lookout ${level}: 200 on every deal, message last (${reach}) and message early (${early}) of ${seeds}`);
    if (FULL) ok(boards.size === LOOKOUT_PLAY_BANK[level].length, `Lookout ${level}: every board of the bank was dealt (${boards.size} of ${LOOKOUT_PLAY_BANK[level].length})`);
    console.log(`  wordsearch ${level}: 200 on ${reach}/${seeds}, and on ${early}/${seeds} with the message read two words early`);
  }
}

const SECTIONS: Readonly<Record<string, () => void>> = { numhunt: ascendSection, cups: cupsSection, numline: ballparkSection, numpyramid: pyramidSection, wordsearch: lookoutSection };
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const [part, of] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const want = (type: string) => (only.length === 0 ? Object.keys(SECTIONS).indexOf(type) % of === part - 1 : only.includes(type));

const rows = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/puzzles-a-legacy.json.gz")).toString()) as LegacyRow[];
eq([rows.length, rows.reduce((a, r) => a + r.grades.length, 0)], [320, 1184], "the record holds 320 deals and 1,184 grades");
ok(PUZZLES_A.every((type) => LEGACY_ERAS[type]!.every(({ era }) => LEVELS.every((level) => rows.some((r) => r.type === type && r.era === era && r.level === level)))), "every game, era and level is in the record");
let deals = 0, grades = 0;
for (const r of rows) {
  if (!want(r.type)) continue;
  const era = LEGACY_ERAS[r.type]!.find((e) => e.era === r.era)!;
  const pins = era.pins.length ? era.pins : (["prePuzzlesA"] as const);
  const p = legacyDeal(r.type, pins, r.level, r.n);
  const same = digest(p) === r.deal;
  ok(same, `legacy ${r.type} ${r.era} ${r.level} ${r.n}: the deal as before the change`);
  if (same) deals++;
  for (const g of r.grades) {
    // Graded with nothing pinned (a stored round's grade follows its own stamps) and with its era pinned.
    const fine = gradeDigest(p, g.answer, g.msLeft, []) === g.out && gradeDigest(p, g.answer, g.msLeft, pins) === g.out;
    ok(fine, `legacy ${r.type} ${r.era} ${r.level} ${r.n}: ${g.answer.slice(0, 40)}… grades as before`);
    if (fine) grades++;
  }
}
console.log(`  legacy: ${deals} deals and ${grades} grades as before the change`);
for (const [type, run] of Object.entries(SECTIONS)) if (want(type)) run();

console.log(`${tally.fail ? "FAIL" : "PASS"}: puzzles-a-check ${tally.pass} passed, ${tally.fail} failed`);
process.exit(tally.fail ? 1 : 0);
