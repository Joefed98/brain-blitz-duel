/** Strikeout `strikeoutRev 10`: the deal, the live view and the grade, server only (rules in strikeout.ts). */
import type { Level } from "@/lib/levels/levels";
import { isWord } from "../dictionary.server";
import type { Graded } from "../resultShape";
import type { SoView } from "../strikeout";
import type { StrikeoutPuzzleData } from "../types";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { playAccuracy, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";
import { decodeStrikes, encodeStrikes, replayStrikes, STRIKEOUT_PLAY, STRIKEOUT_PLAY_MISS, strikeRules, strikeShare, strikeView } from "./strikeout";
import { STRIKEOUT_PLAY_BANK, type StrikeoutBankEntry } from "./strikeoutBank.server";

export function strikeoutPuzzle(level: Level, [words, givens]: StrikeoutBankEntry): StrikeoutPuzzleData {
  const s = STRIKEOUT_PLAY[level];
  const list = words.split(" ");
  return {
    type: "strikeout",
    strikeoutRev: WORD_PLAY_STAMPS.strikeout!.rev,
    rows: list.length,
    length: Math.max(...list.map((w) => w.length)),
    givens: givens.split(" "),
    words: list,
    maxStrikes: s.strikes,
    maxVowels: s.vowels,
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
  };
}

export function dealStrikeoutPlay(level: Level, seed: number | undefined): StrikeoutPuzzleData {
  const bank = STRIKEOUT_PLAY_BANK[level];
  return strikeoutPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`strikeout:play:${level}`, seed)), bank.length)]!);
}

/** Live check: replays the whole list and returns only what the player has earned. */
export function strikeoutPlayView(p: StrikeoutPuzzleData, moves: string): SoView {
  const actions = decodeStrikes(moves);
  const rules = strikeRules(p);
  return strikeView(p.words ?? [], replayStrikes(p.words ?? [], p.givens ?? [], actions, isWord, rules), actions.length, rules);
}

export function gradeStrikeoutPlay(p: StrikeoutPuzzleData, { answer, msLeft, limitMs }: PlayInput): Graded {
  const s = replayStrikes(p.words ?? [], p.givens ?? [], decodeStrikes(answer), isWord, strikeRules(p));
  const solved = s.solved.filter(Boolean).length;
  const score = s.done
    ? playFinish(playSpeed(limitMs - msLeft, limitMs, p.fullByMs ?? limitMs), playAccuracy(s.strikes, STRIKEOUT_PLAY_MISS), "accuracy")
    : playUnfinished(strikeShare(s));
  return {
    // The canonical list: refused and ignored actions removed, so the reveal replays it without a dictionary.
    answer: encodeStrikes(s.effective),
    score: score.score,
    isCorrect: s.done,
    correctCount: solved,
    errors: s.strikes,
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: { solvedRows: solved, strikes: s.strikes, shared: s.sharesLeft === 0, parts: score.parts, standard: 1 },
  };
}
