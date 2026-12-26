/**
 * Word Thief (Dec 2026, thiefRev 1, the first half): shared rules, for the phone and the server. No dictionary here:
 * whether a string is a word is the server's alone (wordThief.server.ts, on answerWords), injected into `replayThief`.
 *
 * Letters arrive one at a time into a pool, in the same order for everyone (the deal, from the room seed). Spell a word
 * of the level's shortest length or more from the pool to bank it. Grow a banked word by adding at least one pool
 * letter and rearranging (CAT → CART → TRACE): the new word takes the old one's place. The old word with letters only
 * added on the end (TRACE → TRACED) is refused: a grow must rearrange (Joe, Dec 2026). A word's points grow faster than
 * its length (THIEF_POINTS); the bank's points are the sum of its words. Reach the level's goal to finish.
 *
 * The phone sends its move list ("wt1:CAT@4100,0>CART@9800": a new word, or a bank slot, ">" and the grown word, each
 * at its round-clock ms); the server replays it against the stored feed.
 */
import type { Level } from "@/lib/levels/levels";

export const THIEF_REV = 1;
export const THIEF_MAX_LEN = 7;
/** Moves read from one answer; the rest are dropped (a cap, not a rule players meet). */
export const THIEF_MOVES_MAX = 80;
/** Points by word length (3 → 1 … 7 → 9). */
export const THIEF_POINTS: readonly number[] = [0, 0, 0, 1, 2, 4, 6, 9];
export const THIEF_LOG_PREFIX = "wt1:";

export interface WordThiefPuzzleData {
  type: "wordthief";
  thiefRev: number;
  /**
   * The feed, in order (upper case). Letter i arrives at firstMs + i × everyMs on the round clock. Server only (the
   * deal's private half, secrets.ts): the phone gets each letter from the live check once the server's own round clock
   * has reached it (`checkThiefMoves`), never one early. Present on the phone only in an intro demo or a check's page.
   */
  letters: string;
  /** How many letters the feed holds (public: the pips over the pool). */
  letterCount: number;
  firstMs: number;
  everyMs: number;
  timeLimitMs: number;
  minLen: number;
  goal: number;
  bonusSpan: number;
  /** thiefRev 1: rejected tries that cost nothing (each later one a point). thiefRev 2 charges none. */
  freeRejects?: number;
  /** thiefRev 2 (wordPlay/thief.ts): a refused word locks Enter for this long; no word counts twice. */
  lockMs?: number;
  /** Speed is full when the goal is reached by this round-clock ms (the deal's proved goal time + the level's slack). */
  fullByMs: number;
  /** Absent for Normal (the difficulty framework's form). */
  level?: Level;
}

export function isWordThiefPuzzle(p: unknown): p is WordThiefPuzzleData {
  if (!p || typeof p !== "object" || (p as { type?: unknown }).type !== "wordthief") return false;
  // The phone's public half has the count but not the feed; the server's (and a demo's) has both.
  return typeof (p as { letterCount?: unknown }).letterCount === "number" || typeof (p as { letters?: unknown }).letters === "string";
}

/** The stored deal, or null (takes any value, so a caller holding the app's PuzzleData union isn't narrowed to never). */
export function thiefDealOf(p: unknown): WordThiefPuzzleData | null {
  return isWordThiefPuzzle(p) ? p : null;
}

export function thiefPoints(word: string): number {
  return THIEF_POINTS[Math.min(word.length, THIEF_MAX_LEN)] ?? 0;
}

/** When letter `i` arrives, on the round clock. */
export function thiefArrivalMs(p: Pick<WordThiefPuzzleData, "firstMs" | "everyMs">, i: number): number {
  return p.firstMs + i * p.everyMs;
}

/** How many letters the feed holds (the public count; the feed's own length where the count is absent). */
export function thiefFeedLength(p: { letterCount?: number; letters?: string }): number {
  return typeof p.letterCount === "number" ? p.letterCount : (p.letters?.length ?? 0);
}

/** How many letters have arrived by `ms`. */
export function thiefArrivedBy(p: Pick<WordThiefPuzzleData, "firstMs" | "everyMs"> & { letterCount?: number; letters?: string }, ms: number): number {
  if (ms < p.firstMs) return 0;
  return Math.min(thiefFeedLength(p), Math.floor((ms - p.firstMs) / p.everyMs) + 1);
}

// ── Letter counts ────────────────────────────────────────────────────────────

export type Counts = Int16Array;

export function countsOf(s: string): Counts {
  const c = new Int16Array(26);
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i) - 65;
    if (k >= 0 && k < 26) c[k]! += 1;
  }
  return c;
}

/** a ⊆ b as multisets. */
export function fitsIn(a: Counts, b: Counts): boolean {
  for (let i = 0; i < 26; i++) if (a[i]! > b[i]!) return false;
  return true;
}

/** The pool at `ms`: letters arrived less the letters standing in the bank (every bank letter came from the pool). */
export function thiefPool(p: Pick<WordThiefPuzzleData, "firstMs" | "everyMs" | "letters">, bank: readonly string[], ms: number): Counts {
  const c = countsOf(p.letters.slice(0, thiefArrivedBy(p, ms)));
  for (const w of bank) for (let i = 0; i < w.length; i++) c[w.charCodeAt(i) - 65]! -= 1;
  return c;
}

/** The pool's letters in arrival order (oldest first), for the phone's rack. */
export function thiefPoolLetters(p: Pick<WordThiefPuzzleData, "firstMs" | "everyMs" | "letters">, bank: readonly string[], ms: number): { letter: string; index: number }[] {
  const used = new Int16Array(26);
  for (const w of bank) for (let i = 0; i < w.length; i++) used[w.charCodeAt(i) - 65]! += 1;
  const out: { letter: string; index: number }[] = [];
  const arrived = thiefArrivedBy(p, ms);
  for (let i = 0; i < arrived; i++) {
    const letter = p.letters[i]!;
    const k = letter.charCodeAt(0) - 65;
    if (used[k]! > 0) {
      used[k]! -= 1;
      continue;
    }
    out.push({ letter, index: i });
  }
  return out;
}

// ── The move log ─────────────────────────────────────────────────────────────

export interface ThiefMove {
  /** The bank slot grown, or null for a new word. */
  slot: number | null;
  word: string;
  ms: number;
}

export function encodeThiefMove(m: ThiefMove): string {
  return `${m.slot === null ? "" : `${m.slot}>`}${m.word}@${Math.max(0, Math.round(m.ms))}`;
}

export function encodeThiefLog(moves: readonly ThiefMove[]): string {
  return THIEF_LOG_PREFIX + moves.map(encodeThiefMove).join(",");
}

export interface ThiefLogDiag {
  received: number;
  /** Entries past THIEF_MOVES_MAX or after `latestMs`. */
  dropped: number;
  /** Times moved up to the one before (out of order). */
  clamped: number;
}

/**
 * Reads a log. An entry that doesn't parse is kept as a move with an empty word (the replay rejects it as "bad"), so a
 * garbled try still counts as a try. Times run forward (an earlier one is moved up to the one before); entries after
 * `latestMs` (the round's end or the receipt) are dropped.
 */
export function decodeThiefLog(answer: string, latestMs: number): { moves: ThiefMove[]; diag: ThiefLogDiag } {
  const diag: ThiefLogDiag = { received: 0, dropped: 0, clamped: 0 };
  const moves: ThiefMove[] = [];
  if (typeof answer !== "string" || !answer.startsWith(THIEF_LOG_PREFIX)) return { moves, diag };
  const body = answer.slice(THIEF_LOG_PREFIX.length);
  if (!body) return { moves, diag };
  let last = 0;
  for (const raw of body.split(",")) {
    diag.received += 1;
    if (moves.length >= THIEF_MOVES_MAX) {
      diag.dropped += 1;
      continue;
    }
    const m = /^(?:(\d{1,2})>)?([A-Za-z]{0,12})@(\d{1,7})$/.exec(raw.trim());
    let ms = m ? Number(m[3]) : last;
    if (ms < last) {
      ms = last;
      diag.clamped += 1;
    }
    if (ms > latestMs) {
      diag.dropped += 1;
      continue;
    }
    last = ms;
    if (!m) moves.push({ slot: null, word: "", ms });
    else moves.push({ slot: m[1] === undefined ? null : Number(m[1]), word: m[2]!.toUpperCase(), ms });
  }
  return { moves, diag };
}

// ── The replay ───────────────────────────────────────────────────────────────

/** Why a try was refused (or "ok"). */
export type ThiefVerdict = "ok" | "word" | "letters" | "short" | "long" | "again" | "grow" | "rearrange" | "slot" | "bad" | "wait";

export interface ThiefReplay {
  verdicts: ThiefVerdict[];
  /** The bank after the last move, slot by slot. */
  bank: string[];
  points: number;
  rejects: number;
  /** Points less the rejected tries beyond the free ones. */
  net: number;
  /** The round-clock ms at which net first reached the goal, or null. */
  reachedMs: number | null;
  /** Every word banked or grown, in order, with its slot and ms. */
  made: { slot: number; word: string; from: string | null; ms: number }[];
}

export function thiefRejectCost(p: Pick<WordThiefPuzzleData, "freeRejects">, rejects: number): number {
  return p.freeRejects === undefined ? 0 : Math.max(0, rejects - p.freeRejects);
}

/**
 * Replays a move list. `isWord` is the server's word check (answerWords); every other rule is here: letters only from
 * the pool as it stood at the move's ms, a grow uses every letter of its slot's word plus at least one pool letter, no
 * word twice in the bank, lengths from the level's shortest to THIEF_MAX_LEN.
 */
export function replayThief(p: WordThiefPuzzleData, moves: readonly ThiefMove[], isWord: (w: string) => boolean): ThiefReplay {
  const bank: string[] = [];
  const verdicts: ThiefVerdict[] = [];
  const made: ThiefReplay["made"] = [];
  let points = 0;
  let rejects = 0;
  let reachedMs: number | null = null;
  let lockedUntil = -1;
  for (const mv of moves) {
    // thiefRev 2: nothing is read while a refused word's lock runs, and a word made once never counts again.
    if (p.lockMs !== undefined && mv.ms < lockedUntil) {
      verdicts.push("wait");
      continue;
    }
    const spent = p.lockMs !== undefined && made.some((m) => m.word === mv.word);
    const v = spent ? "again" : judge(p, bank, mv, isWord);
    verdicts.push(v);
    if (v !== "ok") {
      rejects += 1;
      if (p.lockMs !== undefined) lockedUntil = mv.ms + p.lockMs;
    }
    else if (mv.slot === null) {
      bank.push(mv.word);
      made.push({ slot: bank.length - 1, word: mv.word, from: null, ms: mv.ms });
    } else {
      const from = bank[mv.slot]!;
      bank[mv.slot] = mv.word;
      made.push({ slot: mv.slot, word: mv.word, from, ms: mv.ms });
    }
    points = bank.reduce((s, w) => s + thiefPoints(w), 0);
    const net = points - thiefRejectCost(p, rejects);
    if (reachedMs === null && net >= p.goal) reachedMs = mv.ms;
  }
  return { verdicts, bank, points, rejects, net: points - thiefRejectCost(p, rejects), reachedMs, made };
}

function judge(p: WordThiefPuzzleData, bank: readonly string[], mv: ThiefMove, isWord: (w: string) => boolean): ThiefVerdict {
  const w = mv.word;
  if (!w || !/^[A-Z]+$/.test(w)) return "bad";
  if (w.length < p.minLen) return "short";
  if (w.length > THIEF_MAX_LEN) return "long";
  if (bank.includes(w)) return "again";
  const pool = thiefPool(p, bank, mv.ms);
  const need = countsOf(w);
  if (mv.slot !== null) {
    const old = bank[mv.slot];
    if (old === undefined) return "slot";
    const oc = countsOf(old);
    if (!fitsIn(oc, need) || w.length <= old.length) return "grow";
    // A grow must rearrange: the old word with letters only added on the end (TRACE → TRACED) doesn't count.
    if (w.startsWith(old)) return "rearrange";
    for (let i = 0; i < 26; i++) need[i]! -= oc[i]!;
  }
  if (!fitsIn(need, pool)) return "letters";
  if (!isWord(w)) return "word";
  return "ok";
}

/** What the server's live check returns to the phone (moves.server.ts in the second half): never a word it wasn't sent. */
export interface ThiefView {
  type: "wordthief";
  verdicts: ThiefVerdict[];
  bank: string[];
  points: number;
  net: number;
  rejects: number;
  reached: boolean;
  /** The round-clock ms of the move that reached the goal (the caller's own moves), or null. */
  reachedMs: number | null;
  /** The letters that have arrived by the server's own round clock, in order: never one more (the dripped feed). */
  feed: string;
  /** After the buzzer only: the best words the letters held (the oracle's bank), for the loss on the board. */
  couldHave?: string[];
  /** The round is over for the caller: only couldHave is meant (thiefAfterView); the bank and feed are left empty. */
  after?: true;
}

export function isThiefView(v: unknown): v is ThiefView {
  return !!v && typeof v === "object" && (v as { type?: unknown }).type === "wordthief" && Array.isArray((v as { bank?: unknown }).bank);
}

/** Plain words for a refused try (the phone's line). */
export const THIEF_VERDICT_TEXT: Record<ThiefVerdict, string> = {
  ok: "Banked",
  word: "Not in the word list",
  letters: "Those letters aren’t in the pool",
  short: "Too short",
  long: "Too long (7 letters at most)",
  again: "Already in your bank",
  grow: "Use all the word’s letters, plus a new one or more",
  rearrange: "Mix the letters: adding to the end doesn’t count",
  slot: "That word isn’t in your bank",
  bad: "Not a word",
  wait: "Too soon after a wrong word",
};

/** A live view without the best words the letters held: they wait until the caller's answer is in. Any other view as it is. */
export function withoutBestWords<T extends { type: string } | null>(view: T): T {
  if (!view || view.type !== "wordthief" || !("couldHave" in view)) return view;
  const { couldHave: _held, ...rest } = view as T & { couldHave?: unknown };
  return rest as T;
}
