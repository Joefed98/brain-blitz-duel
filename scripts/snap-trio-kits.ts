/**
 * Kit players for Snap and Trio (Dec 2026): seeded stand-ins for a person at each skill level, used by snap-check,
 * trio-check and the figures report (scripts/snap-trio-bands.ts). They only ever produce an answer string, the phone's
 * own log format; the server's grade turns it into a score. Deterministic in (deal, level, seed); no Math.random.
 */
import { seededRng, type SeededRng } from "../src/lib/duel/seededRng";
import {
  SNAP_FASTEST_MS,
  snapGapOf,
  snapMatches,
  snapRunEndMs,
  type SnapPuzzleData,
} from "../src/lib/duel/snap";
import {
  trioLockMs,
  trioShortRules,
  TRIO_TABLE,
  encodeTrioClaims,
  findTrios,
  isTrio,
  trioClaim,
  trioDims,
  trioStart,
  trioTimeLimitMs,
  type TrioClaim,
  type TrioPuzzleData,
  type TrioState,
} from "../src/lib/duel/trio";

export type KitLevel = "nothing" | "random" | "spam" | "weak" | "average" | "good" | "great" | "near" | "perfect";
export const KIT_LEVELS: readonly KitLevel[] = ["nothing", "random", "spam", "weak", "average", "good", "great", "near", "perfect"];

const gauss = (rng: SeededRng, mean: number, sd: number) => {
  if (sd === 0) return mean;
  // Sum of uniforms: close enough to a bell, integers only, deterministic.
  let s = 0;
  for (let i = 0; i < 6; i++) s += rng.next();
  return mean + ((s - 3) * sd) / 0.7071;
};

/* ------------------------------ Snap ------------------------------ */

export interface SnapKitSpec {
  /** Mean and spread of the reaction, ms from the flip. */
  react: number;
  sd: number;
  /** The share of matches the player never taps. */
  miss: number;
  /** The share of non-match cards the player taps wrongly. */
  wrong: number;
}

/** A person at each level (my own guesses at what people do; the figures report says what each scores). */
export const SNAP_KIT: Record<"weak" | "average" | "good" | "great" | "near" | "perfect", SnapKitSpec> = {
  weak: { react: 700, sd: 150, miss: 0.25, wrong: 0.1 },
  average: { react: 560, sd: 120, miss: 0.12, wrong: 0.05 },
  good: { react: 470, sd: 100, miss: 0.06, wrong: 0.03 },
  great: { react: 400, sd: 80, miss: 0.03, wrong: 0.015 },
  near: { react: 340, sd: 60, miss: 0.01, wrong: 0.005 },
  perfect: { react: 250, sd: 0, miss: 0, wrong: 0 },
};

/** The time a card has to stay for a player to slip as often as SNAP_KIT says, ms (the level measurements' `eased` players). */
const SNAP_COMFORT: Record<keyof typeof SNAP_KIT, number> = { weak: 1_200, average: 1_050, good: 900, great: 800, near: 700, perfect: 700 };

/** `eased` (scripts/difficulty): a card that stays longer than is comfortable is misread less often, a quicker one more often. */
export function snapKitLog(puzzle: SnapPuzzleData, level: KitLevel, seed: number, eased = false): string {
  const rng = seededRng(seed * 7919 + 17);
  if (level === "nothing") return "";
  const end = snapRunEndMs(puzzle);
  if (level === "random") {
    // Forty taps at random moments, a person with no idea what the cards are.
    const taps = Array.from({ length: 40 }, () => rng.int(0, end)).sort((a, b) => a - b);
    return "log1:" + taps.join(",");
  }
  const match = snapMatches(puzzle);
  const taps: number[] = [];
  puzzle.cards.forEach((_, k) => {
    const gap = snapGapOf(puzzle, k);
    if (level === "spam") {
      // Tap every card, 400 ms after it flips.
      taps.push(puzzle.at[k]! + Math.min(400, gap + SNAP_FASTEST_MS - 1));
      return;
    }
    const spec = SNAP_KIT[level];
    const slip = eased ? Math.min(3, (SNAP_COMFORT[level] / gap) ** 2) : 1;
    const tapsThis = match[k] ? rng.next() >= spec.miss * slip : rng.next() < spec.wrong * slip;
    if (!tapsThis) return;
    const react = Math.max(SNAP_FASTEST_MS + 1, Math.round(gauss(rng, spec.react, spec.sd)));
    taps.push(puzzle.at[k]! + react);
  });
  taps.sort((a, b) => a - b);
  return "log1:" + taps.join(",");
}

/* ------------------------------ Trio ------------------------------ */

export interface TrioKitSpec {
  /** Mean and spread of the time to find the next trio, ms. */
  find: number;
  sd: number;
  /** The share of claims that are a wrong guess. */
  wrong: number;
}

export const TRIO_KIT: Record<"weak" | "average" | "good" | "great" | "near" | "perfect", TrioKitSpec> = {
  weak: { find: 14_000, sd: 4_000, wrong: 0.25 },
  average: { find: 9_000, sd: 3_000, wrong: 0.12 },
  good: { find: 6_500, sd: 2_000, wrong: 0.06 },
  great: { find: 4_800, sd: 1_500, wrong: 0.03 },
  near: { find: 3_800, sd: 1_000, wrong: 0.01 },
  perfect: { find: 3_000, sd: 0, wrong: 0 },
};

function wrongSlots(rng: SeededRng, state: TrioState, dims: number): [number, number, number] {
  const filled = state.table.map((c, s) => (c === null ? -1 : s)).filter((s) => s >= 0);
  for (let i = 0; i < 500; i++) {
    const picks = rng.shuffle(filled).slice(0, 3).sort((a, b) => a - b) as [number, number, number];
    if (!isTrio(state.table[picks[0]]!, state.table[picks[1]]!, state.table[picks[2]]!, dims)) return picks;
  }
  return [0, 1, 2];
}

/**
 * The most trios a player can take from the deal (the first deal's table onwards), by searching every claim order, and
 * the claims that do it. Memoised on the table and queue; used by the Easy "perfect" kit and the report.
 */
export function trioBestLine(puzzle: Pick<TrioPuzzleData, "deck" | "level">): number[][] {
  const dims = trioDims(puzzle);
  const memo = new Map<string, { n: number; next: [number, number, number] | null }>();
  const key = (s: TrioState) => `${[...s.table].sort((x, y) => (x ?? -1) - (y ?? -1)).join(",")}|${s.queue.join(",")}`;
  const best = (s: TrioState): number => {
    const k = key(s);
    const m = memo.get(k);
    if (m) return m.n;
    let n = 0;
    let next: [number, number, number] | null = null;
    for (const slots of findTrios(s.table, dims)) {
      const after = trioClaim(s, slots, dims);
      if (!after) continue;
      const v = 1 + best(after);
      if (v > n) {
        n = v;
        next = slots;
      }
    }
    memo.set(k, { n, next });
    return n;
  };
  let s = trioStart(puzzle);
  best(s);
  const line: number[][] = [];
  for (;;) {
    const m = memo.get(key(s));
    if (!m || !m.next) break;
    line.push(m.next);
    s = trioClaim(s, m.next, dims)!;
  }
  return line;
}

export function trioKitLog(puzzle: TrioPuzzleData, level: KitLevel, seed: number): string {
  const rng = seededRng(seed * 104729 + 31);
  const dims = trioDims(puzzle);
  const limit = trioTimeLimitMs(puzzle);
  if (level === "nothing") return "";
  const claims: TrioClaim[] = [];
  let state = trioStart(puzzle);
  let t = 0;
  if (level === "random" || level === "spam") {
    // A person guessing: a random three cards as soon as the lock lets them (spam: every 150 ms past it).
    for (let guard = 0; guard < 400; guard++) {
      t += level === "spam" ? 150 : 1_200;
      if (t > limit) break;
      const slots = wrongSlotsOrAny(rng, state);
      const next = trioClaim(state, slots, dims);
      claims.push({ slots, t });
      if (next) state = next;
      else t += trioLockMs(puzzle);
    }
    return encodeTrioClaims(claims);
  }
  const spec = TRIO_KIT[level];
  const line = level === "perfect" && puzzle.level === "easy" && !trioShortRules(puzzle) ? trioBestLine(puzzle) : null;
  let step = 0;
  for (let guard = 0; guard < 400; guard++) {
    t += Math.max(700, Math.round(gauss(rng, spec.find, spec.sd)));
    if (t > limit) break;
    if (spec.wrong > 0 && rng.next() < spec.wrong) {
      claims.push({ slots: wrongSlots(rng, state, dims), t });
      t += trioLockMs(puzzle);
      continue;
    }
    const slots = line ? line[step++] : (() => {
      const ts = findTrios(state.table, dims);
      return ts.length ? rng.pick(ts) : undefined;
    })();
    if (!slots) break;
    const next = trioClaim(state, slots, dims);
    if (!next) break;
    claims.push({ slots: [slots[0]!, slots[1]!, slots[2]!], t });
    state = next;
  }
  return encodeTrioClaims(claims);
}

function wrongSlotsOrAny(rng: SeededRng, state: TrioState): [number, number, number] {
  const filled = state.table.map((c, s) => (c === null ? -1 : s)).filter((s) => s >= 0);
  return rng.shuffle(filled).slice(0, 3).sort((a, b) => a - b) as [number, number, number];
}

export { TRIO_TABLE };
