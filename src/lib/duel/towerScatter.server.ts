/**
 * Server-only: Hanoi's scattered start (towerRev 2, towerScatter.ts). A start is drawn from the spreads with no ring on
 * the gold post whose exact fewest moves lies in the level's band, and one shortest route is read off by walking the
 * distances downhill. Up to ten rings the distances are a full search (towerScatterSolve.ts scatterTable); twelve rings
 * (Expert) come from a bank built offline from the full search over all 4^12 spreads (towerScatterBank.server.ts, built
 * by scripts/tower-scatter-bank.ts, `--check` rebuilds it byte for byte). Every draw goes through Math.random, so a room's
 * seeded deal is the same for every player.
 */
import { encodeTowerMoves, type TowerMove } from "./tower";
import { TOWER_SCATTER_EXPERT } from "./towerScatterBank.server";
import { LOGIC_REV_PARTIAL } from "./partialCredit";
import {
  TOWER_REV_SCATTER,
  TOWER_SCATTER_PEGS,
  towerScatterDealt,
  towerScatterLevelFor,
  type TowerScatterLevel,
} from "./towerScatter";
import { SCATTER_TABLE_MAX, scatterMove, scatterTable } from "./towerScatterSolve";
import type { PuzzleData, TowerPuzzleData } from "./types";

const POSTS = TOWER_SCATTER_PEGS;

/** The spreads with no ring on gold in a band, per rings and band (cached: at most a million codes are scanned once). */
const BANDS = new Map<string, Int32Array>();
export function bandCodes(level: TowerScatterLevel): Int32Array {
  const id = `${level.discs}:${level.minMoves[0]}:${level.minMoves[1]}`;
  const found = BANDS.get(id);
  if (found) return found;
  const table = scatterTable(level.discs);
  const out: number[] = [];
  for (let code = 0; code < table.length; code++) {
    const d = table[code]!;
    if (d < level.minMoves[0] || d > level.minMoves[1]) continue;
    if (!scatteredCode(code, level.discs)) continue;
    out.push(code);
  }
  const codes = Int32Array.from(out);
  BANDS.set(id, codes);
  return codes;
}

/** True when no ring sits on the gold post (frame post 0). */
export function scatteredCode(code: number, discs: number): boolean {
  let c = code;
  for (let d = 0; d < discs; d++) {
    if ((c & 3) === 0) return false;
    c >>>= 2;
  }
  return true;
}

/** A shortest route in the gold post's frame, walking a table downhill (frame moves, the first that steps down). */
export function scatterDownhill(code: number, discs: number): TowerMove[] {
  const table = scatterTable(discs);
  const route: TowerMove[] = [];
  let at = code;
  while (table[at]! > 0) {
    let stepped = false;
    for (let from = 0; from < POSTS && !stepped; from++)
      for (let to = 0; to < POSTS && !stepped; to++) {
        const next = scatterMove(at, discs, from, to);
        if (next !== null && table[next] === table[at]! - 1) {
          route.push({ from, to });
          at = next;
          stepped = true;
        }
      }
    if (!stepped) throw new Error("Hanoi: no downhill move");
  }
  return route;
}

/** A bank entry: the posts of rings 1…12 in the gold post's frame, the fewest moves, one shortest route (a letter a move). */
export function readScatterBankEntry(entry: string): { code: number; minMoves: number; route: TowerMove[] } {
  const [digits = "", min = "", moves = ""] = entry.split(":");
  let code = 0;
  for (let d = digits.length - 1; d >= 0; d--) code = code * POSTS + Number(digits[d]);
  const route = [...moves].map((ch) => {
    const v = ch.charCodeAt(0) - 97;
    return { from: Math.floor(v / POSTS), to: v % POSTS };
  });
  return { code, minMoves: Number(min), route };
}

/**
 * A spread and its route out of the gold post's frame onto real posts: the gold post is `targetPeg`, and the three
 * plain posts take the frame's 1–3 in the order `order` (a permutation of [1, 2, 3]).
 */
export function scatterOntoPosts(code: number, discs: number, route: TowerMove[], targetPeg: number, order: readonly number[]) {
  const real = (f: number) => (f === 0 ? targetPeg : (order[f - 1]! + targetPeg) % POSTS);
  const start: number[][] = Array.from({ length: POSTS }, () => []);
  for (let d = discs; d >= 1; d--) start[real(Math.floor(code / POSTS ** (d - 1)) % POSTS)]!.push(d);
  return { start, solution: route.map((m) => ({ from: real(m.from), to: real(m.to) })) };
}

export const SCATTER_ORDERS = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
] as const;

/** A scattered start for a level's rings (and its clock), every draw from Math.random. */
export function generateTowerScatter(level: TowerScatterLevel, timeLimitMs: number): TowerPuzzleData {
  const targetPeg = Math.floor(Math.random() * POSTS);
  let code: number;
  let minMoves: number;
  let route: TowerMove[];
  let order: readonly number[];
  if (level.discs <= SCATTER_TABLE_MAX) {
    const codes = bandCodes(level);
    if (!codes.length) throw new Error(`Hanoi: no ${level.discs}-ring start in ${level.minMoves.join("–")}`);
    code = codes[Math.floor(Math.random() * codes.length)]!;
    minMoves = scatterTable(level.discs)[code]!;
    route = scatterDownhill(code, level.discs);
    // The table's own frame already covers every arrangement of the plain posts.
    order = SCATTER_ORDERS[0];
  } else {
    const pool = TOWER_SCATTER_EXPERT.filter((e) => {
      const m = Number(e.split(":")[1]);
      return m >= level.minMoves[0] && m <= level.minMoves[1];
    });
    const entry = readScatterBankEntry(pool[Math.floor(Math.random() * pool.length)]!);
    code = entry.code;
    minMoves = entry.minMoves;
    route = entry.route;
    order = SCATTER_ORDERS[Math.floor(Math.random() * SCATTER_ORDERS.length)]!;
  }
  const { start, solution } = scatterOntoPosts(code, level.discs, route, targetPeg, order);
  return {
    type: "tower",
    discs: level.discs,
    start,
    targetPeg,
    minMoves,
    timeLimitMs,
    towerRev: TOWER_REV_SCATTER,
    stats: { discs: level.discs, pegs: POSTS, minMoves, attempts: 1 },
    solution: encodeTowerMoves(solution),
  };
}

/**
 * The deal layer (generate.server.ts DEAL_LAYERS, last): a Hanoi tower dealt on the stamps before (any level: its rings
 * say which, Easy 7, Normal 9, Hard 10, Expert 12) is re-dealt as a scattered start on four posts, `towerRev 2`, keeping
 * its clock and every other stamp; only over partial credit's depthRev 3 (the stamp dealt before). Pinned (`pinPreTowerScatter`), or any other game, unchanged.
 */
export function dealTowerScatter(puzzle: PuzzleData): PuzzleData {
  if (puzzle.type !== "tower" || !towerScatterDealt()) return puzzle;
  if ((puzzle.towerRev ?? 0) >= TOWER_REV_SCATTER) return puzzle;
  // Only over the stamp dealt before (partial credit's depthRev 3), so a check pinning an earlier world keeps it.
  if (puzzle.depthRev !== LOGIC_REV_PARTIAL) return puzzle;
  const level = towerScatterLevelFor(puzzle.discs);
  if (!level) return puzzle;
  const fresh = generateTowerScatter(level, puzzle.timeLimitMs);
  return {
    ...puzzle,
    start: fresh.start,
    targetPeg: fresh.targetPeg,
    minMoves: fresh.minMoves,
    towerRev: TOWER_REV_SCATTER,
    stats: fresh.stats!,
    solution: fresh.solution!,
  };
}
