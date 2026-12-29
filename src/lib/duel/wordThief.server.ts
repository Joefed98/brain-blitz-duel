/**
 * Word Thief's server half (Dec 2026, thiefRev 1): the word list, the deal (the letter feed from the room seed, proved
 * by the oracle), the live move check and the oracle itself. Server only: the word list never reaches the phone.
 *
 * Words: answerWords (dictionary.server.ts: common words, British spellings, no plurals or -s verb forms, no proper
 * nouns), 3 to 7 letters (the lengths that list holds). No plurals also means no growing CAT into CATS.
 */
import type { Level } from "@/lib/levels/levels";
import { answerWords } from "./dictionary.server";
import { saltSeed, seededRng, type SeededRng } from "./seededRng";
import {
  THIEF_MAX_LEN,
  THIEF_REV,
  countsOf,
  decodeThiefLog,
  encodeThiefLog,
  replayThief,
  thiefArrivalMs,
  thiefArrivedBy,
  thiefPoints,
  thiefPool,
  type ThiefMove,
  type ThiefView,
  type WordThiefPuzzleData,
} from "./wordThief";
import { thiefLevelOf, type ThiefLevel } from "./wordThiefLevels";

// ── Words ────────────────────────────────────────────────────────────────────

export interface ThiefWord {
  w: string;
  c: Int16Array;
  /** Letters present, one bit each. */
  mask: number;
  pts: number;
}

let words: ThiefWord[] | null = null;
let wordSet: Set<string> | null = null;

export function thiefWords(): ThiefWord[] {
  if (words) return words;
  const list: ThiefWord[] = [];
  for (let n = 3; n <= THIEF_MAX_LEN; n++) {
    for (const w of answerWords(n)) list.push({ w, c: countsOf(w), mask: maskOf(w), pts: thiefPoints(w) });
  }
  words = list;
  return list;
}

export function isThiefWord(w: string): boolean {
  wordSet ??= new Set(thiefWords().map((x) => x.w));
  return wordSet.has(w.toUpperCase());
}

function maskOf(w: string): number {
  let m = 0;
  for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - 65);
  return m;
}

function maskOfCounts(c: Int16Array): number {
  let m = 0;
  for (let i = 0; i < 26; i++) if (c[i]! > 0) m |= 1 << i;
  return m;
}

// ── The live check ───────────────────────────────────────────────────────────

/** The phone's live check: the move list so far replayed; the view says only what each of its own tries did. */
/**
 * The live check (moves.server.ts), on the server's own round clock (`elapsedMs`: the room's phase start, the async
 * round's started_at, practice's sealed start token; null when there is no clock, so no letter at all). The replay runs
 * on the feed cut at the letters arrived by then, so no answer can hold, use or hint at a later letter, whatever ms a
 * phone claims for its moves; moves dated past the clock (with LIVE_SLACK_MS for a phone's clock running ahead) are
 * left out. The stored grade is apart: it replays the whole list against the whole feed (the grader).
 */
export const THIEF_LIVE_SLACK_MS = 2_000;

export function checkThiefMoves(p: WordThiefPuzzleData, answer: string, elapsedMs: number | null): ThiefView {
  const clock = elapsedMs !== null && Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : -1;
  const arrived = clock < 0 ? 0 : thiefArrivedBy(p, clock);
  const feed = p.letters.slice(0, arrived);
  const cut: WordThiefPuzzleData = { ...p, letters: feed, letterCount: feed.length };
  const r = replayAnswer(cut, answer, clock < 0 ? -1 : Math.min(p.timeLimitMs, clock + THIEF_LIVE_SLACK_MS));
  const over = clock >= p.timeLimitMs;
  return {
    type: "wordthief",
    verdicts: r.verdicts,
    bank: r.bank,
    points: r.points,
    net: r.net,
    rejects: r.rejects,
    reached: r.reachedMs !== null,
    reachedMs: r.reachedMs,
    feed,
    ...(over ? { couldHave: thiefCouldHave(p) } : {}),
  };
}

/**
 * The answer once the caller's round is over (a room past this round's puzzle phase, the caller's own async run answered):
 * the best words the letters held, for the loss on the board, and nothing else (no feed, no bank: the move list is
 * closed and graded already).
 */
export function thiefAfterView(p: WordThiefPuzzleData): ThiefView {
  return { type: "wordthief", verdicts: [], bank: [], points: 0, net: 0, rejects: 0, reached: false, reachedMs: null, feed: "", couldHave: thiefCouldHave(p), after: true };
}

/** The best words the letters held (the oracle's final bank, longest first, four at most): only after the round. */
export function thiefCouldHave(p: WordThiefPuzzleData, moves: readonly ThiefMove[] = thiefDealProof(p).moves): string[] {
  const bank: string[] = [];
  for (const m of moves) {
    if (m.slot === null) bank.push(m.word);
    else bank[m.slot] = m.word;
  }
  return bank.sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).slice(0, 4);
}

export function replayAnswer(p: WordThiefPuzzleData, answer: string, latestMs: number) {
  const { moves, diag } = decodeThiefLog(answer, latestMs);
  return { ...replayThief(p, moves, isThiefWord), diag };
}

// ── Best moves (the oracle and the kits) ─────────────────────────────────────

export interface ThiefCandidate {
  slot: number | null;
  word: string;
  gain: number;
}

/**
 * Every move open to a bank and pool, best first (most points gained, then the longer word). `vocab` limits the words
 * a player knows (the kits); the oracle passes every word.
 */
export function thiefMovesFrom(
  p: Pick<WordThiefPuzzleData, "minLen">,
  bank: readonly string[],
  pool: Int16Array,
  vocab: readonly ThiefWord[],
  grows = true,
): ThiefCandidate[] {
  const out: ThiefCandidate[] = [];
  const inBank = new Set(bank);
  const poolMask = maskOfCounts(pool);
  for (const x of vocab) {
    if (x.w.length < p.minLen || inBank.has(x.w)) continue;
    if ((x.mask & ~poolMask) === 0 && fits(x.c, pool)) out.push({ slot: null, word: x.w, gain: x.pts });
  }
  if (grows) {
    bank.forEach((b, slot) => {
      const bc = countsOf(b);
      const u = new Int16Array(26);
      for (let i = 0; i < 26; i++) u[i] = bc[i]! + pool[i]!;
      const um = maskOfCounts(u);
      const bp = thiefPoints(b);
      for (const x of vocab) {
        if (x.w.length <= b.length || inBank.has(x.w) || (x.mask & ~um) !== 0) continue;
        if (!fits(x.c, u) || !fits(bc, x.c) || x.w.startsWith(b)) continue;
        out.push({ slot, word: x.w, gain: x.pts - bp });
      }
    });
  }
  out.sort((a, b) => b.gain - a.gain || b.word.length - a.word.length || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  return out;
}

function fits(a: Int16Array, b: Int16Array): boolean {
  for (let i = 0; i < 26; i++) if (a[i]! > b[i]!) return false;
  return true;
}

export const THIEF_ORACLE_MOVE_MS = 1200;

/**
 * The oracle: knows every word, takes the best move as soon as the letters allow, one move every 1.2 s. Its line is
 * the deal's proof (graded through the real replay, it reaches goal + bonusSpan) and sets `fullByMs`.
 */
export function thiefOracle(p: WordThiefPuzzleData, moveMs = THIEF_ORACLE_MOVE_MS, variant = 0): ThiefMove[] {
  const vocab = thiefWords();
  const rng = variant > 0 ? seededRng(saltSeed(variant, p.letters)) : null;
  const moves: ThiefMove[] = [];
  const bank: string[] = [];
  const end = p.timeLimitMs - 500;
  let t = 0;
  for (let k = 0; k < p.letters.length; k++) {
    t = Math.max(t, thiefArrivalMs(p, k));
    for (;;) {
      const next = k + 1 < p.letters.length ? thiefArrivalMs(p, k + 1) : end;
      if (t + moveMs > end) break;
      const options = thiefMovesFrom(p, bank, thiefPool(p, bank, t), vocab).filter((c) => c.gain > 0);
      if (!options.length) break;
      // Variant runs: sometimes the second or third best, or wait for the next letter, so restarts explore.
      let best = options[0]!;
      if (rng) {
        const r = rng.next();
        if (r < 0.15 && k + 1 < p.letters.length) break;
        if (r < 0.35) best = options[Math.min(options.length - 1, 1 + rng.below(2))]!;
      }
      t += moveMs;
      moves.push({ slot: best.slot, word: best.word, ms: t });
      if (best.slot === null) bank.push(best.word);
      else bank[best.slot] = best.word;
      if (k + 1 < p.letters.length && t >= next) break;
    }
  }
  return moves;
}

/** Oracle runs: the greedy line and `THIEF_ORACLE_RESTARTS` varied ones; the best by net, then the earliest goal. */
export const THIEF_ORACLE_RESTARTS = 7;

// ── The deal ─────────────────────────────────────────────────────────────────

const WEIGHTS: Record<string, number> = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};
const VOWELS = "AEIOU";
const RARE = "JQXZ";
const VOWEL_SHARE = 0.4;

/** One feed: weighted letters, about 40 % vowels, no letter more than 3 times (E 4), none three in a row, Q followed by U. */
export function drawThiefFeed(rng: SeededRng, lv: ThiefLevel): string {
  const out: string[] = [];
  const have = new Map<string, number>();
  let vowels = 0;
  while (out.length < lv.letters) {
    const i = out.length;
    const lastQ = out[i - 1] === "Q";
    let letter: string;
    if (lastQ) letter = "U";
    else {
      const want = VOWEL_SHARE * (i + 1) - vowels;
      const pv = Math.min(0.85, Math.max(0.15, VOWEL_SHARE + want * 0.5));
      const vowel = rng.next() < pv;
      const pool = Object.keys(WEIGHTS).filter((l) => {
        if (VOWELS.includes(l) !== vowel) return false;
        if (RARE.includes(l) && !lv.rare.includes(l)) return false;
        if (l === "Q" && i + 1 >= lv.letters) return false;
        if ((have.get(l) ?? 0) >= (l === "E" ? 4 : 3)) return false;
        if (out[i - 1] === l && out[i - 2] === l) return false;
        return true;
      });
      const total = pool.reduce((s, l) => s + WEIGHTS[l]!, 0);
      let r = rng.next() * total;
      letter = pool[pool.length - 1]!;
      for (const l of pool) {
        r -= WEIGHTS[l]!;
        if (r < 0) {
          letter = l;
          break;
        }
      }
    }
    out.push(letter);
    have.set(letter, (have.get(letter) ?? 0) + 1);
    if (VOWELS.includes(letter)) vowels += 1;
  }
  return out.join("");
}

export const THIEF_DEAL_TRIES = 60;

/**
 * The deal: feeds drawn from the room seed until the oracle reaches goal + bonusSpan through the real replay; speed is
 * full by the oracle's goal time plus the level's slack (at most 10 s before the buzzer).
 */
export function generateWordThief(seed: number, level: Level | null = null): WordThiefPuzzleData {
  const lv = thiefLevelOf(level);
  const rng = seededRng(saltSeed(seed, "wordthief"));
  for (let attempt = 0; attempt < THIEF_DEAL_TRIES; attempt++) {
    const p: WordThiefPuzzleData = {
      type: "wordthief",
      thiefRev: THIEF_REV,
      letters: "",
      letterCount: 0,
      firstMs: lv.firstMs,
      everyMs: lv.everyMs,
      timeLimitMs: lv.timeLimitMs,
      minLen: lv.minLen,
      goal: lv.goal,
      bonusSpan: lv.bonusSpan,
      freeRejects: lv.freeRejects,
      fullByMs: lv.timeLimitMs,
      ...(lv.name !== "normal" ? { level: lv.name } : {}),
    };
    p.letters = drawThiefFeed(rng, lv);
    p.letterCount = p.letters.length;
    const proof = thiefDealProof(p);
    if (!proof.ok || proof.reachedMs > lv.timeLimitMs - 10_000) continue;
    p.fullByMs = Math.min(lv.timeLimitMs - 10_000, proof.reachedMs + lv.fullBySpareMs);
    return p;
  }
  throw new Error(`Word Thief: no provable feed for seed ${seed} at ${lv.name}`);
}

/** The oracle's line graded through the real replay: does it reach goal + bonusSpan, and when the goal? */
export function thiefDealProof(p: WordThiefPuzzleData, restarts = THIEF_ORACLE_RESTARTS): { ok: boolean; net: number; reachedMs: number; moves: ThiefMove[] } {
  let best: { ok: boolean; net: number; reachedMs: number; moves: ThiefMove[] } | null = null;
  for (let v = 0; v <= restarts; v++) {
    const moves = thiefOracle(p, THIEF_ORACLE_MOVE_MS, v);
    const r = replayAnswer(p, encodeThiefLog(moves), p.timeLimitMs);
    const ok = r.reachedMs !== null && r.net >= p.goal + p.bonusSpan && r.rejects === 0;
    const reachedMs = r.reachedMs ?? p.timeLimitMs;
    if (!best || (ok && !best.ok) || (ok === best.ok && (r.net > best.net || (r.net === best.net && reachedMs < best.reachedMs)))) best = { ok, net: r.net, reachedMs, moves };
  }
  return best!;
}

/** Problems with a stored deal (the check's rules), empty when sound. */
export function thiefDealProblems(p: WordThiefPuzzleData): string[] {
  const out: string[] = [];
  const lv = thiefLevelOf(p.level ?? null);
  if (p.letters.length !== lv.letters) out.push(`feed of ${p.letters.length}, want ${lv.letters}`);
  if (p.letterCount !== p.letters.length) out.push(`letterCount ${p.letterCount}, feed ${p.letters.length}`);
  if (!/^[A-Z]+$/.test(p.letters)) out.push("feed not A–Z");
  for (const l of RARE) if (p.letters.includes(l) && !lv.rare.includes(l)) out.push(`rare letter ${l}`);
  const q = p.letters.indexOf("Q");
  if (q >= 0 && p.letters[q + 1] !== "U") out.push("Q without U");
  if (thiefArrivedBy(p, p.timeLimitMs) !== p.letters.length) out.push("feed runs past the buzzer");
  if (!(p.fullByMs > 0 && p.fullByMs <= p.timeLimitMs - 10_000)) out.push(`fullByMs ${p.fullByMs}`);
  return out;
}
