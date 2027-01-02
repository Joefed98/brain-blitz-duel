/**
 * Word Thief `thiefRev 2` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/wordthief.md), shared by the phone
 * and the server, pure. The feed, the word values and growing stay as they were (wordThief.ts, whose replay reads the
 * stamp); what changes:
 *
 * - A refused word costs no points, now or later: it only locks Enter for a moment (`lockMs`, held by the replay too).
 * - A word counts once: once grown into another it can't be banked again.
 * - 30 for when the bank first reached the goal, 20 for points past it. The run goes on until those are all in, or time.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import { THIEF_MAX_LEN, thiefPoints, type WordThiefPuzzleData } from "../wordThief";
import { playScoreHelp } from "./score";

/** Trial (Joe's tuning): each level's feed, clock, shortest word, goal, extra points and full-speed time. */
export const THIEF_PLAY: Readonly<
  Record<Level, { letters: number; firstMs: number; everyMs: number; timeLimitMs: number; minLen: number; rare: string; goal: number; bonusSpan: number; fullByMs: number }>
> = {
  easy: { letters: 20, firstMs: 1_500, everyMs: 2_600, timeLimitMs: 90_000, minLen: 3, rare: "", goal: 8, bonusSpan: 6, fullByMs: 50_000 },
  normal: { letters: 24, firstMs: 1_500, everyMs: 2_400, timeLimitMs: 90_000, minLen: 3, rare: "", goal: 12, bonusSpan: 6, fullByMs: 55_000 },
  hard: { letters: 26, firstMs: 1_500, everyMs: 2_200, timeLimitMs: 80_000, minLen: 4, rare: "JXZ", goal: 13, bonusSpan: 5, fullByMs: 55_000 },
  expert: { letters: 28, firstMs: 1_500, everyMs: 2_000, timeLimitMs: 75_000, minLen: 4, rare: "JQXZ", goal: 15, bonusSpan: 5, fullByMs: 55_000 },
};
/** The goals on the level pace (paceRev 1, 2 Jan 2027, levelPace.ts): Easy's a beginner reaches, Expert's a good player often misses. */
export const THIEF_PACE_GOAL: Readonly<Record<Level, number>> = { easy: 7, normal: 12, hard: 13, expert: 17 };
/** Trial: how long a refused word locks Enter. */
export const THIEF_PLAY_LOCK_MS = 600;

/** What a word would add now, or why it can't be sent (nothing the dictionary knows). */
export function thiefOffer(p: Pick<WordThiefPuzzleData, "minLen">, word: string, from: string | null, made: ReadonlySet<string>): { gain: number } | { why: string } {
  if (word.length < p.minLen) return { why: `${p.minLen} letters or more` };
  if (word.length > THIEF_MAX_LEN) return { why: `${THIEF_MAX_LEN} letters at most` };
  if (made.has(word)) return { why: `You’ve already banked ${word}` };
  if (from && word.startsWith(from)) return { why: "Mix the letters: adding to the end doesn’t count" };
  return { gain: thiefPoints(word) - (from ? thiefPoints(from) : 0) };
}

/** The longest line of grows in a run (CAT → CART → TRACE), best value first; empty without a grow. */
export function thiefBestChain(made: readonly { slot: number; word: string; from: string | null }[]): string[] {
  const chains = new Map<number, string[]>();
  for (const m of made) chains.set(m.slot, m.from === null ? [m.word] : [...(chains.get(m.slot) ?? []), m.word]);
  const worth = (c: readonly string[]) => c.length * 100 + thiefPoints(c[c.length - 1]!);
  return [...chains.values()].filter((c) => c.length > 1).sort((a, b) => worth(b) - worth(a))[0] ?? [];
}

const N = THIEF_PLAY.normal;
const E = THIEF_PLAY.easy;
const H = THIEF_PLAY.hard;
const X = THIEF_PLAY.expert;

/** The round intro's score line. */
export const THIEF_PLAY_INTRO = "Reach the goal; bonuses for speed and for points past it. Up to {max}.";

/** The "?" help and the round intro (thiefRev 2). */
export const THIEF_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Make words as letters arrive, then grow them longer.",
  how: [
    { action: "Tap letters,", detail: `then Enter, to bank a word of ${N.minLen} or more letters (${H.minLen} on Hard and Expert).` },
    { action: "Tap a banked word", detail: "to grow it: use all its letters and new ones, mixed up (CAT → CART → TRACE)." },
    { action: "Longer words", detail: "are worth more: 3 letters 1, 4 letters 2, 5 letters 4, 6 letters 6, 7 letters 9." },
    { action: "Before you Enter,", detail: "you see what the word adds. A grown word takes the old one’s place.", helpOnly: true },
    { action: "A grow must mix the letters:", detail: "adding to the end (TRACE → TRACED) doesn’t count; TRACE → CRATER does.", helpOnly: true },
    { action: "Each word counts once,", detail: "even after it has been grown into another.", helpOnly: true },
    { action: "A wrong word", detail: `costs no points: Enter only waits ${THIEF_PLAY_LOCK_MS / 1000} seconds.`, helpOnly: true },
    { action: "Past the goal,", detail: `keep going: ${N.bonusSpan} more points fill the extra points (${H.bonusSpan} on Hard and Expert). Done stops early.`, helpOnly: true },
    { action: "Everyone gets", detail: "the same letters at the same moments.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy has ${E.letters} letters and asks for ${E.goal} points; Hard has ${H.letters}, J, X and Z among them, words of ${H.minLen} letters or more, ${H.goal} points in ${H.timeLimitMs / 1000} seconds; Expert has ${X.letters}, Q too, ${X.goal} points in ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "reach the goal",
    levels: THIEF_PLAY,
    what: "reach it",
    skill: { label: "Extra points", how: `your points past the goal, all of it at ${N.bonusSpan} more (${H.bonusSpan} on Hard and Expert)` },
    unfinished: "your points against the goal",
  }),
};
