/**
 * Snap (Speed), shared rules (Dec 2026, snapRev 1): phone and server read the same file, pure, integers only.
 *
 * Cards flip onto a pile one at a time, faster and faster. Tap when the new card matches the one before it. The rule
 * changes during the run: first match the NUMBER, then the COLOUR, then two cards ADDING TO TEN. Everyone gets the same
 * cards and the same timings (the deal, snap.server.ts, is built from the room seed and stored whole). The answer is a
 * tap log, "log1:t,t,t" (the round-clock ms of every tap, tapLog.ts's format); the server walks it against the stored
 * deal (`replaySnap`) and works out every reaction, miss and wrong tap itself. The phone never sends a score.
 *
 * Which tap answers which card: a tap can't be a reaction to a card that appeared less than SNAP_FASTEST_MS ago, so card
 * k's window is [at_k + SNAP_FASTEST_MS, at_k + gap_k + SNAP_FASTEST_MS), where gap_k is the time to the next flip. A tap
 * in a window is a hit when that card is a match nobody tapped yet, otherwise a wrong tap; a tap outside every window
 * (the lead-in, a rule change's pause, after the last card) counts for nothing either way. Wrong taps closer together
 * than SNAP_DOUBLE_TAP_MS count once (a bounced finger).
 */

export const SNAP_REV = 1;
/**
 * snapRev 2 (22 Dec 2026, docs/gameplay/games/snap.md): four levels, look-alikes from the rule just left, and one scored
 * tap a card. The deal stores each block's rule (`rules`) and every card's gap (`gaps`), so a later retune of the levels
 * (snapLevels.ts) never moves a stored run. snapRev 1 rounds have neither and read as before.
 */
export const SNAP_REV_AGREED = 2;

/** The three rules, in the order they come. */
export const SNAP_RULE_NUMBER = 0;
export const SNAP_RULE_COLOUR = 1;
export const SNAP_RULE_TEN = 2;
export type SnapRule = 0 | 1 | 2;

/** Number cards run 1 to 9 (so every card has a partner to make ten). */
export const SNAP_RANK_MAX = 9;
/** Four colours, each with its own mark (never colour alone). */
export const SNAP_COLOURS = 4;

/** Cards in a run, and how many each rule gets. */
export const SNAP_CARDS = 60;
export const SNAP_PHASE_LEN = 20;
/** Matches and look-alike non-matches ("lures") each rule's stretch holds (the rest are plain non-matches). */
export const SNAP_MATCHES_PER_PHASE = 7;
export const SNAP_LURES_PER_PHASE = 5;

/** The first card flips this long after the round starts (the rule shows meanwhile). */
export const SNAP_LEAD_IN_MS = 1_800;
/** The pause (the new rule shown) before the first card of the second and third rule. */
export const SNAP_RULE_PAUSE_MS = 1_400;
/** The time a card stays before the next flips: from the first card's to the last card's, falling evenly (faster and faster). */
export const SNAP_GAP_START_MS = 1_400;
export const SNAP_GAP_END_MS = 650;
/** A tap closer than this to a card flipping is a reaction to the card before it (no one reacts that fast). */
export const SNAP_FASTEST_MS = 150;
/** Wrong taps closer together than this count once. */
export const SNAP_DOUBLE_TAP_MS = 250;
/** The round's clock: the last card's window closes at about 65.2 s, so a 70 s clock leaves room for a slow receipt. */
export const SNAP_TIME_MS = 70_000;

export interface SnapCard {
  /** Number, 1 to SNAP_RANK_MAX. */
  r: number;
  /** Colour, 0 to SNAP_COLOURS − 1. */
  c: number;
}

export interface SnapPuzzleData {
  type: "snap";
  /** 1: the first rules, born on the scoring standard. */
  snapRev?: number;
  timeLimitMs?: number;
  /** Every card in the order they flip (public: the phone draws them). */
  cards: SnapCard[];
  /** The round-clock ms each card flips onto the pile. */
  at: number[];
  /** The index of the first card of each rule: [0, 20, 40]. */
  phases: number[];
  /** snapRev 2: the rule of each block in `phases` (absent: number, colour, ten). */
  rules?: SnapRule[];
  /** snapRev 2: the ms each card stays before the next flips, the rule pauses left out (absent: `snapGapMs`). */
  gaps?: number[];
}

/** Type guard on the stored puzzle (the phone's stage and reveal read it before Snap joins the PuzzleData union). */
export function isSnapPuzzle(puzzle: unknown): puzzle is SnapPuzzleData {
  const p = puzzle as Partial<SnapPuzzleData> | null | undefined;
  return !!p && p.type === "snap" && Array.isArray(p.cards) && Array.isArray(p.at) && Array.isArray(p.phases);
}

/** The stored puzzle as a Snap deal, or null. (The guard above narrows a union that has no Snap yet to `never`; this reads cleanly.) */
export function snapDealOf(puzzle: unknown): SnapPuzzleData | null {
  return isSnapPuzzle(puzzle) ? (puzzle as SnapPuzzleData) : null;
}

export function snapTimeLimitMs(puzzle: Pick<SnapPuzzleData, "timeLimitMs">): number {
  return typeof puzzle.timeLimitMs === "number" && puzzle.timeLimitMs > 0 ? puzzle.timeLimitMs : SNAP_TIME_MS;
}

/** The rule in force when card `i` flips. */
export function snapRuleAt(phases: readonly number[], i: number): SnapRule {
  let rule = 0;
  for (let p = 0; p < phases.length; p++) if (i >= phases[p]!) rule = p;
  return Math.min(2, rule) as SnapRule;
}

/** The rule in force when card `i` of a deal flips (snapRev 2's blocks name their own). */
export function snapRuleOf(puzzle: Pick<SnapPuzzleData, "phases" | "rules">, i: number): SnapRule {
  if (!puzzle.rules) return snapRuleAt(puzzle.phases, i);
  let block = 0;
  for (let p = 0; p < puzzle.phases.length; p++) if (i >= puzzle.phases[p]!) block = p;
  return puzzle.rules[block] ?? SNAP_RULE_NUMBER;
}

/** Does `cur` match `prev` under `rule`? */
export function snapCardsMatch(rule: SnapRule, prev: SnapCard, cur: SnapCard): boolean {
  if (rule === SNAP_RULE_NUMBER) return prev.r === cur.r;
  if (rule === SNAP_RULE_COLOUR) return prev.c === cur.c;
  return prev.r + cur.r === 10;
}

/** Which cards are matches: never the first card, never the first card of a rule (it has no reference under it). */
export function snapMatches(puzzle: Pick<SnapPuzzleData, "cards" | "phases" | "rules">): boolean[] {
  return puzzle.cards.map((card, i) => {
    if (i === 0 || puzzle.phases.includes(i)) return false;
    return snapCardsMatch(snapRuleOf(puzzle, i), puzzle.cards[i - 1]!, card);
  });
}

/** The gap after card `i` before the next flips (the last card's is the end gap). */
export function snapGapMs(i: number, cards = SNAP_CARDS): number {
  if (cards <= 2) return SNAP_GAP_END_MS;
  return Math.round(SNAP_GAP_START_MS - ((SNAP_GAP_START_MS - SNAP_GAP_END_MS) * Math.min(i, cards - 2)) / (cards - 2));
}

/** The time card `k` of a deal stays before the next flips (a rule pause comes after it). */
export function snapGapOf(puzzle: Pick<SnapPuzzleData, "cards" | "gaps">, k: number): number {
  return puzzle.gaps?.[k] ?? snapGapMs(k, puzzle.cards.length);
}

/** Card `k`'s tap window on the round clock: [from, to). Fixed by the deal, the same for every player. */
export function snapWindow(puzzle: Pick<SnapPuzzleData, "at" | "cards" | "gaps">, k: number): [number, number] {
  return [puzzle.at[k]! + SNAP_FASTEST_MS, puzzle.at[k]! + snapGapOf(puzzle, k) + SNAP_FASTEST_MS];
}

/** The round-clock ms the last card's window closes (the run is over). */
export function snapRunEndMs(puzzle: Pick<SnapPuzzleData, "at" | "cards" | "gaps">): number {
  return snapWindow(puzzle, puzzle.cards.length - 1)[1];
}

/** The card whose window holds round-clock `t`, or -1 (lead-in, a rule change's pause, after the run). */
export function snapWindowIndex(puzzle: Pick<SnapPuzzleData, "at" | "cards" | "gaps">, t: number): number {
  const n = puzzle.cards.length;
  // The windows are in order and never overlap: find the last card flipped at least SNAP_FASTEST_MS ago.
  let lo = 0;
  let hi = n - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (puzzle.at[mid]! + SNAP_FASTEST_MS <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found < 0) return -1;
  return t < snapWindow(puzzle, found)[1] ? found : -1;
}

export type SnapOutcome = "hit" | "wrong" | "ignored";

export interface SnapReplay {
  /** The round-clock ms of the tap that caught each card (null: not caught). */
  caughtAt: (number | null)[];
  /** Reaction (ms from the flip) of each caught match, in card order. */
  reactions: number[];
  /** Matches whose window closed by `upTo` with nobody tapping. */
  misses: number;
  /** Wrong taps (a double tap counts once). */
  wrong: number;
  /** What each tap did, in log order. */
  outcomes: SnapOutcome[];
  /** Matches caught, and the matches in the whole run. */
  caught: number;
  total: number;
}

/** Walks a tap log against the deal. `upTo` stops the walk early (the phone's live feedback). */
export function replaySnap(puzzle: SnapPuzzleData, times: readonly number[], upTo = Number.POSITIVE_INFINITY): SnapReplay {
  const match = snapMatches(puzzle);
  const caughtAt: (number | null)[] = puzzle.cards.map(() => null);
  const outcomes: SnapOutcome[] = [];
  let wrong = 0;
  let lastWrong = -1_000_000;
  let lastTap = -1_000_000;
  // snapRev 2: a card takes one scored tap; every later tap on the same flip does nothing.
  const oneTap = (puzzle.snapRev ?? 1) >= SNAP_REV_AGREED;
  const scored = new Set<number>();
  for (const t of times) {
    if (t > upTo) break;
    const k = snapWindowIndex(puzzle, t);
    if (k < 0) {
      outcomes.push("ignored");
      continue;
    }
    if (oneTap && scored.has(k)) {
      // Not a new `lastTap`: only a scored tap can bounce onto the next card, so drumming never hides a wrong tap.
      outcomes.push("ignored");
      continue;
    }
    if (match[k] && caughtAt[k] === null) {
      scored.add(k);
      caughtAt[k] = t;
      outcomes.push("hit");
      lastTap = t;
      continue;
    }
    // A tap on a card nobody should tap: a wrong tap, unless it is a bounce of the finger just after another tap.
    if (t - lastTap < SNAP_DOUBLE_TAP_MS || t - lastWrong < SNAP_DOUBLE_TAP_MS) {
      outcomes.push("ignored");
      if (!oneTap) lastTap = t;
      continue;
    }
    scored.add(k);
    wrong += 1;
    lastWrong = t;
    lastTap = t;
    outcomes.push("wrong");
  }
  let misses = 0;
  let total = 0;
  const reactions: number[] = [];
  puzzle.cards.forEach((_, k) => {
    if (!match[k]) return;
    total += 1;
    const c = caughtAt[k];
    if (c !== null && c !== undefined) reactions.push(c - puzzle.at[k]!);
    else if (snapWindow(puzzle, k)[1] <= upTo) misses += 1;
  });
  return { caughtAt, reactions, misses, wrong, outcomes, caught: reactions.length, total };
}

/** The structural rules a deal keeps (the deal, the check and the reveal all rely on them). */
export function snapDealProblems(puzzle: SnapPuzzleData): string[] {
  const out: string[] = [];
  const n = puzzle.cards.length;
  if (n !== SNAP_CARDS || puzzle.at.length !== n) out.push("card and flip counts");
  if (puzzle.phases.join() !== [0, SNAP_PHASE_LEN, 2 * SNAP_PHASE_LEN].join()) out.push("rule stretches");
  for (const card of puzzle.cards) if (!(card.r >= 1 && card.r <= SNAP_RANK_MAX && card.c >= 0 && card.c < SNAP_COLOURS)) out.push("card out of range");
  for (let i = 1; i < n; i++) if (!(puzzle.at[i]! > puzzle.at[i - 1]!)) out.push(`flip ${i} not after flip ${i - 1}`);
  const match = snapMatches(puzzle);
  for (let p = 0; p < 3; p++) {
    const from = p * SNAP_PHASE_LEN;
    const count = match.slice(from, from + SNAP_PHASE_LEN).filter(Boolean).length;
    if (count !== SNAP_MATCHES_PER_PHASE) out.push(`rule ${p} holds ${count} matches`);
  }
  return out;
}
