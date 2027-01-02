/** Nucleus `wordsmithRev 8`: the deal, the live check and the grade, server only (rules in nucleus.ts). */
import { roomFor } from "../longRound";
import type { Level } from "@/lib/levels/levels";
import { isEverydayWord, wordsFrom } from "../dictionary.server";
import type { Graded } from "../resultShape";
import { WORDSMITH_CENTRE_INDEX, wordsmithMinLength, wordsmithPointsAt, type WordsmithPuzzleData } from "../types";
import { checkWordsmithWord, isPluralForm, type WordVerdict } from "../wordsmith.server";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { levelPaceLive } from "../levelPace";
import { NUCLEUS_PACE_EASY_TARGET, NUCLEUS_PLAY, nucleusPrice, runNucleus } from "./nucleus";
import { NUCLEUS_PACE_EASY } from "./nucleusPaceBank.server";
import { NUCLEUS_PLAY_BANK, type NucleusBankEntry } from "./nucleusBank.server";
import { playEfficiency, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";

/** Every word the ring accepts: the whole dictionary, the centre in it, no plurals. */
export function nucleusWords(letters: readonly string[], minLength: number): string[] {
  const centre = letters[WORDSMITH_CENTRE_INDEX]!.toLowerCase();
  return wordsFrom(letters.join("").toLowerCase(), minLength, true).filter((w) => w.includes(centre) && !isPluralForm(w)).map((w) => w.toUpperCase());
}

export function nucleusPuzzle(level: Level, [ring, usesPar]: NucleusBankEntry, target: number = NUCLEUS_PLAY[level].target): WordsmithPuzzleData {
  const s = NUCLEUS_PLAY[level];
  const letters = [...ring];
  const words = nucleusWords(letters, s.minLength)
    .filter((w) => isEverydayWord(w))
    .map((word) => ({ word, points: wordsmithPointsAt(word, s.minLength) }))
    .sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  return {
    type: "wordsmith",
    letters,
    wordCount: words.length,
    words,
    totalPoints: words.reduce((sum, w) => sum + w.points, 0),
    source: words.find((w) => w.word.length === letters.length)?.word ?? "",
    wordsmithRev: WORD_PLAY_STAMPS.wordsmith!.rev,
    ...(s.minLength === 4 ? {} : { minLength: s.minLength }),
    target,
    usesPar,
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
  };
}

export function dealNucleusPlay(level: Level, seed: number | undefined): WordsmithPuzzleData {
  if (level === "easy" && levelPaceLive()) {
    return nucleusPuzzle(level, NUCLEUS_PACE_EASY[rngBelow(seededRng(wordGameSeed("wordsmith:pace:easy", seed)), NUCLEUS_PACE_EASY.length)]!, NUCLEUS_PACE_EASY_TARGET);
  }
  const bank = NUCLEUS_PLAY_BANK[level];
  return nucleusPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`wordsmith:play:${level}`, seed)), bank.length)]!);
}

/** The words of an answer the ring really accepts, played in order up to the target. */
function replay(p: WordsmithPuzzleData, answer: string) {
  const seen: string[] = [];
  for (const raw of answer.slice(0, roomFor(3_000)).split(",")) {
    const v = checkWordsmithWord(p.letters, raw, seen, undefined, wordsmithMinLength(p));
    // A word the ring can't pay for is no find: it may still be made after the refill.
    if (v.valid && nucleusPrice(p, runNucleus(p, seen).state, v.word).uses !== null) seen.push(v.word);
  }
  return runNucleus(p, seen);
}

/** The live check; `stuck` says that nothing on the ring can still be made after this word, so the run may be banked. */
export function checkNucleusWord(p: WordsmithPuzzleData, raw: string, already: string[]): WordVerdict & { stuck?: boolean } {
  const v = checkWordsmithWord(p.letters, raw, already, p.wordsmithRev, wordsmithMinLength(p));
  if (!v.valid) return v;
  const found = [...already.map((w) => w.toUpperCase()), v.word];
  const run = runNucleus(p, found);
  const left = run.reached || nucleusWords(p.letters, wordsmithMinLength(p)).some((w) => !found.includes(w) && nucleusPrice(p, run.state, w).uses !== null);
  return left ? v : { ...v, stuck: true };
}

export function gradeNucleusPlay(p: WordsmithPuzzleData, { answer, msLeft, limitMs, drafts }: PlayInput): Graded {
  const run = replay(p, answer);
  const end = limitMs - msLeft;
  const first = run.reached ? drafts?.find((d) => replay(p, d.draft).reached) : undefined;
  const reachedMs = first ? Math.min(first.t, end) : end;
  const s = run.reached ? playFinish(playSpeed(reachedMs, limitMs, p.fullByMs ?? limitMs), playEfficiency(run.uses, p.usesPar ?? 0), "letters") : playUnfinished(run.value / Math.max(1, p.target ?? 1));
  return {
    answer: run.words.map((w) => w.word).join(","),
    score: s.score,
    isCorrect: run.reached,
    correctCount: run.words.length,
    errors: null,
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: { points: run.value, target: p.target, uses: run.uses, usesPar: p.usesPar, refilled: run.state.recharged, words: run.words.map((w) => w.word), parts: s.parts, standard: 1 },
  };
}
