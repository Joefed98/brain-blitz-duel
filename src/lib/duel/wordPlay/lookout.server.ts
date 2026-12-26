/** Lookout `wordSearchRev 8`: the deal and the grade, server only (rules in lookout.ts). */
import type { Level } from "@/lib/levels/levels";
import { isEverydayWord } from "../dictionary.server";
import type { Graded } from "../resultShape";
import type { WordSearchPuzzleData } from "../types";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import { wsEncode, wsLine } from "../wordSearch";
import type { PlayInput } from "./grade.server";
import { gapsOf, LOOKOUT_PLAY, LOOKOUT_PLAY_MISS, replayLookout } from "./lookout";
import { LOOKOUT_PLAY_BANK, type LookoutBankEntry } from "./lookoutBank.server";
import { defensibleSpacings } from "./lookoutLines.server";
import { playAccuracy, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";

export function lookoutPuzzle(level: Level, [category, message, grid, words]: LookoutBankEntry): WordSearchPuzzleData {
  const s = LOOKOUT_PLAY[level];
  const parts = message.split(" ");
  return {
    type: "wordsearch",
    wordSearchRev: WORD_PLAY_STAMPS.wordsearch!.rev,
    size: s.cols,
    ...(s.rows === s.cols ? {} : { rows: s.rows }),
    grid,
    category,
    wordCount: words.length,
    ...(s.chips ? { wordLengths: words.map(([w]) => w.length) } : {}),
    placements: words.map(([word, a, b]) => ({ word, cells: wsLine(a, b, s.cols, s.rows)! })),
    ...(s.guide === "lengths" ? { messageLengths: parts.map((w) => w.length) } : s.guide === "count" ? { messageWords: parts.length } : {}),
    messages: defensibleSpacings(message, isEverydayWord),
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
  };
}

export function dealLookoutPlay(level: Level, seed: number | undefined): WordSearchPuzzleData {
  const bank = LOOKOUT_PLAY_BANK[level];
  return lookoutPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`wordsearch:play:${level}`, seed)), bank.length)]!);
}

/** When the last listed word was found: the first draft that holds them all (the finish when no drafts came). */
function searchEndMs(p: WordSearchPuzzleData, { drafts, limitMs, msLeft }: PlayInput): number {
  const end = limitMs - msLeft;
  const first = drafts?.find((d) => replayLookout(p, d.draft).finished);
  return first ? Math.min(first.t, end) : end;
}

export function gradeLookoutPlay(p: WordSearchPuzzleData, input: PlayInput): Graded {
  const r = replayLookout(p, input.answer);
  const total = p.placements?.length ?? 0;
  const foundAt = r.finished ? searchEndMs(p, input) : null;
  const s =
    foundAt !== null
      ? playFinish(playSpeed(foundAt, input.limitMs, p.fullByMs ?? input.limitMs), r.spacedRight ? playAccuracy(r.failed, LOOKOUT_PLAY_MISS) : 0, "message")
      : playUnfinished(total ? r.found.length / total : 0);
  return {
    answer: input.answer,
    score: s.score,
    isCorrect: r.finished,
    correctCount: r.found.length,
    errors: r.failed,
    reactionAvgMs: null,
    storedMs: input.msLeft,
    extra: { found: r.found.length, total, wrong: r.wrong, checks: r.failed + (r.spacedRight ? 1 : 0), failed: r.failed, spaced: r.spacedRight, ...(foundAt !== null ? { foundAtMs: foundAt } : {}), parts: s.parts, standard: 1 },
  };
}

/** The board played out: every listed word, then the message's own spacing (for the checks). */
export const lookoutSolution = (p: WordSearchPuzzleData): { drags: string; gaps: number[] } => ({ drags: wsEncode((p.placements ?? []).map((x) => x.cells)), gaps: gapsOf(p.messages?.[0] ?? "") });
