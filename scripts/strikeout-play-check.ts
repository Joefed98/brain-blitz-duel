/**
 * strikeout-play-check: Strikeout strikeoutRev 10 (docs/gameplay/games/strikeout.md, src/lib/duel/wordPlay/strikeout.ts).
 *
 *  1. Every set of every level holds its rules (scripts/strikeout-play-bank.ts setFault), and a person who only reads the
 *     patterns clears it within the strikes.
 *  2. A clean line of every set grades 200 at a skilled pace: likely letters until one everyday word fits, then Solve.
 *  3. Reading the patterns beats guessing the commonest letters blind: fewer strikes at every level.
 *  4. The rules: words in any order, a shared consonant (every copy in every open word, one strike for a miss in all, one a
 *     round, never a vowel), vowel allowances per word, repeats and non-words free, Solve open with no vowels left.
 *  5. The score: 2 off a strike, speed evenly to 0, words and uncovered letters over 130 when unfinished; the deal and
 *     what the phone is told.
 */
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import { checkStrikeoutMoves } from "../src/lib/duel/strikeout.server";
import type { StrikeoutPuzzleData } from "../src/lib/duel/types";
import { decodeStrikes, encodeStrikes, isVowel, replayStrikes, STRIKEOUT_PLAY, STRIKEOUT_PLAY_INSTRUCTIONS, strikeRules, type StrikeAction } from "../src/lib/duel/wordPlay/strikeout";
import { strikeoutPuzzle } from "../src/lib/duel/wordPlay/strikeout.server";
import { STRIKEOUT_PLAY_BANK } from "../src/lib/duel/wordPlay/strikeoutBank.server";
import { cleanLine, readStrikes, setFault } from "./strikeout-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

const { ok, done } = checker("strikeout-play-check");
const play = (p: StrikeoutPuzzleData, actions: readonly StrikeAction[]) => replayStrikes(p.words!, p.givens!, actions, () => true, strikeRules(p));

/** A skilled pace: reading each word, then a second a letter guess and a third of a second a typed key. */
const PACE = { wordMs: 3_000, guessMs: 1_000, keyMs: 300 };
const lineMs = (line: readonly StrikeAction[], givens: readonly string[]) =>
  PACE.wordMs * givens.length + line.reduce((ms, a) => ms + (a.kind === "solve" ? PACE.keyMs * (a.guess.length + 1) : PACE.guessMs), 0);

/** Blind play: the commonest letters in order on each word in turn, vowels while allowed, reading nothing. */
function blind(p: StrikeoutPuzzleData): number {
  const actions: StrikeAction[] = [];
  p.words!.forEach((_, word) => {
    for (const letter of "ERTINSAOLCDGPMHUYBFVWKXZJQ") {
      const s = play(p, actions);
      if (s.over || s.solved[word]) break;
      if (!isVowel(letter) || s.vowelsUsed[word]! < p.maxVowels!) actions.push({ kind: "guess", word, letter });
    }
  });
  return play(p, actions).strikes;
}

for (const level of PLAY_LEVELS) {
  const s = STRIKEOUT_PLAY[level];
  const bank = STRIKEOUT_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank.map((e) => e[0])).size === bank.length, `${level}: ${bank.length} different sets`);
  let read = 0;
  let guessed = 0;
  bank.forEach((e, i) => {
    const tag = `${level} set ${i} (${e[0]})`;
    const fault = setFault(level, e);
    ok(fault === null, `${tag}: ${fault}`);
    const p = strikeoutPuzzle(level, e);
    const line = cleanLine(level, p.words!, p.givens!);
    const ms = lineMs(line, p.givens!);
    const g = gradeAt(p, encodeStrikes(line), ms, s.timeLimitMs);
    ok(g.isCorrect && g.score === 200, `${tag}: a clean line in ${ms / 1000} s grades ${g.score}`);
    read += readStrikes(level, p.words!, p.givens!).strikes;
    guessed += blind(p);
  });
  ok(read < guessed, `${level}: reading takes ${(read / bank.length).toFixed(1)} strikes a round, blind guessing ${(guessed / bank.length).toFixed(1)}`);
  console.log(`${level}: reading ${(read / bank.length).toFixed(1)} strikes a round, blind ${(guessed / bank.length).toFixed(1)}`);
}

/* 4. The rules, on a set made for them. */
const words = ["CARTTON", "CUTLERY", "BLANKET", "MONSOON", "PIGMENT"];
const toy: StrikeoutPuzzleData = { ...strikeoutPuzzle("normal", [words.join(" "), words.map((w) => `${w[0]}${"_".repeat(w.length - 1)}`).join(" ")]) };
const at = (moves: string) => play(toy, decodeStrikes(moves));
{
  const s = at("*T");
  ok(s.strikes === 0 && s.sharesLeft === 0 && s.revealed[0]!.filter(Boolean).length === 3 && s.revealed[1]![2]! && s.revealed[2]![6]! && !s.revealed[3]!.some((on, i) => on && i > 0) && s.revealed[4]![6]!, "a shared T shows every copy in every word that has it, with no strike");
  ok(s.vowelsUsed.every((n) => n === 0) && at("*E").outcomes[0] === "ignored" && at("*E").sharesLeft === 1, "a shared guess is never a vowel");
  ok(at("*Z").strikes === 1 && at("*Z").outcomes[0] === "miss", "a miss in all five is one strike");
  ok(at("*T,*N").outcomes[1] === "ignored" && at("*T,*N").strikes === 0, "one shared guess a round");
  ok(at("*T,3T").outcomes[1] === "ignored", "a letter shared is known on every word");
  ok(at("0N,*N").outcomes[1] === "hit" && at("0N,*N").tried[0] === "N" && at("3T,*T").strikes === 1, "a share skips a word that already had the letter");
  ok(at("4G,0R,2K").outcomes.every((o) => o === "hit") && at("4G,0R").revealed[4]![2]! && !at("4G").revealed[0]![2], "words in any order; an ordinary letter stays on its word");
  ok(at("0Z,0Z,0C").strikes === 1, "a repeat, or a letter showing, is ignored");
  const v = at("0E,0I,0A,0O");
  ok(v.vowelsUsed[0] === 3 && v.outcomes[3] === "vowels" && v.strikes === 2 && at("0E,0I,0A,0O,1U").outcomes[4] === "hit", "a vowel uses the word's own allowance, right or wrong");
  ok(at("0E,0I,0A,0CARTTON").solved[0]!, "Solve stays open with no vowels left");
  const nonword = replayStrikes(words, toy.givens!, decodeStrikes("2BLXNKET,2BLANKLY,2BLANKET"), (w) => w !== "BLXNKET", strikeRules(toy));
  ok(nonword.outcomes.join() === "notword,wrong,right" && nonword.strikes === 1, "a non-word is free, a wrong word one strike");
}

/* 5. The score. */
const solveAll = words.map((w, k) => `${k}${w}`).join(",");
const L = toy.timeLimitMs!;
const grade = (moves: string, ms = 0) => gradeAt(toy, moves, ms, L);
for (const [misses, want] of [["", 200], ["0Z", 198], ["*Z", 198], ["0Z,1Z,2Z", 194], ["0CARTOON,0Z", 196], ["0B,0D,0F,0G,0H,0J,0K,0L,0M,0P,0Q", 180]] as const) ok(grade([misses, solveAll].filter(Boolean).join(",")).score === want, `${misses || "no miss"}: ${want}, got ${grade([misses, solveAll].filter(Boolean).join(",")).score}`);
ok(grade(solveAll, L).score === 170 && grade(solveAll, (toy.fullByMs! + L) / 2).score === 185 && grade(solveAll, toy.fullByMs!).score === 200, "speed is full to its time, then falls evenly to 0");
ok(grade("").score === 0 && grade("0Z").score === 0, "nothing uncovered earns nothing");
ok(grade("0CARTTON").score === 26 && grade("0CARTTON,1T").score === Math.round((130 * (1 + 1 / 6)) / 5) && !grade("0CARTTON").isCorrect, "a word is a fifth of 130, an uncovered letter its share of the word");
const spent = "0B,0D,0F,0G,0H,0J,0K,0L,0M,0P,0Q,0V";
ok(grade(`${spent},${solveAll}`).score === 0 && grade(`1CUTLERY,${spent}`).score === 26, "the twelfth strike ends the round and keeps what was solved");
ok(!/early/i.test(JSON.stringify(STRIKEOUT_PLAY_INSTRUCTIONS)), "no early-solve bonus in the help");

for (const level of PLAY_LEVELS) {
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("strikeout", level, seed);
    ok(d.strikeoutRev === 10 && JSON.stringify(d) === JSON.stringify(playDeal("strikeout", level, seed)), `${level} seed ${seed}: strikeoutRev 10, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    ok(!(pub as StrikeoutPuzzleData).words && Bun.deepEquals(mergePuzzle(pub, priv as Record<string, unknown>), d) && !JSON.stringify(pub).includes(d.words![0]!), `${level} seed ${seed}: the words stay on the server`);
    const view = checkStrikeoutMoves(d, "*T,0Z");
    ok(view.rows.length === 5 && view.play?.sharesLeft === 0 && !d.words!.some((w) => JSON.stringify(view).includes(w)), `${level} seed ${seed}: the live reply shows only what was earned`);
  }
}
done();
