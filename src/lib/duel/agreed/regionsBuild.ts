/**
 * Builds a Regions board with equality links (fillominoRev 4, 22 Dec 2026) from a seed: a filled map and numbers that
 * leave one answer, then numbers taken away until there are several, then the links that rule out every other answer.
 * The other answers are listed whole, so a board is kept only when its links leave exactly one, each link rules out an
 * answer no other link does (take any one away and there are two or more), every size on the map is given, and a
 * person-style solver finishes it inside the clock. Too slow for a live deal: the banks are built by
 * scripts/regions-agreed-bank.ts. Pure, seeded.
 */
import { fillominoGroups, fillominoNeighbours } from "../fillomino";
import { fillominoPartition } from "../fillomino.server";
import { solveFillomino } from "../fillominoSolve";
import { personSeconds, solveLikePerson } from "../logicHuman.server";
import type { SeededRng } from "../seededRng";
import type { FillominoPuzzleData } from "../types";
import { solveRegions } from "./regionsSolve";
import { regionLinkState } from "./regionLinks";
import { FILLOMINO_REV_AGREED, REGIONS_AGREED, type RegionsLevel } from "./regions";

/** The most other answers listed, and the search nodes one listing may take. */
const LIST_MAX = 60;
const LIST_BUDGET = 1_200;
const ADD_BUDGET = 400;
/** Filled maps drawn for one linked board. */
const MAP_DRAWS = 8;
/** Search nodes for the last proofs. */
const PROOF_BUDGET = 60_000;
/** Links considered on one board, and the starts tried for a set of two or three. */
const CANDIDATES = 700;
const PAIR_TRIES = 60;

/** Kept when a person-style solver finishes it inside the clock, in the level's band. */
function fairBoard(level: RegionsLevel, givens: number[], links: number[][], solution: number[]): FillominoPuzzleData | null {
  const L = REGIONS_AGREED.levels[level];
  const board: FillominoPuzzleData = { type: "fillomino", fillominoRev: FILLOMINO_REV_AGREED, size: L.size, givens, links, solution, timeLimitMs: L.timeLimitMs, levelFullByS: L.fullByS };
  const person = solveLikePerson(board);
  if (!person.solved || person.eliminations < L.person[0] || person.eliminations > L.person[1] || personSeconds(board, person) > L.timeLimitMs / 1000) return null;
  return board;
}

/**
 * One try; null when any test fails. On 8 × 8 one number fewer often leaves hundreds of answers, too many to list,
 * so those boards are built with their links from the start.
 */
export function buildRegionsBoard(rng: SeededRng, level: RegionsLevel): FillominoPuzzleData | null {
  return REGIONS_AGREED.levels[level].size >= 8 ? buildLinked(rng, level) : buildListed(rng, level);
}

/** The numbers first, the other answers listed, then the links that rule them out. */
function buildListed(rng: SeededRng, level: RegionsLevel): FillominoPuzzleData | null {
  const L = REGIONS_AGREED.levels[level];
  const { size } = L;
  const n = size * size;
  const all = Array.from({ length: n }, (_, c) => c);
  const start = drawBoard(rng, size);
  if (!start) return null;
  const sol = [...start.solution];
  const givens = [...start.givens];
  const { cells, group } = fillominoGroups(size, sol);
  // A size that enough regions share, for every link.
  const shared = new Map<number, number>();
  for (const m of cells) if (m.length >= 3) shared.set(m.length, (shared.get(m.length) ?? 0) + 1);
  if (L.links.some((arity) => ![...shared.values()].some((k) => k >= arity))) return null;

  // Every link the map allows, by how many cells it joins (its ends in different regions, never side by side).
  const candidates: number[][] = [];
  const joinable = (a: number, b: number) => sol[a] === sol[b] && group[a] !== group[b] && !fillominoNeighbours(size, a).includes(b);
  for (let a = 0; a < n; a++) {
    if (sol[a]! < 3) continue;
    for (let b = a + 1; b < n; b++) {
      if (!joinable(a, b)) continue;
      if (L.links[0] === 2) candidates.push([a, b]);
      else for (let c = b + 1; c < n; c++) if (joinable(a, c) && joinable(b, c)) candidates.push([a, b, c]);
    }
  }
  rng.shuffle(candidates);
  const pool = candidates.slice(0, CANDIDATES);

  // Take numbers away, the most often shown first (the last of a size stays), while the other answers can all be listed;
  // keep the barest board some set of links settles.
  const shown = (v: number) => givens.filter((g) => g === v).length;
  let found: { givens: number[]; links: number[][] } | null = null;
  let misses = 0;
  for (const c of rng.shuffle([...all]).sort((a, b) => shown(givens[b]!) - shown(givens[a]!))) {
    const v = givens[c]!;
    if (!v || shown(v) < 2 || givens.filter(Boolean).length <= L.givens[0]) continue;
    givens[c] = 0;
    const r = solveFillomino(size, givens, LIST_MAX, LIST_BUDGET);
    if (r.exhausted || r.count >= LIST_MAX) {
      givens[c] = v;
      if (++misses > 6) break;
      continue;
    }
    const others = r.solutions.filter((s) => s.some((x, i) => x !== sol[i]));
    if (others.length < L.links.length || givens.filter(Boolean).length > L.givens[1]) continue;
    const links = settle(others);
    if (links) found = { givens: [...givens], links };
    else if (found && others.length > 12) break;
  }
  if (!found) return null;

  /** Links that rule every other answer out between them, each ruling out one the rest do not. */
  function settle(others: readonly number[][]): number[][] | null {
    const groups = others.map((s) => fillominoGroups(size, s).group);
    const full = (1n << BigInt(others.length)) - 1n;
    // Only a linked region may go without a number of its own.
    const bare = cells.flatMap((m, g) => (m.length >= 3 && !m.some((c) => givens[c]) ? [g] : []));
    if (bare.length > L.links.reduce((a, b) => a + b, 0)) return null;
    const usable = pool.flatMap((link) => {
      const fixedEnds = link.filter((c) => givens[c]).length;
      if (L.fixedEnd === "either" ? fixedEnds > 1 : fixedEnds !== (L.fixedEnd ? 1 : 0)) return [];
      let kills = 0n;
      others.forEach((s, i) => {
        if (regionLinkState(link, s, groups[i]!) !== "equal") kills |= 1n << BigInt(i);
      });
      return kills ? [{ link, kills }] : [];
    });
    const covers = (set: typeof usable) => bare.every((g) => set.some((u) => u.link.some((c) => group[c] === g)));
    const apart = (a: readonly number[], b: readonly number[]) => sol[a[0]!] !== sol[b[0]!];
    const k = L.links.length;
    if (k === 1) {
      const hit = usable.find((u) => u.kills === full && covers([u]));
      return hit ? [hit.link] : null;
    }
    for (let t = 0; t < PAIR_TRIES && usable.length >= k; t++) {
      const set = [rng.pick(usable)];
      while (set.length < k - 1) set.push(rng.pick(usable));
      if (set.some((u, i) => set.some((w, j) => j > i && !apart(u.link, w.link)))) continue;
      const so = set.reduce((m, u) => m | u.kills, 0n);
      if (so === full) continue;
      const last = usable.find((u) => {
        if ((so | u.kills) !== full || !set.every((w) => apart(u.link, w.link))) return false;
        const whole = [...set, u];
        return covers(whole) && whole.every((w) => whole.reduce((m, x) => (x === w ? m : m | x.kills), 0n) !== full);
      });
      if (last) return [...set, last].map((u) => u.link);
    }
    return null;
  }

  return fairBoard(level, found.givens, found.links, sol);
}

/** The links first, then the fewest numbers that leave one answer with them, kept when each link turns out to be needed. */
function buildLinked(rng: SeededRng, level: RegionsLevel): FillominoPuzzleData | null {
  const L = REGIONS_AGREED.levels[level];
  const { size } = L;
  const n = size * size;
  const all = Array.from({ length: n }, (_, c) => c);
  // Of several filled maps, the one with fewest regions: each region takes a number unless a link speaks for it.
  let map: number[] | null = null;
  let fewest = Infinity;
  for (let i = 0; i < MAP_DRAWS; i++) {
    const m = fillominoPartition(rng, size);
    const k = m ? fillominoGroups(size, m).cells.filter((x) => x.length >= 3).length : Infinity;
    if (k < fewest) [map, fewest] = [m, k];
  }
  if (!map) return null;
  const sol = map;
  const { cells, group } = fillominoGroups(size, sol);
  const bySize = new Map<number, number[]>();
  cells.forEach((m, g) => {
    if (m.length >= 3) bySize.set(m.length, [...(bySize.get(m.length) ?? []), g]);
  });
  const links: number[][] = [];
  for (const arity of L.links) {
    const sizes = [...bySize.entries()].filter(([, gs]) => gs.length >= arity);
    if (!sizes.length) return null;
    const [v, gs] = rng.pick(sizes);
    bySize.delete(v);
    const link = rng.shuffle([...gs]).slice(0, arity).map((g) => rng.pick(cells[g]!));
    if (link.some((a) => link.some((b) => fillominoNeighbours(size, a).includes(b)))) return null;
    links.push(link);
  }
  // The ends stay blank and their regions have no number to start with: the link has to speak for them.
  const ends = new Set(links.flat());
  const linked = new Set(links.flat().map((c) => group[c]!));
  const givens = new Array<number>(n).fill(0);
  const total = () => givens.filter(Boolean).length;
  const shown = (v: number) => givens.filter((g) => g === v).length;
  cells.forEach((m, g) => {
    if (!linked.has(g)) givens[rng.pick(m)] = sol[m[0]!]!;
  });
  for (const v of new Set(sol)) {
    if (givens.includes(v)) continue;
    const spots = all.filter((c) => sol[c] === v && !ends.has(c));
    givens[rng.pick(spots)] = v;
  }
  // Thinned while a person-style solver still finishes it inside the band: every step of that solver is a rule or a
  // choice ruled out, so a board it finishes has one answer (proved again by the search below).
  const fair = () => {
    const p = solveLikePerson({ type: "fillomino", size, givens, links });
    return p.solved && p.eliminations <= L.person[1];
  };
  const blanks = rng.shuffle(all.filter((c) => !givens[c] && !ends.has(c)));
  while (blanks.length && !fair()) for (const c of blanks.splice(0, 3)) givens[c] = sol[c]!;
  if (!blanks.length) return null;
  // The most often shown first; the last of a size stays.
  for (const c of rng.shuffle([...all]).sort((a, b) => shown(givens[b]!) - shown(givens[a]!))) {
    const v = givens[c]!;
    if (!v || shown(v) < 2 || total() <= L.givens[0]) continue;
    if (v >= 3 && !linked.has(group[c]!) && cells[group[c]!]!.filter((x) => givens[x]).length < 2) continue;
    givens[c] = 0;
    if (!fair()) givens[c] = v;
  }
  if (total() > L.givens[1]) return null;
  for (let i = 0; i < links.length; i++) if (solveRegions(size, givens, links.filter((_, j) => j !== i), 2, PROOF_BUDGET).count < 2) return null;
  const proof = solveRegions(size, givens, links, 2, PROOF_BUDGET);
  return !proof.exhausted && proof.count === 1 ? fairBoard(level, givens, links, sol) : null;
}

/** A filled map, one number a region, then more where answers differ until one is left. */
function drawBoard(rng: SeededRng, size: number): { givens: number[]; solution: number[] } | null {
  const n = size * size;
  let solution: number[] | null = null;
  for (let i = 0; i < 200 && !solution; i++) solution = fillominoPartition(rng, size);
  if (!solution) return null;
  const sol = solution;
  const givens = new Array<number>(n).fill(0);
  for (const m of fillominoGroups(size, sol).cells) givens[rng.pick(m)] = sol[m[0]!]!;
  for (;;) {
    const r = solveFillomino(size, givens, 2, ADD_BUDGET);
    if (!r.exhausted && r.count === 1) return { givens, solution: sol };
    const other = r.solutions.find((s) => s.some((v, c) => v !== sol[c]));
    const spots = givens.flatMap((g, c) => (!g && (!other || other[c] !== sol[c]) ? [c] : []));
    if (!spots.length || givens.filter(Boolean).length > n / 2) return null;
    const c = rng.pick(spots);
    givens[c] = sol[c]!;
  }
}
