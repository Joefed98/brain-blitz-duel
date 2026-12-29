/** Roundabout `wheelRev 7`: the deal and the grade, server only (rules in roundabout.ts). */
import type { Level } from "@/lib/levels/levels";
import { isWord } from "../dictionary.server";
import { lwDecodeLog, lwGrade } from "../letterWheel";
import type { LetterWheelBankEntry } from "../letterWheelBank.server";
import { LETTER_WHEEL_BANK_EASY } from "../letterWheelBankEasy.server";
import { LETTER_WHEEL_BANK_EXPERT } from "../letterWheelBankExpert.server";
import { LETTER_WHEEL_BANK_HARD } from "../letterWheelBankHard.server";
import { LETTER_WHEEL_BANK_REV5 } from "../letterWheelBankRev5.server";
import type { Graded } from "../resultShape";
import type { LetterWheelPuzzleData } from "../types";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { anagramSets, replayRoundabout, ROUNDABOUT_PLAY, ROUNDABOUT_PLAY_MISS, sharedEndings } from "./roundabout";
import { playAccuracy, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";

/** The boards of a level: its bank (every slot word on the common-answers list), less those without what the level asks for. */
const boards = (level: Level, bank: readonly LetterWheelBankEntry[]) =>
  bank.filter((e) => sharedEndings(e.words) >= ROUNDABOUT_PLAY[level].endings && anagramSets(e.words) >= ROUNDABOUT_PLAY[level].anagrams);
export const ROUNDABOUT_PLAY_BOARDS: Readonly<Record<Level, readonly LetterWheelBankEntry[]>> = {
  easy: boards("easy", LETTER_WHEEL_BANK_EASY),
  normal: boards("normal", LETTER_WHEEL_BANK_REV5),
  hard: boards("hard", LETTER_WHEEL_BANK_HARD),
  expert: boards("expert", LETTER_WHEEL_BANK_EXPERT),
};

export function roundaboutPuzzle(level: Level, e: LetterWheelBankEntry): LetterWheelPuzzleData {
  const s = ROUNDABOUT_PLAY[level];
  return {
    type: "letterwheel",
    wheelRev: WORD_PLAY_STAMPS.letterwheel!.rev,
    cols: e.cols,
    rows: e.rows,
    letters: e.letters,
    slots: e.slots.map((x) => ({ ...x })),
    words: [...e.words],
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
  };
}

export function dealRoundaboutPlay(level: Level, seed: number | undefined): LetterWheelPuzzleData {
  const bank = ROUNDABOUT_PLAY_BOARDS[level];
  return roundaboutPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`letterwheel:play:${level}`, seed)), bank.length)]!);
}

export function gradeRoundaboutPlay(p: LetterWheelPuzzleData, { answer, msLeft, limitMs }: PlayInput): Graded {
  const traces = lwDecodeLog(answer);
  const r = replayRoundabout(p, traces, isWord);
  const found = r.filled.filter((w): w is string => !!w);
  const total = p.slots.length;
  const isCorrect = total > 0 && found.length === total;
  const cells = lwGrade(p.words ?? [], p.slots, p.cols, found);
  const s = isCorrect
    ? playFinish(playSpeed(limitMs - msLeft, limitMs, p.fullByMs ?? limitMs), playAccuracy(r.misses, ROUNDABOUT_PLAY_MISS), "accuracy")
    : playUnfinished(total ? found.length / total : 0);
  return {
    answer,
    score: s.score,
    isCorrect,
    correctCount: found.length,
    errors: r.misses,
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: { slots: found.length, total, exposed: r.exposed, cells: cells.cells, totalCells: cells.totalCells, traces: traces.length, misses: r.misses, otherWords: r.extras.length, parts: s.parts, standard: 1 },
  };
}
