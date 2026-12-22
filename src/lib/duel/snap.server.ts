/**
 * Snap's deal (Dec 2026, snapRev 1), server only. One call builds the whole run from the room seed (the caller salts it
 * by type, as every generator's seed is: generate.server.ts `gameSeed`), so every player gets the same cards and the
 * same timings.
 *
 * Build: three stretches of 20 cards, one per rule (number, colour, ten). Each stretch holds exactly
 * SNAP_MATCHES_PER_PHASE matches at seeded places, never next to each other and never on the stretch's first card (which
 * has nothing to match under its new rule), and SNAP_LURES_PER_PHASE lures: non-matches that would have matched under
 * the rule before or a near miss (same colour in the number stretch; same number in the colour stretch; nine or eleven,
 * the same number or the same colour in the ten stretch), so the rule change bites. Every other card is a random
 * non-match. Cards are made one after the other against the card before, then the flip times: the gap after each card
 * falls evenly from SNAP_GAP_START_MS to SNAP_GAP_END_MS, plus a pause before the first card of the second and third
 * rule. Integers only; no Math.random.
 */
import { seededRng, type SeededRng } from "./seededRng";
import {
  SNAP_CARDS,
  SNAP_COLOURS,
  SNAP_LEAD_IN_MS,
  SNAP_LURES_PER_PHASE,
  SNAP_MATCHES_PER_PHASE,
  SNAP_PHASE_LEN,
  SNAP_RANK_MAX,
  SNAP_REV,
  SNAP_RULE_COLOUR,
  SNAP_RULE_NUMBER,
  SNAP_RULE_PAUSE_MS,
  SNAP_RULE_TEN,
  SNAP_TIME_MS,
  snapCardsMatch,
  snapDealProblems,
  snapGapMs,
  type SnapCard,
  type SnapPuzzleData,
  type SnapRule,
} from "./snap";

/** Places for a stretch's matches: seeded, none adjacent, none on the stretch's first card (offsets 1 to length − 1). */
function matchOffsets(rng: SeededRng, count: number): Set<number> {
  const order = rng.shuffle(Array.from({ length: SNAP_PHASE_LEN - 1 }, (_, i) => i + 1));
  const chosen = new Set<number>();
  for (const o of order) {
    if (chosen.size >= count) break;
    if (chosen.has(o - 1) || chosen.has(o + 1)) continue;
    chosen.add(o);
  }
  return chosen;
}

const randomCard = (rng: SeededRng): SnapCard => ({ r: rng.int(1, SNAP_RANK_MAX), c: rng.below(SNAP_COLOURS) });

/** A card that matches `prev` under `rule`. */
function matchingCard(rng: SeededRng, rule: SnapRule, prev: SnapCard): SnapCard {
  if (rule === SNAP_RULE_NUMBER) return { r: prev.r, c: rng.below(SNAP_COLOURS) };
  if (rule === SNAP_RULE_COLOUR) {
    // A different number, so a colour match is never also a number match.
    const others = Array.from({ length: SNAP_RANK_MAX }, (_, i) => i + 1).filter((r) => r !== prev.r);
    return { r: rng.pick(others), c: prev.c };
  }
  return { r: 10 - prev.r, c: rng.below(SNAP_COLOURS) };
}

/** A look-alike that does NOT match `prev` under `rule`; null when none can be built (the caller draws a plain non-match). */
function lureCard(rng: SeededRng, rule: SnapRule, prev: SnapCard): SnapCard | null {
  const options: SnapCard[] = [];
  if (rule === SNAP_RULE_NUMBER) {
    // Same colour, a different number.
    for (let r = 1; r <= SNAP_RANK_MAX; r++) if (r !== prev.r) options.push({ r, c: prev.c });
  } else if (rule === SNAP_RULE_COLOUR) {
    // The same number, a different colour (the number rule's habit).
    for (let c = 0; c < SNAP_COLOURS; c++) if (c !== prev.c) options.push({ r: prev.r, c });
  } else {
    // Nine or eleven, the same number (unless that makes ten), the same colour with any non-ten number.
    for (const r of [9 - prev.r, 11 - prev.r]) if (r >= 1 && r <= SNAP_RANK_MAX) for (let c = 0; c < SNAP_COLOURS; c++) options.push({ r, c });
    if (prev.r !== 5) for (let c = 0; c < SNAP_COLOURS; c++) options.push({ r: prev.r, c });
    for (let r = 1; r <= SNAP_RANK_MAX; r++) if (prev.r + r !== 10) options.push({ r, c: prev.c });
  }
  const fine = options.filter((card) => !snapCardsMatch(rule, prev, card));
  return fine.length ? rng.pick(fine) : null;
}

/** A random card that does not match `prev` under `rule`. */
function plainNonMatch(rng: SeededRng, rule: SnapRule, prev: SnapCard): SnapCard {
  for (let tries = 0; tries < 200; tries++) {
    const card = randomCard(rng);
    if (!snapCardsMatch(rule, prev, card)) return card;
  }
  // Unreachable: most random cards miss, so 200 draws all matching never happens on any seed.
  throw new Error("snap: no non-matching card found");
}

export function generateSnap(seed: number): SnapPuzzleData {
  const rng = seededRng(seed);
  const cards: SnapCard[] = [];
  const phases = [0, SNAP_PHASE_LEN, 2 * SNAP_PHASE_LEN];
  for (let p = 0; p < 3; p++) {
    const rule = p as SnapRule;
    const matches = matchOffsets(rng, SNAP_MATCHES_PER_PHASE);
    // Lures sit on non-match offsets after the stretch's first card.
    const spare = rng.shuffle(Array.from({ length: SNAP_PHASE_LEN - 1 }, (_, i) => i + 1).filter((o) => !matches.has(o)));
    const lures = new Set(spare.slice(0, SNAP_LURES_PER_PHASE));
    for (let o = 0; o < SNAP_PHASE_LEN; o++) {
      const prev = cards[cards.length - 1];
      if (o === 0 || !prev) {
        cards.push(randomCard(rng));
        continue;
      }
      if (matches.has(o)) cards.push(matchingCard(rng, rule, prev));
      else if (lures.has(o)) cards.push(lureCard(rng, rule, prev) ?? plainNonMatch(rng, rule, prev));
      else cards.push(plainNonMatch(rng, rule, prev));
    }
  }
  const at: number[] = [SNAP_LEAD_IN_MS];
  for (let i = 1; i < SNAP_CARDS; i++) at.push(at[i - 1]! + snapGapMs(i - 1, SNAP_CARDS) + (phases.includes(i) ? SNAP_RULE_PAUSE_MS : 0));
  const puzzle: SnapPuzzleData = { type: "snap", snapRev: SNAP_REV, timeLimitMs: SNAP_TIME_MS, cards, at, phases };
  const problems = snapDealProblems(puzzle);
  if (problems.length) throw new Error(`snap deal broke its rules: ${problems.join("; ")}`);
  return puzzle;
}
