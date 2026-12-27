/**
 * Attempts a player is told something about while the round runs (Strikeout, Swapword, Codebreaker, Safe Cracker, Word
 * Thief), on a round dealt with the fair-play rule (fairRule.ts; docs/rated/fair-play.md; the audit's finding 6). The
 * server keeps each list before it answers, so what was learnt from an attempt is paid for: the list only ever grows, a
 * verdict on one that goes back on it isn't given, and the round is graded on the list kept.
 *
 * A retry of the same list, or a shorter one that arrives late, is answered as ever and costs nothing. Word Thief is
 * never refused (its list doesn't survive a reload): its wrong tries stay in the graded list instead. Server only.
 */
import { CODEBREAKER_LOG_PREFIX } from "./codebreaker";
import { isWord } from "./dictionary.server";
import { isSafeSlips } from "./logicDec22/safeRules";
import type { PuzzleData } from "./types";
import { decodeStrikes, encodeStrikes, replayStrikes, strikeRules } from "./wordPlay/strikeout";
import { usesWordPlay } from "./wordPlay/stamps";
import { THIEF_LOG_PREFIX, decodeThiefLog, encodeThiefMove, isWordThiefPuzzle, replayThief } from "./wordThief";
import { isThiefWord } from "./wordThief.server";

const items = (text: string): string[] => text.split(",").map((x) => x.trim()).filter(Boolean);
const afterPrefix = (text: string, prefix: string): string => (text.startsWith(prefix) ? text.slice(prefix.length) : "");

/** The attempts in a move list, in order; null for a game that is told nothing it could use. */
export function attemptsOf(puzzle: PuzzleData, moves: string): string[] | null {
  switch (puzzle.type) {
    case "strikeout":
      // A word that isn't one costs nothing, and the phone takes it back out of its list: it isn't an attempt here either.
      if (!usesWordPlay(puzzle, "strikeout")) return null;
      return items(encodeStrikes(replayStrikes(puzzle.words ?? [], puzzle.givens ?? [], decodeStrikes(moves), isWord, strikeRules(puzzle)).effective));
    case "swapword": return items(moves);
    case "codebreaker": return items(afterPrefix(moves, CODEBREAKER_LOG_PREFIX));
    case "safe": return isSafeSlips(puzzle) ? [...(moves.split("|")[0] ?? "").matchAll(/[a-z]/g)].map((m) => m[0]) : null;
    case "wordthief": return items(afterPrefix(moves, THIEF_LOG_PREFIX));
    default: return null;
  }
}

/** Word Thief's lists aren't held to one another; its wrong tries are counted (`gradedAttempts`). */
export const attemptsMayRestart = (puzzle: PuzzleData): boolean => puzzle.type === "wordthief";

/** As commit_moves compares them: each attempt ended by a comma. */
export const attemptList = (attempts: readonly string[]): string => attempts.map((a) => `${a},`).join("");

/** The answer to grade: as sent when it carries every attempt kept (`kept`, in the order they were kept), else the kept list. */
export function gradedAttempts(puzzle: PuzzleData, answer: string, kept: readonly string[]): string {
  const sent = attemptsOf(puzzle, answer);
  const last = kept.at(-1);
  if (sent === null || !last) return answer;
  if (isWordThiefPuzzle(puzzle)) {
    const missing = new Set<string>();
    for (const list of kept) {
      const { moves } = decodeThiefLog(THIEF_LOG_PREFIX + items(list).join(","), Infinity);
      replayThief(puzzle, moves, isThiefWord).verdicts.forEach((v, i) => {
        const token = encodeThiefMove(moves[i]!);
        if (v !== "ok" && v !== "wait" && !sent.includes(token)) missing.add(token);
      });
    }
    if (missing.size === 0) return answer;
    const at = (token: string) => Number(token.slice(token.lastIndexOf("@") + 1));
    return THIEF_LOG_PREFIX + [...missing, ...sent].sort((a, b) => at(a) - at(b)).join(",");
  }
  if (attemptList(sent).startsWith(last)) return answer;
  const own = items(last);
  switch (puzzle.type) {
    case "codebreaker": return CODEBREAKER_LOG_PREFIX + own.join(",");
    // The codes it tried and the dials as they stand are its own answer, after every slip it opened.
    case "safe": return `${own.join("")}${[...(answer.split("|")[0] ?? "").matchAll(/T\d+/g)].map((m) => m[0]).join("")}|${answer.split("|")[1] ?? ""}`;
    default: return own.join(",");
  }
}
