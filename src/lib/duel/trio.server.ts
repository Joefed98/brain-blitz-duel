/**
 * Trio's deal (Dec 2026, trioRev 1), server only. The whole deck is shuffled from the room seed (the caller salts it by
 * type, generate.server.ts `gameSeed`), so every player gets the same cards in the same order.
 *
 * The proof: every table dealt holds at least one trio, whichever trios the player takes. `proveTrioDeal` walks every
 * claim sequence (every trio on every table the player needs before the goal's last claim) through the same `trioClaim` the server's replay uses
 * and fails on the first table with no trio; a deck that fails is thrown away and the next seeded shuffle tried. Integers
 * only; no Math.random.
 */
import { seededRng, saltSeed } from "./seededRng";
import {
  TRIO_REV,
  TRIO_REV_SHORT,
  TRIO_TIME_MS,
  findTrios,
  hasTrio,
  trioClaim,
  trioDeckCards,
  trioDims,
  trioFailedFeatures,
  trioStart,
  type TrioLevel,
  type TrioPuzzleData,
  type TrioState,
} from "./trio";
import { prePatternDec22Pinned } from "./patternDec22";
import { trioGoalNow, trioRule, trioRuleOf } from "./standard/trioRules";

export interface TrioProof {
  ok: boolean;
  /** Tables visited, and the deepest claim count reached. */
  nodes: number;
  depth: number;
}

/** Walks every claim sequence up to `depth` claims; `ok` unless some table dealt holds no trio. */
export function proveTrioDeal(puzzle: Pick<TrioPuzzleData, "deck" | "level" | "trioRev">, depth: number, nodeCap = 3_000_000): TrioProof {
  const dims = trioDims(puzzle);
  let nodes = 0;
  // A table reached again by another order of the same claims has the same future: visit it once.
  const seen = new Set<string>();
  const walk = (state: TrioState, d: number): boolean => {
    const key = `${d}|${[...state.table].sort((x, y) => (x ?? -1) - (y ?? -1)).join(",")}|${state.queue.join(",")}`;
    if (seen.has(key)) return true;
    seen.add(key);
    nodes += 1;
    if (nodes > nodeCap) return false;
    if (!hasTrio(state.table, dims)) return false;
    if (d >= depth) return true;
    for (const slots of findTrios(state.table, dims)) {
      const next = trioClaim(state, slots, dims);
      if (!next || !walk(next, d + 1)) return false;
    }
    return true;
  };
  const ok = walk(trioStart(puzzle), 0);
  return { ok, nodes, depth };
}

/** TRIAL (Joe tunes): Hard and Expert deal the best of this many shuffles on trioRev 2 (see `trioTemptation`). */
export const TRIO_DECK_TRIES = 12;

/**
 * How well a deck suits its level over a straight run to the goal and its extras (the first trio on each table taken):
 * Hard wants tempting near matches (three cards failing on one feature only), Expert few trios on the table at once.
 */
export function trioTemptation(puzzle: TrioPuzzleData): number {
  const rule = trioRuleOf(puzzle);
  let state = trioStart(puzzle);
  let total = 0;
  for (let i = 0; i < rule.goal + rule.extrasFullAt; i++) {
    const trios = findTrios(state.table);
    if (puzzle.level === "expert") total -= trios.length;
    else {
      const t = state.table as number[];
      for (let a = 0; a < t.length; a++) for (let b = a + 1; b < t.length; b++) for (let c = b + 1; c < t.length; c++) if (trioFailedFeatures([t[a]!, t[b]!, t[c]!]).length === 1) total++;
    }
    state = trioClaim(state, trios[0]!)!;
  }
  return total;
}

/** trioRev 2's deal: its tables always hold a trio by the refill rule itself (trio.ts), so only the level's taste picks. */
function generateTrioShort(seed: number, level?: TrioLevel): TrioPuzzleData {
  const all = trioDeckCards(level);
  let best: TrioPuzzleData | null = null;
  let most = -Infinity;
  for (let attempt = 0; attempt < (level === "hard" || level === "expert" ? TRIO_DECK_TRIES : 1); attempt++) {
    const deck = seededRng(saltSeed(seed, `trio${attempt}`)).shuffle(all);
    const puzzle: TrioPuzzleData = { type: "trio", trioRev: TRIO_REV_SHORT, timeLimitMs: TRIO_TIME_MS, ...(level ? { level } : {}), goal: trioGoalNow(level), deck };
    const taste = trioTemptation(puzzle);
    if (taste > most) [best, most] = [puzzle, taste];
  }
  return best!;
}

/** The deal: a shuffled deck whose tables are all proved. Deterministic in (seed, level). */
export function generateTrio(seed: number, level?: TrioLevel): TrioPuzzleData {
  if (!prePatternDec22Pinned()) return generateTrioShort(seed, level);
  const rule = trioRule(level);
  const all = trioDeckCards(level);
  for (let attempt = 0; attempt < 200; attempt++) {
    const deck = seededRng(saltSeed(seed, `trio${attempt}`)).shuffle(all);
    const puzzle: TrioPuzzleData = { type: "trio", trioRev: TRIO_REV, timeLimitMs: TRIO_TIME_MS, ...(level ? { level } : {}), goal: rule.goal, deck };
    // A table is needed before each of the goal's claims: depth goal − 1.
    if (proveTrioDeal(puzzle, rule.goal - 1).ok) return puzzle;
  }
  throw new Error("trio: no provable deck in 200 shuffles");
}
