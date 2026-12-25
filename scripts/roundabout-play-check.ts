/**
 * roundabout-play-check: Roundabout wheelRev 7 (docs/gameplay/games/letterwheel.md, src/lib/duel/wordPlay/roundabout.ts).
 *
 *  1. The rules: a crossword word fills its own slot, a slot whose every square its crossings fill counts once, other real
 *     words and repeats are free, a trace that is not a word (or not on the wheel) costs 2.
 *  2. Every board of every level: the level's wheel, slots, shared endings and anagram sets; every slot word is a common
 *     answer, spellable with each wheel letter once, and in exactly one slot; a person's run of it grades 200.
 *  3. The score's parts: speed, accuracy, unfinished by completed slots.
 *  4. The deal: the stamp, the same for everyone, the words on the server only, no jar.
 */
import { isWord, wordsFrom } from "../src/lib/duel/dictionary.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { lwSlotCells, lwSpellable } from "../src/lib/duel/letterWheel";
import type { LetterWheelPuzzleData } from "../src/lib/duel/types";
import { anagramSets, openCrossings, replayRoundabout, ROUNDABOUT_PLAY, ROUNDABOUT_PLAY_INSTRUCTIONS, sharedEndings, withExposedWords } from "../src/lib/duel/wordPlay/roundabout";
import { ROUNDABOUT_PLAY_BOARDS, roundaboutPuzzle } from "../src/lib/duel/wordPlay/roundabout.server";
import { checker, gradeAt, playDeal, PLAY_LEVELS, withDrafts } from "./word-play-lib";

const { ok, done } = checker("roundabout-play-check");

/* 1. The rules, on a small board: CAT across the top, CAR down its C, TEN down its T, RUN along the bottom. */
const small: LetterWheelPuzzleData = {
  type: "letterwheel", wheelRev: 7, cols: 3, rows: 3, letters: "CATRENU",
  slots: [{ row: 0, col: 0, across: true, len: 3 }, { row: 0, col: 0, across: false, len: 3 }, { row: 0, col: 2, across: false, len: 3 }, { row: 2, col: 0, across: true, len: 3 }],
  words: ["CAT", "CAR", "TEN", "RUN"],
};
const real = (w: string) => isWord(w);
const r = (...t: string[]) => replayRoundabout(small, t, real);
ok(r("CAT").filled.filter(Boolean).length === 1 && r("CAT").misses === 0, "a word fills its own slot");
ok(r("CAT", "CAT", "CAT").misses === 0 && r("RAT", "RAT").extras.join() === "RAT" && r("RAT").misses === 0, "repeats and other real words are free");
ok(r("CXT").misses === 1 && r("CCT").misses === 1 && r("TRC", "TRC").misses === 2, "a trace that is not a word, or uses a letter twice, is a miss each time");
const dense: LetterWheelPuzzleData = { ...small, slots: [{ row: 0, col: 0, across: true, len: 3 }, { row: 0, col: 0, across: false, len: 2 }, { row: 0, col: 1, across: false, len: 2 }, { row: 0, col: 2, across: false, len: 2 }, { row: 1, col: 0, across: true, len: 3 }], words: ["CAT", "CA", "AN", "TE", "ANE"] };
ok(withExposedWords(dense.slots, 3, ["CAT", undefined, undefined, undefined, "ANE"]).join() === "CAT,CA,AN,TE,ANE", "slots with every square filled by their crossings are done");
ok(withExposedWords(small.slots, 3, ["CAT", "CAR", "TEN", undefined])[3] === undefined, "crossings that leave a square open do not finish a slot");
ok(openCrossings(small.slots, 3, [], 0) === 2 && openCrossings(small.slots, 3, [undefined, "CAR"], 0) === 1, "the open crossings of a slot count only unsolved ones");

/* 2. Every board. */
/** A person: reads the wheel, then a word every so often, crossings first (time to think of the word and trace it). */
const PACE = { readMs: 4_000, wordMs: { easy: 5_000, normal: 3_600, hard: 3_050, expert: 2_900 } };
for (const level of PLAY_LEVELS) {
  const s = ROUNDABOUT_PLAY[level];
  const bank = ROUNDABOUT_PLAY_BOARDS[level];
  ok(bank.length >= 100, `${level}: ${bank.length} boards`);
  bank.forEach((e, i) => {
    const tag = `${level} board ${i}`;
    const p = roundaboutPuzzle(level, e);
    ok(p.letters.length === s.letters && e.words.length >= s.slots[0] && e.words.length <= s.slots[1], `${tag}: ${p.letters.length} letters, ${e.words.length} slots`);
    ok(sharedEndings(e.words) >= s.endings && anagramSets(e.words) >= s.anagrams, `${tag}: shared endings and anagrams`);
    ok(new Set(e.words).size === e.words.length && e.words.every((w, k) => isWord(w) && lwSpellable(e.letters, w) && e.slots[k]!.len === w.length), `${tag}: each word is real, spellable once and has one slot`);
    const squares = new Map<number, string>();
    ok(e.slots.every((x, k) => lwSlotCells(x, e.cols).every((c, j) => (squares.get(c) ?? e.words[k]![j]) === e.words[k]![j] && squares.set(c, e.words[k]![j]!))), `${tag}: crossings agree`);
    const drafts = e.words.map((_, k) => ({ answer: e.words.slice(0, k + 1).join(","), atMs: PACE.readMs + PACE.wordMs[level] * (k + 1) }));
    const used = drafts[drafts.length - 1]!.atMs;
    const g = gradeAt(p, withDrafts(drafts), used, s.timeLimitMs);
    ok(g.isCorrect && g.score === 200, `${tag}: ${e.words.length} words in ${used / 1000} s grade ${g.score}`);
  });
  /* 3. The score. */
  const p = roundaboutPuzzle(level, bank[0]!);
  const words = p.words!;
  const all = words.join(",");
  const other = wordsFrom(p.letters, 3, true).map((w) => w.toUpperCase()).find((w) => !words.includes(w) && isWord(w));
  ok(gradeAt(p, `${other},${words[0]},${all}`, 0, s.timeLimitMs).score === 200, `${level}: a real extra word (${other}) and a repeat cost nothing`);
  ok(gradeAt(p, `ZZZ,${all}`, 0, s.timeLimitMs).score === 198 && gradeAt(p, `ZZZ,ZZZ,ZZZ,${all}`, 0, s.timeLimitMs).score === 194, `${level}: 2 off for each word that is not real`);
  ok(gradeAt(p, `${"ZZZ,".repeat(30)}${all}`, 0, s.timeLimitMs).score === 180, `${level}: never below the finish and its speed`);
  ok(gradeAt(p, all, s.timeLimitMs, s.timeLimitMs).score === 170, `${level}: a finish at the buzzer earns no speed`);
  ok(gradeAt(p, all, (s.fullByMs + s.timeLimitMs) / 2, s.timeLimitMs).score === 185, `${level}: half the speed halfway`);
  let before = 0;
  for (let k = 0; k < words.length; k++) {
    const g = gradeAt(p, words.slice(0, k).join(","), 0, s.timeLimitMs);
    const n = Number(g.extra?.["slots"]);
    ok(!g.isCorrect ? g.score === Math.round((130 * n) / words.length) && g.score >= before && n >= k : n === words.length, `${level}: ${n} of ${words.length} slots scores ${g.score}`);
    before = g.score;
  }
  ok(gradeAt(p, "", 0, s.timeLimitMs).score === 0 && gradeAt(p, "ZZZ,ZZZ", 0, s.timeLimitMs).score === 0, `${level}: nothing filled scores 0`);
  /* 4. The deal. */
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("letterwheel", level, seed);
    ok(d.wheelRev === 7 && JSON.stringify(d) === JSON.stringify(playDeal("letterwheel", level, seed)), `${level} seed ${seed}: wheelRev 7, the same for everyone`);
    ok(!("words" in splitPuzzle(d).pub) && !("jarSize" in d), `${level} seed ${seed}: the words stay on the server, no jar`);
  }
}
const help = JSON.stringify(ROUNDABOUT_PLAY_INSTRUCTIONS);
ok(!/jar|bonus word/i.test(help) && /give letters to the words they cross/.test(help), "the help says the new rules and no jar");
done();
