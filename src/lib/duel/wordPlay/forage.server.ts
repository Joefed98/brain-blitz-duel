/** Forage `wordHuntRev 7` and 8: the deal and the grade, server only (rules in forage.ts). */
import { roomFor } from "../longRound";
import type { Level } from "@/lib/levels/levels";
import type { Graded } from "../resultShape";
import type { WordHuntPuzzleData } from "../types";
import { WORDHUNT_PAR_SHARE, wordHuntMinLength } from "../types";
import { checkWordHuntPath, solveBoard, WORDHUNT_ANSWER_CAP } from "../wordHunt.server";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import { levelPaceLive } from "../levelPace";
import { FORAGE_PACE_TARGET, FORAGE_PLAY, forageCoverage, forageTally, forageWorth } from "./forage";
import { FORAGE_PLAY_BANK, type ForageBankEntry } from "./forageBank.server";
import type { PlayInput } from "./grade.server";
import { playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";

export function foragePuzzle(level: Level, [text, golden, target]: ForageBankEntry): WordHuntPuzzleData {
  const s = FORAGE_PLAY[level];
  const grid = [...text].map((c) => (c === "Q" ? "QU" : c));
  const words = solveBoard(grid, golden, s.minLength);
  const totalPoints = words.reduce((sum, w) => sum + w.points, 0);
  return {
    type: "wordhunt",
    grid,
    golden,
    words,
    totalPoints,
    par: Math.max(1, Math.round(totalPoints * WORDHUNT_PAR_SHARE)),
    wordHuntRev: WORD_PLAY_STAMPS.wordhunt!.rev,
    ...(s.minLength === 4 ? {} : { minLength: s.minLength }),
    target,
    lightFor: s.lightFor,
    timeLimitMs: s.timeLimitMs,
    fullByMs: s.fullByMs,
  };
}

export function dealForagePlay(level: Level, seed: number | undefined): WordHuntPuzzleData {
  const bank = FORAGE_PLAY_BANK[level];
  const p = foragePuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`wordhunt:play:${level}`, seed)), bank.length)]!);
  return levelPaceLive() ? { ...p, target: Math.round((p.target! * FORAGE_PACE_TARGET[level]) / 5) * 5 } : p;
}

/** The words an answer really holds, oldest first, each spelling once (the first trace of it counts). */
export function forageWords(p: WordHuntPuzzleData, answer: string): { word: string; path: number[] }[] {
  const out: { word: string; path: number[] }[] = [];
  const seen: string[] = [];
  for (const entry of answer.slice(0, roomFor(WORDHUNT_ANSWER_CAP)).split(",").reverse()) {
    const path = (entry.split(":")[1] ?? "").split("-").map((c) => Number.parseInt(c, 10)).filter(Number.isFinite);
    const verdict = checkWordHuntPath(p.grid, path, seen, wordHuntMinLength(p));
    if (!verdict.valid) continue;
    seen.push(verdict.word);
    out.push({ word: verdict.word, path });
  }
  return out;
}

export function gradeForagePlay(p: WordHuntPuzzleData, { answer, msLeft, limitMs, drafts }: PlayInput): Graded {
  const words = forageWords(p, answer);
  const paths = words.map((w) => w.path);
  const t = forageTally(p, paths);
  const end = limitMs - msLeft;
  // The time the target was first reached: the first draft that holds it (the finish when no drafts came: every wordHuntRev 7 round).
  const first = t.reached ? drafts?.find((d) => forageTally(p, forageWords(p, d.draft).map((w) => w.path)).reached) : undefined;
  const reachedMs = first ? Math.min(first.t, end) : end;
  const s = t.reached ? playFinish(playSpeed(reachedMs, limitMs, p.fullByMs ?? limitMs), forageCoverage(p, t.lit), "coverage") : playUnfinished(t.value / Math.max(1, p.target ?? 1));
  const worth = words.map((w) => ({ ...w, ...forageWorth(p.grid, w.path, p.golden) }));
  return {
    answer: words.map((w) => w.word).join(","),
    score: s.score,
    isCorrect: t.reached,
    correctCount: words.length,
    errors: null,
    reactionAvgMs: null,
    storedMs: msLeft,
    extra: {
      words: words.map((w) => w.word),
      paths,
      value: t.value,
      target: p.target,
      lit: t.lit,
      tiles: p.grid.length,
      allLit: t.lit >= p.grid.length,
      goldWords: worth.filter((w) => w.gold).map((w) => w.word),
      longWords: worth.filter((w) => w.word.length >= 6).length,
      ...(t.reached ? { reachedAtMs: reachedMs } : {}),
      parts: s.parts,
      standard: 1,
    },
  };
}
