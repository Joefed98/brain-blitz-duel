/** Interlock `tileGridRev 6`: the deal and the grade, server only (rules in interlock.ts). */
import type { Level } from "@/lib/levels/levels";
import { isWord } from "../dictionary.server";
import type { Graded } from "../resultShape";
import { decodeTileGrid, encodeTileGrid, tileGridSize, tileGridTiles } from "../tileGrid";
import type { TileGridPuzzleData } from "../types";
import { rngBelow, rngShuffle, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { levelPaceLive } from "../levelPace";
import { INTERLOCK_PACE_BANK } from "./interlockPaceBank.server";
import { decodeInterlock, encodeInterlock, INTERLOCK_PACE_EASY, INTERLOCK_PLAY, INTERLOCK_PLAY_MISS, judgeInterlock } from "./interlock";
import { INTERLOCK_PLAY_BANK, type InterlockBankEntry } from "./interlockBank.server";
import { playAccuracy, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";

export function interlockPuzzle(level: Level, [grid, crossings]: InterlockBankEntry, rng: () => number, s: (typeof INTERLOCK_PLAY)[Level] = INTERLOCK_PLAY[level]): TileGridPuzzleData {
  const solution = decodeTileGrid(grid, s.size);
  return {
    type: "tilegrid",
    tray: rngShuffle(rng, solution.filter(Boolean)),
    solution,
    tileGridRev: WORD_PLAY_STAMPS.tilegrid!.rev,
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
    size: s.size,
    tiles: s.tiles,
    crossings: crossings.map((cell) => ({ cell, ...(s.letter ? { letter: solution[cell]! } : {}) })),
    ...(s.onDone ? { lightsOnDone: true } : {}),
  };
}

export function dealInterlockPlay(level: Level, seed: number | undefined): TileGridPuzzleData {
  if (level === "easy" && levelPaceLive()) {
    const own = seededRng(wordGameSeed("tilegrid:pace:easy", seed));
    return interlockPuzzle(level, INTERLOCK_PACE_BANK[rngBelow(own, INTERLOCK_PACE_BANK.length)]!, own, INTERLOCK_PACE_EASY);
  }
  const bank = INTERLOCK_PLAY_BANK[level];
  const rng = seededRng(wordGameSeed(`tilegrid:play:${level}`, seed));
  return interlockPuzzle(level, bank[rngBelow(rng, bank.length)]!, rng);
}

/** The live word check: any real word that fits the board (tileGridRev 6; older rounds stop at seven letters). */
export function checkInterlockWord(p: TileGridPuzzleData, raw: string): { valid: boolean; points: number; word: string } {
  const word = String(raw ?? "").trim().toUpperCase();
  return { valid: word.length >= 3 && word.length <= tileGridSize(p) && isWord(word), points: 0, word };
}

export function gradeInterlockPlay(p: TileGridPuzzleData, { answer, msLeft, limitMs }: PlayInput): Graded {
  const size = tileGridSize(p);
  const { cells, failed } = decodeInterlock(answer, size);
  const v = judgeInterlock(p, cells, isWord);
  // Only a full board whose Done really failed counts.
  const misses = failed.filter((f) => {
    const m = judgeInterlock(p, f, isWord);
    return m.placed === tileGridTiles(p) && !m.finished;
  });
  const score = v.finished
    ? playFinish(playSpeed(limitMs - msLeft, limitMs, p.fullByMs ?? limitMs), playAccuracy(misses.length, INTERLOCK_PLAY_MISS), "accuracy")
    : playUnfinished(v.share);
  return {
    answer: encodeInterlock(encodeTileGrid(cells, size), misses.map((m) => encodeTileGrid(m, size))),
    score: score.score,
    isCorrect: v.finished,
    correctCount: v.group.length,
    errors: misses.length,
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: { placed: v.placed, valid: v.finished, wordTiles: v.group.length, countedTiles: v.group.length, groupWords: v.words, crossings: v.filled, crossingsOf: p.crossings?.length ?? 0, misses: misses.length, parts: score.parts, standard: 1 },
  };
}
