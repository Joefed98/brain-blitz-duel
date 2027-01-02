/** Word Thief `thiefRev 2`: the deal and the grade, server only (rules in thief.ts; the replay in wordThief.ts). */
import type { Level } from "@/lib/levels/levels";
import type { Graded } from "../resultShape";
import { encodeThiefLog, type WordThiefPuzzleData } from "../wordThief";
import { replayAnswer, thiefCouldHave, thiefDealProof } from "../wordThief.server";
import { rngBelow, seededRng, wordGameSeed } from "../wordSeed.server";
import type { PlayInput } from "./grade.server";
import { PLAY_SCORE, playFinish, playSpeed, playUnfinished } from "./score";
import { WORD_PLAY_STAMPS } from "./stamps";
import { levelPaceLive } from "../levelPace";
import { THIEF_PACE_EXPERT } from "./thiefPaceBank.server";
import { THIEF_PACE_GOAL, THIEF_PLAY, THIEF_PLAY_LOCK_MS, thiefBestChain } from "./thief";
import { THIEF_PLAY_BANK } from "./thiefBank.server";

export function thiefPuzzle(level: Level, letters: string): WordThiefPuzzleData {
  const s = THIEF_PLAY[level];
  return {
    type: "wordthief",
    thiefRev: WORD_PLAY_STAMPS.wordthief!.rev,
    letters,
    letterCount: letters.length,
    firstMs: s.firstMs,
    everyMs: s.everyMs,
    timeLimitMs: s.timeLimitMs,
    minLen: s.minLen,
    goal: s.goal,
    bonusSpan: s.bonusSpan,
    lockMs: THIEF_PLAY_LOCK_MS,
    fullByMs: s.fullByMs,
    ...(level === "normal" ? {} : { level }),
  };
}

export function dealThiefPlay(level: Level, seed: number | undefined): WordThiefPuzzleData {
  if (levelPaceLive()) {
    // Expert's higher goal is dealt on the feeds whose proof run passes it with every extra point (thief-pace-bank.ts).
    const feeds = level === "expert" ? THIEF_PACE_EXPERT.map((i) => THIEF_PLAY_BANK.expert[i]!) : THIEF_PLAY_BANK[level];
    return { ...thiefPuzzle(level, feeds[rngBelow(seededRng(wordGameSeed(`wordthief:play:${level}`, seed)), feeds.length)]!), goal: THIEF_PACE_GOAL[level] };
  }
  const bank = THIEF_PLAY_BANK[level];
  return thiefPuzzle(level, bank[rngBelow(seededRng(wordGameSeed(`wordthief:play:${level}`, seed)), bank.length)]!);
}

/** An answer replayed and scored (the whole grade but the reveal's extras). */
export function scoreThiefPlay(p: WordThiefPuzzleData, answer: string, latestMs: number) {
  const r = replayAnswer(p, answer, latestMs);
  const s =
    r.reachedMs !== null
      ? playFinish(playSpeed(r.reachedMs, p.timeLimitMs, p.fullByMs), PLAY_SCORE.skill * Math.min(1, (r.points - p.goal) / Math.max(1, p.bonusSpan)), "extra points")
      : playUnfinished(r.points / Math.max(1, p.goal));
  return { r, s };
}

export function gradeThiefPlay(p: WordThiefPuzzleData, { answer, latestMs }: PlayInput): Graded {
  const { r, s } = scoreThiefPlay(p, answer, latestMs);
  // The best the letters held, for the reveal: its grows, and (couldHave) its words.
  const proof = thiefDealProof(p).moves;
  const best = replayAnswer(p, encodeThiefLog(proof), p.timeLimitMs);
  return {
    answer,
    score: s.score,
    isCorrect: r.reachedMs !== null,
    correctCount: r.bank.length,
    errors: r.rejects,
    reactionAvgMs: null,
    storedMs: r.reachedMs !== null ? Math.max(0, p.timeLimitMs - r.reachedMs) : 0,
    extra: {
      words: r.bank,
      points: r.points,
      net: r.points,
      goal: p.goal,
      extraPoints: Math.max(0, r.points - p.goal),
      rejects: r.rejects,
      longest: r.bank.reduce((a, w) => (w.length > a.length ? w : a), ""),
      reachedMs: r.reachedMs,
      grows: r.made.filter((m) => m.from !== null).length,
      chain: thiefBestChain(r.made),
      couldChain: thiefBestChain(best.made),
      couldHave: thiefCouldHave(p, proof),
      inputs: r.diag,
      parts: s.parts,
      standard: 1,
    },
  };
}
