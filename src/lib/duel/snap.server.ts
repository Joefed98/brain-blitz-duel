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
  SNAP_REV_AGREED,
  SNAP_RULE_COLOUR,
  SNAP_RULE_NUMBER,
  SNAP_RULE_PAUSE_MS,
  SNAP_RULE_TEN,
  SNAP_TIME_MS,
  snapCardsMatch,
  snapDealProblems,
  snapGapMs,
  snapMatches,
  type SnapCard,
  type SnapPuzzleData,
  type SnapRule,
} from "./snap";

import { SNAP_FIRST_MATCH_BY, snapLevels, SNAP_LONG_WAIT, SNAP_OLD_RULE_BY, type SnapBlock, type SnapLevel, type SnapLevelName } from "./snapLevels";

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

/* ------------------------------ snapRev 2: levels, and look-alikes of the rule just left ------------------------------ */

/** Does this non-match look like one: a match of the rule just left, or this rule's own near miss? */
function snapDecoy(rule: SnapRule, old: SnapRule | null, prev: SnapCard, card: SnapCard): boolean {
  if (snapCardsMatch(rule, prev, card)) return false;
  if (old !== null && snapCardsMatch(old, prev, card)) return true;
  if (rule === SNAP_RULE_NUMBER) return prev.c === card.c;
  if (rule === SNAP_RULE_COLOUR) return prev.r === card.r;
  return prev.r === card.r || prev.c === card.c || Math.abs(prev.r + card.r - 10) === 1;
}

const ALL_CARDS: readonly SnapCard[] = Array.from({ length: SNAP_RANK_MAX * SNAP_COLOURS }, (_, i) => ({ r: 1 + Math.floor(i / SNAP_COLOURS), c: i % SNAP_COLOURS }));

/** Places (1 to cards − 1) for a block's matches. */
function agreedOffsets(rng: SeededRng, block: SnapBlock, irregular: boolean): number[] | null {
  const spots = rng.shuffle(Array.from({ length: block.cards - 1 }, (_, i) => i + 1));
  if (!irregular) {
    const chosen = new Set<number>();
    for (const o of spots) if (chosen.size < block.matches && !chosen.has(o - 1) && !chosen.has(o + 1)) chosen.add(o);
    return chosen.size === block.matches ? [...chosen].sort((a, b) => a - b) : null;
  }
  const chosen = spots.slice(0, block.matches).sort((a, b) => a - b);
  return irregularOffsets(chosen) ? chosen : null;
}

/** Hard's spacing: at least one pair in a row, never three, and at least one long wait. */
function irregularOffsets(o: readonly number[]): boolean {
  const gaps = o.slice(1).map((x, i) => x - o[i]!);
  return gaps.includes(1) && gaps.every((g, i) => !(g === 1 && gaps[i + 1] === 1)) && gaps.some((g) => g >= SNAP_LONG_WAIT);
}

/** One block's cards, or null when this draw broke a rule (the caller draws again). */
function agreedBlock(rng: SeededRng, block: SnapBlock, old: SnapRule | null, irregular: boolean): SnapCard[] | null {
  const rule = block.rule;
  const matches = agreedOffsets(rng, block, irregular);
  if (!matches || (old !== null && matches[0]! > SNAP_FIRST_MATCH_BY)) return null;
  const isMatch = new Set(matches);
  const spare = rng.shuffle(Array.from({ length: block.cards - 1 }, (_, i) => i + 1).filter((o) => !isMatch.has(o)));
  const decoys = spare.slice(0, block.decoys);
  const oldRule = new Set(old === null ? [] : decoys.slice(0, block.oldRule));
  if (old !== null && ![...oldRule].some((o) => o <= SNAP_OLD_RULE_BY)) return null;
  const cards: SnapCard[] = [randomCard(rng)];
  for (let o = 1; o < block.cards; o++) {
    const prev = cards[o - 1]!;
    const fits = ALL_CARDS.filter((card) => {
      if (isMatch.has(o)) {
        if (!snapCardsMatch(rule, prev, card)) return false;
        // A colour match is never also a number match, and the first match after a change never fits the old rule too.
        if (rule === SNAP_RULE_COLOUR && prev.r === card.r) return false;
        return !(old !== null && o === matches[0] && snapCardsMatch(old, prev, card));
      }
      if (snapCardsMatch(rule, prev, card)) return false;
      if (old !== null && oldRule.has(o)) return snapCardsMatch(old, prev, card);
      return snapDecoy(rule, old, prev, card) === decoys.includes(o);
    });
    if (!fits.length) return null;
    cards.push(rng.pick(fits));
  }
  return cards;
}

/** The structural rules a snapRev 2 deal keeps at its level (the deal throws on any; the check reads them too). */
export function snapAgreedProblems(puzzle: SnapPuzzleData, level: SnapLevelName): string[] {
  const spec: SnapLevel = snapLevels()[level];
  const out: string[] = [];
  const match = snapMatches(puzzle);
  let from = 0;
  spec.blocks.forEach((block, b) => {
    const old = b > 0 ? spec.blocks[b - 1]!.rule : null;
    if (puzzle.phases[b] !== from || puzzle.rules?.[b] !== block.rule) out.push(`block ${b} is not where its rule is`);
    const at = Array.from({ length: block.cards }, (_, o) => o);
    const matches = at.filter((o) => match[from + o]);
    const pair = (o: number): [SnapCard, SnapCard] => [puzzle.cards[from + o - 1]!, puzzle.cards[from + o]!];
    const decoys = at.filter((o) => o > 0 && !match[from + o] && snapDecoy(block.rule, old, ...pair(o)));
    const oldDecoys = old === null ? [] : decoys.filter((o) => snapCardsMatch(old, ...pair(o)));
    if (matches.length !== block.matches) out.push(`block ${b} holds ${matches.length} matches`);
    if (decoys.length !== block.decoys) out.push(`block ${b} holds ${decoys.length} look-alikes`);
    if (old !== null) {
      if (oldDecoys.length < block.oldRule) out.push(`block ${b} holds ${oldDecoys.length} look-alikes of the old rule`);
      if (!((oldDecoys[0] ?? 99) <= SNAP_OLD_RULE_BY)) out.push(`block ${b}: no early look-alike of the old rule`);
      if (!((matches[0] ?? 99) <= SNAP_FIRST_MATCH_BY)) out.push(`block ${b}: no early match`);
      else if (snapCardsMatch(old, ...pair(matches[0]!))) out.push(`block ${b}: its first match fits the old rule too`);
    }
    if (spec.irregular ? !irregularOffsets(matches) : matches.some((o, i) => matches[i + 1] === o + 1)) out.push(`block ${b}: match spacing`);
    from += block.cards;
  });
  if (puzzle.cards.length !== from || puzzle.at.length !== from || puzzle.gaps?.length !== from) out.push("card and flip counts");
  for (let i = 1; i < from; i++) if (puzzle.at[i] !== puzzle.at[i - 1]! + puzzle.gaps![i - 1]! + (puzzle.phases.includes(i) ? spec.pauseMs : 0)) out.push(`flip ${i} off its time`);
  return out;
}

/** snapRev 2's run at a level, all from the seed. */
export function generateSnapAgreed(seed: number, level: SnapLevelName = "normal"): SnapPuzzleData {
  const spec: SnapLevel = snapLevels()[level];
  const rng = seededRng(seed);
  const cards: SnapCard[] = [];
  const phases: number[] = [];
  spec.blocks.forEach((block, b) => {
    let built: SnapCard[] | null = null;
    for (let tries = 0; !built && tries < 5_000; tries++) built = agreedBlock(rng, block, b > 0 ? spec.blocks[b - 1]!.rule : null, !!spec.irregular);
    if (!built) throw new Error(`snap: no ${level} block ${b} found`);
    phases.push(cards.length);
    cards.push(...built);
  });
  const n = cards.length;
  const gaps = cards.map((_, i) => Math.round(spec.gapStartMs - ((spec.gapStartMs - spec.gapEndMs) * Math.min(i, n - 2)) / (n - 2)));
  const at: number[] = [SNAP_LEAD_IN_MS];
  for (let i = 1; i < n; i++) at.push(at[i - 1]! + gaps[i - 1]! + (phases.includes(i) ? spec.pauseMs : 0));
  const puzzle: SnapPuzzleData = { type: "snap", snapRev: SNAP_REV_AGREED, timeLimitMs: Math.max(SNAP_TIME_MS, 1_000 * Math.floor((at[n - 1]! + gaps[n - 1]!) / 1_000) + 4_000), cards, at, phases, rules: spec.blocks.map((x) => x.rule), gaps };
  const problems = snapAgreedProblems(puzzle, level);
  if (problems.length) throw new Error(`snap ${level} deal broke its rules: ${problems.join("; ")}`);
  return puzzle;
}
