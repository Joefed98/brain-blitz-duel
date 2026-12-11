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
  TRIO_TIME_MS,
  findTrios,
  hasTrio,
  trioClaim,
  trioDeckSize,
  trioDims,
  trioStart,
  type TrioLevel,
  type TrioPuzzleData,
  type TrioState,
} from "./trio";
import { trioRule } from "./standard/trioRules";

export interface TrioProof {
  ok: boolean;
  /** Tables visited, and the deepest claim count reached. */
  nodes: number;
  depth: number;
}

/** Walks every claim sequence up to `depth` claims; `ok` unless some table dealt holds no trio. */
export function proveTrioDeal(puzzle: Pick<TrioPuzzleData, "deck" | "level">, depth: number, nodeCap = 3_000_000): TrioProof {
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

/** The deal: a shuffled deck whose tables are all proved. Deterministic in (seed, level). */
export function generateTrio(seed: number, level?: TrioLevel): TrioPuzzleData {
  const dims = level === "easy" ? 3 : 4;
  const rule = trioRule(level);
  const all = Array.from({ length: trioDeckSize(dims) }, (_, i) => i);
  for (let attempt = 0; attempt < 200; attempt++) {
    const deck = seededRng(saltSeed(seed, `trio${attempt}`)).shuffle(all);
    const puzzle: TrioPuzzleData = { type: "trio", trioRev: TRIO_REV, timeLimitMs: TRIO_TIME_MS, ...(level ? { level } : {}), goal: rule.goal, deck };
    // A table is needed before each of the goal's claims: depth goal − 1.
    if (proveTrioDeal(puzzle, rule.goal - 1).ok) return puzzle;
  }
  throw new Error("trio: no provable deck in 200 shuffles");
}
