/**
 * Word Thief's kit players (Dec 2026, the first half): figures only, never targets. Each kit person knows a share of
 * the word list by length (nested: a stronger kit knows every word a weaker one does), takes a seeded time per move,
 * sometimes doesn't see a grow, sometimes sends a word that isn't one (a rejected try), and plays the best move it
 * sees as soon as the letters allow. "random" taps 3–5 random pool letters every 1.5 s; "spam" 3–7 every 0.5 s;
 * "perfect" is the deal's own oracle line.
 */
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";
import {
  THIEF_MAX_LEN,
  encodeThiefLog,
  thiefArrivalMs,
  thiefPoolLetters,
  thiefPool,
  type ThiefMove,
  type WordThiefPuzzleData,
} from "../src/lib/duel/wordThief";
import { thiefDealProof, thiefMovesFrom, thiefWords, replayAnswer, type ThiefWord } from "../src/lib/duel/wordThief.server";

export const THIEF_KIT_LEVELS = ["nothing", "random", "spam", "weak", "average", "good", "great", "near", "perfect"] as const;
export type ThiefKitLevel = (typeof THIEF_KIT_LEVELS)[number];

interface Person {
  /** Share of the list known, by length 3..7. */
  known: [number, number, number, number, number];
  moveMs: number;
  moveSd: number;
  /** Chance a grow is spotted when one is open. */
  grow: number;
  /** Chance the move made is not the best seen but the next. */
  slip: number;
  /** Chance a move is preceded by a try that isn't a word. */
  wrong: number;
}

export const THIEF_PEOPLE: Record<"weak" | "average" | "good" | "great" | "near", Person> = {
  weak: { known: [0.5, 0.3, 0.15, 0.06, 0.02], moveMs: 7000, moveSd: 2500, grow: 0.25, slip: 0.4, wrong: 0.35 },
  average: { known: [0.7, 0.5, 0.3, 0.15, 0.06], moveMs: 5000, moveSd: 1800, grow: 0.45, slip: 0.3, wrong: 0.2 },
  good: { known: [0.85, 0.7, 0.5, 0.3, 0.15], moveMs: 3800, moveSd: 1300, grow: 0.65, slip: 0.2, wrong: 0.12 },
  great: { known: [0.95, 0.85, 0.7, 0.5, 0.3], moveMs: 2800, moveSd: 900, grow: 0.8, slip: 0.12, wrong: 0.06 },
  near: { known: [1, 0.95, 0.85, 0.7, 0.5], moveMs: 2000, moveSd: 600, grow: 0.92, slip: 0.05, wrong: 0.02 },
};

function wordHash(w: string): number {
  let h = 2166136261;
  for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 16777619) >>> 0;
  return (h >>> 0) / 0x1_0000_0000;
}

const vocabCache = new Map<string, ThiefWord[]>();
function vocabOf(kit: keyof typeof THIEF_PEOPLE): ThiefWord[] {
  let v = vocabCache.get(kit);
  if (!v) {
    const known = THIEF_PEOPLE[kit].known;
    v = thiefWords().filter((x) => wordHash(x.w) < known[Math.min(x.w.length, THIEF_MAX_LEN) - 3]!);
    vocabCache.set(kit, v);
  }
  return v;
}

function randomTries(p: WordThiefPuzzleData, seed: number, everyMs: number, maxLen: number): ThiefMove[] {
  const rng = seededRng(saltSeed(seed, `thief-random-${everyMs}`));
  const moves: ThiefMove[] = [];
  const bank: string[] = [];
  for (let t = p.firstMs + everyMs; t < p.timeLimitMs - 200; t += everyMs) {
    const pool = thiefPoolLetters(p, bank, t);
    const n = Math.min(pool.length, 3 + rng.below(maxLen - 2));
    if (n < 3) continue;
    const word = rng.shuffle(pool).slice(0, n).map((x) => x.letter).join("");
    moves.push({ slot: null, word, ms: t });
    // The kit learns nothing from the server; a lucky word stays in its bank as the server's would.
    const r = replayAnswer(p, encodeThiefLog(moves), p.timeLimitMs);
    bank.splice(0, bank.length, ...r.bank);
  }
  return moves;
}

export function thiefKitMoves(p: WordThiefPuzzleData, kit: ThiefKitLevel, seed: number): ThiefMove[] {
  if (kit === "nothing") return [];
  if (kit === "random") return randomTries(p, seed, 1500, 5);
  if (kit === "spam") return randomTries(p, seed, 500, 7);
  if (kit === "perfect") return thiefDealProof(p).moves;
  const person = THIEF_PEOPLE[kit];
  const vocab = vocabOf(kit);
  const rng = seededRng(saltSeed(seed, `thief-kit-${kit}`));
  const moves: ThiefMove[] = [];
  const bank: string[] = [];
  const end = p.timeLimitMs - 300;
  let t = 0;
  for (let k = 0; k < p.letters.length; k++) {
    t = Math.max(t, thiefArrivalMs(p, k));
    for (;;) {
      const options = thiefMovesFrom(p, bank, thiefPool(p, bank, t), vocab, rng.next() < person.grow).filter((c) => c.gain > 0);
      if (!options.length) break;
      const think = Math.max(600, Math.round(person.moveMs + (rng.next() * 2 - 1) * person.moveSd));
      if (t + think > end) break;
      t += think;
      if (rng.next() < person.wrong) {
        // A near miss: the move's word with two letters swapped, usually not a word.
        const w = options[0]!.word;
        const bad = w.length > 3 ? w[1] + w[0] + w.slice(2) : w.split("").reverse().join("");
        moves.push({ slot: options[0]!.slot, word: bad, ms: t - 300 });
      }
      const pick = rng.next() < person.slip && options.length > 1 ? options[1]! : options[0]!;
      moves.push({ slot: pick.slot, word: pick.word, ms: t });
      // The bank as the server has it (a near miss may have been a word after all).
      bank.splice(0, bank.length, ...replayAnswer(p, encodeThiefLog(moves), p.timeLimitMs).bank);
      if (k + 1 < p.letters.length && t >= thiefArrivalMs(p, k + 1)) break;
    }
  }
  return moves;
}

export function thiefKitLog(p: WordThiefPuzzleData, kit: ThiefKitLevel, seed: number): string {
  return encodeThiefLog(thiefKitMoves(p, kit, seed));
}
