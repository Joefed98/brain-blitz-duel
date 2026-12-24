/**
 * Strikeout `strikeoutRev 10` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/strikeout.md), shared by the
 * phone and the server, pure. Five words on the board at once, played in any order:
 *
 * - a letter guessed on a word ("2R") shows every copy in that word; a miss costs a strike;
 * - a vowel guess uses one of that word's vowel allowance, right or wrong; Solve stays open with none left;
 * - Solve ("2BLANKET") names the whole word; a real word that is wrong costs a strike, one that is not a word nothing;
 * - once a round one consonant can be shared ("*T"): it is tried on every unfinished word that has not had it yet. A hit
 *   in any of them is a hit; a miss in all of them costs one strike;
 * - every wrong letter, wrong Solve or shared miss also costs 2 of the 20 accuracy points.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import type { SoView } from "../strikeout";
import type { StrikeoutPuzzleData } from "../types";
import { playScoreHelp } from "./score";

export const STRIKEOUT_WORDS = 5;
const VOWELS = "AEIOU";
export const isVowel = (letter: string): boolean => VOWELS.includes(letter);

/**
 * Trial (Joe's tuning): each level's starting letters (the first always; `givens` in all on a seven- and an eight-letter
 * word), vowel guesses a word, strikes, clock and full-speed time. `overlap`: words that must share one opening pattern
 * (same length, same first letter), with one consonant hidden in `common` or more words. `family`: how many other everyday
 * words of its length and first letter, at most three letters different, every word must have.
 */
export const STRIKEOUT_PLAY: Readonly<
  Record<Level, { givens: readonly [seven: number, eight: number]; vowels: number; strikes: number; overlap: number; common: number; family: number; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { givens: [4, 4], vowels: 4, strikes: 14, overlap: 0, common: 0, family: 0, timeLimitMs: 120_000, fullByMs: 45_000 },
  normal: { givens: [3, 2], vowels: 3, strikes: 12, overlap: 0, common: 0, family: 0, timeLimitMs: 100_000, fullByMs: 45_000 },
  hard: { givens: [1, 1], vowels: 2, strikes: 12, overlap: 2, common: 3, family: 0, timeLimitMs: 100_000, fullByMs: 50_000 },
  expert: { givens: [1, 1], vowels: 2, strikes: 12, overlap: 0, common: 0, family: 2, timeLimitMs: 70_000, fullByMs: 50_000 },
};
/** Accuracy points a wrong letter, a wrong Solve or a shared miss costs. */
export const STRIKEOUT_PLAY_MISS = 2;
/** Shared consonant guesses a round. */
export const STRIKEOUT_PLAY_SHARES = 1;

const MAX_ACTIONS = 250;

export type StrikeAction = { kind: "guess"; word: number; letter: string } | { kind: "share"; letter: string } | { kind: "solve"; word: number; guess: string };

export const strikeToken = (a: StrikeAction): string => (a.kind === "share" ? `*${a.letter}` : `${a.word}${a.kind === "guess" ? a.letter : a.guess}`);
export const encodeStrikes = (actions: readonly StrikeAction[]): string => actions.map(strikeToken).join(",");
export function decodeStrikes(answer: string): StrikeAction[] {
  const out: StrikeAction[] = [];
  for (const raw of String(answer ?? "").split(",").slice(0, MAX_ACTIONS)) {
    const t = raw.trim().toUpperCase();
    if (/^\*[A-Z]$/.test(t)) out.push({ kind: "share", letter: t[1]! });
    else if (/^[0-4][A-Z]$/.test(t)) out.push({ kind: "guess", word: Number(t[0]), letter: t[1]! });
    else if (/^[0-4][A-Z]{3,10}$/.test(t)) out.push({ kind: "solve", word: Number(t[0]), guess: t.slice(1) });
  }
  return out;
}

export type StrikeOutcome = "hit" | "miss" | "right" | "wrong" | "notword" | "ignored" | "vowels";

export interface StrikeReplay {
  revealed: boolean[][];
  given: boolean[][];
  /** Letters tried on each word (its own guesses and the shared one), in order. */
  tried: string[];
  vowelsUsed: number[];
  solved: boolean[];
  sharesLeft: number;
  strikes: number;
  done: boolean;
  over: boolean;
  effective: StrikeAction[];
  outcomes: StrikeOutcome[];
}

export interface StrikeRules {
  maxStrikes: number;
  maxVowels: number;
}
export const strikeRules = (p: Pick<StrikeoutPuzzleData, "maxStrikes" | "maxVowels">): StrikeRules => ({ maxStrikes: p.maxStrikes ?? STRIKEOUT_PLAY.normal.strikes, maxVowels: p.maxVowels ?? STRIKEOUT_PLAY.normal.vowels });

/** True when a word already has this letter tried or showing (`row`: the word as it shows, "_" for hidden). */
export const letterKnown = (row: string, tried: string, letter: string): boolean => row.includes(letter) || tried.includes(letter);

/** The unfinished words a shared guess of `letter` would be tried on. */
export function shareRows(rows: readonly string[], tried: readonly string[], letter: string): number[] {
  return rows.flatMap((row, w) => (row.includes("_") && !letterKnown(row, tried[w] ?? "", letter) ? [w] : []));
}

export function replayStrikes(words: readonly string[], givens: readonly string[], actions: readonly StrikeAction[], isWord: (word: string) => boolean, rules: StrikeRules): StrikeReplay {
  const target = words.map((w) => w.toUpperCase());
  const given = target.map((w, k) => [...w].map((_, i) => (givens[k]?.[i] ?? "_") !== "_"));
  const s: StrikeReplay = {
    revealed: given.map((r) => [...r]),
    given,
    tried: target.map(() => ""),
    vowelsUsed: target.map(() => 0),
    solved: target.map(() => false),
    sharesLeft: STRIKEOUT_PLAY_SHARES,
    strikes: 0,
    done: target.length === 0,
    over: false,
    effective: [],
    outcomes: [],
  };
  const row = (w: number) => [...target[w]!].map((ch, i) => (s.revealed[w]![i] ? ch : "_")).join("");
  /** Tries a letter on a word: true on a hit. */
  const reveal = (w: number, letter: string): boolean => {
    s.tried[w] += letter;
    let hit = false;
    [...target[w]!].forEach((ch, i) => {
      if (ch === letter) hit = s.revealed[w]![i] = true;
    });
    if (s.revealed[w]!.every(Boolean)) s.solved[w] = true;
    return hit;
  };
  for (const a of actions) {
    if (s.done || s.over) {
      s.outcomes.push("ignored");
      continue;
    }
    if (a.kind === "share") {
      const at = isVowel(a.letter) || s.sharesLeft < 1 ? [] : shareRows(target.map((_, w) => row(w)), s.tried, a.letter);
      if (!at.length) {
        s.outcomes.push("ignored");
        continue;
      }
      s.sharesLeft--;
      const hit = at.map((w) => reveal(w, a.letter)).some(Boolean);
      if (!hit) s.strikes++;
      s.outcomes.push(hit ? "hit" : "miss");
    } else if (!target[a.word] || s.solved[a.word]) {
      s.outcomes.push("ignored");
      continue;
    } else if (a.kind === "guess") {
      if (letterKnown(row(a.word), s.tried[a.word]!, a.letter)) {
        s.outcomes.push("ignored");
        continue;
      }
      if (isVowel(a.letter)) {
        if (s.vowelsUsed[a.word]! >= rules.maxVowels) {
          s.outcomes.push("vowels");
          continue;
        }
        s.vowelsUsed[a.word]!++;
      }
      const hit = reveal(a.word, a.letter);
      if (!hit) s.strikes++;
      s.outcomes.push(hit ? "hit" : "miss");
    } else {
      const word = target[a.word]!;
      if (a.guess.length !== word.length) {
        s.outcomes.push("ignored");
        continue;
      }
      if (a.guess !== word && !isWord(a.guess)) {
        s.outcomes.push("notword");
        continue;
      }
      if (a.guess === word) {
        s.revealed[a.word] = s.revealed[a.word]!.map(() => true);
        s.solved[a.word] = true;
        s.outcomes.push("right");
      } else {
        s.strikes++;
        s.outcomes.push("wrong");
      }
    }
    s.effective.push(a);
    s.done = s.solved.every(Boolean);
    s.over = !s.done && s.strikes >= rules.maxStrikes;
  }
  return s;
}

/** The unfinished round's share: solved words, plus each other word's newly uncovered letters over those it hid. */
export function strikeShare(s: StrikeReplay): number {
  if (!s.solved.length) return 0;
  const each = s.solved.map((on, w) => {
    if (on) return 1;
    const hidden = s.given[w]!.filter((g) => !g).length;
    return hidden ? s.revealed[w]!.filter((r, i) => r && !s.given[w]![i]).length / hidden : 0;
  });
  return each.reduce((a, b) => a + b, 0) / each.length;
}

/** What the phone may see after an action: only tiles already earned. */
export interface StrikePlayView {
  /** Letters tried on each word. */
  tried: string[];
  /** Vowel guesses left on each word. */
  vowels: number[];
  sharesLeft: number;
  /** Words solved. */
  solved: number;
}
export function strikeView(words: readonly string[], s: StrikeReplay, count: number, rules: StrikeRules): SoView {
  return {
    rows: words.map((w, k) => [...w.toUpperCase()].map((ch, i) => (s.revealed[k]![i] ? ch : "_")).join("")),
    hits: "",
    misses: "",
    strikes: s.strikes,
    done: s.done,
    over: s.over,
    last: s.outcomes.at(-1) ?? null,
    count,
    play: { tried: [...s.tried], vowels: s.vowelsUsed.map((n) => Math.max(0, rules.maxVowels - n)), sharesLeft: s.sharesLeft, solved: s.solved.filter(Boolean).length },
  };
}

const N = STRIKEOUT_PLAY.normal;
const E = STRIKEOUT_PLAY.easy;
const H = STRIKEOUT_PLAY.hard;
const X = STRIKEOUT_PLAY.expert;

/** The round intro's score line. */
export const STRIKEOUT_PLAY_INTRO = "Solve all five words; bonuses for speed and for few strikes. Up to {max}.";

/** The "?" help and the round intro (strikeoutRev 10). */
export const STRIKEOUT_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: `Work out five long words before you run out of strikes (${N.strikes} on Normal).`,
  how: [
    { action: "Tap a word, then a letter", detail: "to show every copy in that word. Switch words whenever you like." },
    { action: "Share", detail: "a letter tries one consonant on every unfinished word, once a round." },
    { action: "Solve", detail: "to name the whole word. A wrong letter or word is a strike." },
    { action: "Sharing:", detail: "tap Share a letter and pick a consonant. The words it will be tried on light up; tap the button again to confirm, or Cancel. A hit in any word is a hit; a miss in all of them is one strike.", helpOnly: true },
    { action: "Vowels are A E I O U.", detail: `Each word allows ${N.vowels} vowel guesses on Normal, right or wrong. A shared guess never uses one, and Solve stays open with none left.`, helpOnly: true },
    { action: "Letters already tried", detail: "on a word, or showing in it, are switched off.", helpOnly: true },
    { action: "Solve:", detail: "type the missing letters, then Solve. It must be a real word (others are refused for free).", helpOnly: true },
    { action: "Strikes", detail: "are shared by all five words. The last one ends the round.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy shows ${E.givens[0]} letters of every word, with ${E.vowels} vowel guesses, ${E.strikes} strikes and ${E.timeLimitMs / 1000} seconds; Normal the first letter and one or two more; Hard only the first letter, ${H.vowels} vowel guesses and words that open alike, ${H.timeLimitMs / 1000} seconds; Expert the same with words that have close look-alikes, ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "solve all five words",
    fullByMs: N.fullByMs,
    skill: { label: "Accuracy", how: `all of it, less ${STRIKEOUT_PLAY_MISS} for each wrong letter, wrong word or shared miss` },
    unfinished: "words solved, plus the share of hidden letters shown in the others",
  }),
};
