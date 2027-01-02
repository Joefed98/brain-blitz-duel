/**
 * Crowns (id `queens`) generator and solvers (11 Dec 2026), server only. Every board is built from the room seed salted
 * by type (`saltSeed(seed, "queens")`), so a room's players all get the same grid; nothing random per device.
 *
 * Build: a seeded placement of the queens (perLine in every row and column, none touching), then regions grown from
 * them (one queen a region; on Expert two neighbouring queens' patches merged into one region), then a repair loop:
 * while the exact solver finds a second solution, one square under one of its queens (never a queen of the intended
 * solution) moves to a neighbouring region, keeping every region joined. A board is dealt only when the exact solver
 * proves exactly one solution AND the person-like solver finishes it by deduction and one-step trials alone, with its
 * eliminations inside the level's band; otherwise the next placement is drawn (bounded, deterministic).
 *
 * One state model serves both solvers: each square unknown, queen or ruled out; the rules of deduction (a queen rules
 * out its eight neighbours; a unit with all its queens rules out the rest; a unit with exactly as many open squares as
 * queens still needed takes them all; a row or column can't fit the queens it needs without two touching; and the
 * person's pigeonhole rule: when L regions lie wholly inside L consecutive rows (or columns), every other square of
 * those rows is ruled out). The exact solver branches on a square of the tightest unit; the person-like solver only
 * tries "if this square held a queen…" one step deep and rules it out when that runs into a contradiction (as
 * logicHuman.server.ts does for the other Logic games). Integers only; no Math.random.
 */
import { saltSeed, seededRng, type SeededRng } from "./seededRng";
import {
  QUEENS_LEVEL_RULES,
  QUEENS_REV,
  queensNeighbours,
  queensOrth,
  queensRulesMet,
  queensUnits,
  type QueensLevel,
  type QueensPuzzleData, QUEENS_PACE_RULES, type QueensLevelRule } from "./queens";
import { levelPaceLive } from "./levelPace";
import { QUEENS_PACE_BANK } from "./queensPaceBank.server";
import { QUEENS_EXPERT_BANK } from "./queensExpertBank.server";

const UNK = 0;
const QUEEN = 1;
const NO = 2;

interface Board {
  size: number;
  k: number;
  regions: readonly number[];
  units: number[][];
  /** Units by cell. */
  cellUnits: number[][];
  neighbours: number[][];
  /** Row units are 0 … size − 1, columns size … 2size − 1, regions after. */
  regionUnits: number[];
}

function board(size: number, k: number, regions: readonly number[]): Board {
  const units = queensUnits(size, regions);
  const cellUnits: number[][] = Array.from({ length: size * size }, () => []);
  units.forEach((u, i) => u.forEach((c) => cellUnits[c]!.push(i)));
  return {
    size,
    k,
    regions,
    units,
    cellUnits,
    neighbours: Array.from({ length: size * size }, (_, c) => queensNeighbours(size, c)),
    regionUnits: units.map((_, i) => i).filter((i) => i >= 2 * size),
  };
}

/** The most non-touching queens that fit on a line's open squares (positions along the line, ascending). */
function maxOnLine(positions: readonly number[]): number {
  let n = 0;
  let last = -10;
  for (const p of positions)
    if (p - last >= 2) {
      n++;
      last = p;
    }
  return n;
}

function place(b: Board, st: Uint8Array, cell: number): boolean {
  if (st[cell] === NO) return false;
  if (st[cell] === QUEEN) return true;
  st[cell] = QUEEN;
  for (const n of b.neighbours[cell]!) {
    if (st[n] === QUEEN) return false;
    st[n] = NO;
  }
  return true;
}

/**
 * The rules of deduction to a fixed point, in place; false on a contradiction. `pigeonhole` adds the regions-in-rows
 * rule (on for both solvers: it is how people solve these boards).
 */
function deduce(b: Board, st: Uint8Array, pigeonhole = true): boolean {
  const { size, k, units } = b;
  for (let changed = true; changed; ) {
    changed = false;
    for (let u = 0; u < units.length; u++) {
      const unit = units[u]!;
      let q = 0;
      let open = 0;
      for (const c of unit) {
        if (st[c] === QUEEN) q++;
        else if (st[c] === UNK) open++;
      }
      if (q > k || q + open < k) return false;
      if (open === 0) continue;
      if (q === k) {
        for (const c of unit) if (st[c] === UNK) st[c] = NO;
        changed = true;
      } else if (q + open === k) {
        for (const c of unit) if (st[c] === UNK && !place(b, st, c)) return false;
        changed = true;
      } else if (u < 2 * size && k > 1) {
        // A row or column: can the queens it still needs fit on its open squares without touching?
        const pos: number[] = [];
        unit.forEach((c, i) => {
          if (st[c] === UNK) pos.push(i);
        });
        if (maxOnLine(pos) < k - q) return false;
      }
    }
    if (changed) continue;
    if (pigeonhole) {
      const r = pigeon(b, st);
      if (r === null) return false;
      if (r) changed = true;
    }
  }
  return true;
}

/**
 * L regions wholly inside L consecutive rows (or columns) take all those rows' queens: rule out the rest of them. More
 * regions than lines is a contradiction. Returns whether anything changed, or null on a contradiction.
 */
function pigeon(b: Board, st: Uint8Array): boolean | null {
  const { size, units, regionUnits } = b;
  let changed = false;
  for (const byCol of [false, true]) {
    // Each region's span of rows (or columns) over its squares not ruled out.
    const spans = regionUnits.map((u) => {
      let lo = size;
      let hi = -1;
      for (const c of units[u]!) {
        if (st[c] === NO) continue;
        const line = byCol ? c % size : Math.floor(c / size);
        if (line < lo) lo = line;
        if (line > hi) hi = line;
      }
      return [lo, hi] as const;
    });
    for (let a = 0; a < size; a++)
      for (let z = a; z < size; z++) {
        const L = z - a + 1;
        if (L >= size) continue;
        const inside: number[] = [];
        spans.forEach(([lo, hi], i) => {
          if (lo >= a && hi <= z) inside.push(regionUnits[i]!);
        });
        if (inside.length > L) return null;
        if (inside.length !== L) continue;
        const keep = new Set<number>();
        for (const u of inside) for (const c of units[u]!) keep.add(c);
        for (let line = a; line <= z; line++) {
          for (const c of units[byCol ? size + line : line]!) {
            if (st[c] === UNK && !keep.has(c)) {
              st[c] = NO;
              changed = true;
            }
          }
        }
      }
  }
  return changed;
}

function finished(b: Board, st: Uint8Array): boolean {
  for (let r = 0; r < b.size; r++) {
    let q = 0;
    for (const c of b.units[r]!) if (st[c] === QUEEN) q++;
    if (q !== b.k) return false;
  }
  return true;
}

/** The open square to branch on: the first open square of the unit with the fewest open squares still needing queens. */
function branchCell(b: Board, st: Uint8Array): number {
  let best = -1;
  let bestOpen = Infinity;
  for (const unit of b.units) {
    let open = 0;
    let first = -1;
    let q = 0;
    for (const c of unit) {
      if (st[c] === UNK) {
        open++;
        if (first < 0) first = c;
      } else if (st[c] === QUEEN) q++;
    }
    if (q < b.k && open > 0 && open < bestOpen) {
      bestOpen = open;
      best = first;
    }
  }
  return best;
}

/**
 * The exact solver: the board's solutions, up to `limit` (2 proves uniqueness), as sorted queen-cell lists. Plain
 * deduction (no pigeonhole) plus branching, so its proof does not lean on the person's rules.
 */
export function queensSolutions(size: number, k: number, regions: readonly number[], limit = 2): number[][] {
  const b = board(size, k, regions);
  const out: number[][] = [];
  const walk = (st: Uint8Array) => {
    if (out.length >= limit) return;
    if (!deduce(b, st, false)) return;
    if (finished(b, st)) {
      const qs: number[] = [];
      st.forEach((s, c) => {
        if (s === QUEEN) qs.push(c);
      });
      if (queensRulesMet({ size, perLine: k as 1 | 2, regions: [...regions] }, qs)) out.push(qs);
      return;
    }
    const cell = branchCell(b, st);
    if (cell < 0) return;
    const a = st.slice();
    if (place(b, a, cell)) walk(a);
    const n = st.slice();
    n[cell] = NO;
    walk(n);
  };
  walk(new Uint8Array(size * size));
  return out;
}

export interface QueensHumanSolve {
  /** Finished by deduction and one-step trials alone. */
  solved: boolean;
  /** One-step trials that ruled a square out (0: rules of deduction alone). */
  eliminations: number;
  /** Trials made in all. */
  trials: number;
}

/**
 * The person-like solver: the rules of deduction to a fixed point; then, for each open square, "if a queen stood
 * here…" one step deep: a contradiction rules the square out. It never guesses and never looks two steps ahead. A
 * board it can't finish needs guessing.
 */
export function queensSolveLikeAPerson(size: number, k: number, regions: readonly number[], trialCap = 50_000): QueensHumanSolve {
  const b = board(size, k, regions);
  const st = new Uint8Array(size * size);
  const out: QueensHumanSolve = { solved: false, eliminations: 0, trials: 0 };
  if (!deduce(b, st)) return out;
  for (;;) {
    if (finished(b, st)) return { ...out, solved: true };
    let progress = false;
    for (let c = 0; c < st.length; c++) {
      if (st[c] !== UNK) continue;
      if (out.trials >= trialCap) return out;
      out.trials++;
      const t = st.slice();
      if (!place(b, t, c) || !deduce(b, t)) {
        st[c] = NO;
        out.eliminations++;
        if (!deduce(b, st)) return out;
        progress = true;
        break;
      }
    }
    if (!progress) return out;
  }
}

/**
 * Forced starts: the crowns plain deduction places from the empty board, before any "what if" is needed. Fewer means
 * more reading before the first run of placements (Hard deals from queensRev 2 keep this low).
 */
export function queensForcedStarts(size: number, k: number, regions: readonly number[]): number {
  const st = new Uint8Array(size * size);
  if (!deduce(board(size, k, regions), st)) return size * k;
  return st.reduce((n, s) => n + (s === QUEEN ? 1 : 0), 0);
}

/* -------------------------------------------------------------------------- */
/*  Generation                                                                 */
/* -------------------------------------------------------------------------- */

/** A seeded placement: k queens in every row and column, none touching; null when the draw fails. */
export function drawPlacement(size: number, k: number, rng: SeededRng): number[] | null {
  const cols = new Array<number>(size).fill(0);
  const rows: number[][] = [];
  // Every non-touching choice of k columns for one row.
  const choices: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) {
      choices.push([...acc]);
      return;
    }
    for (let c = start; c < size; c++) rec(c + 2, [...acc, c]);
  };
  rec(0, []);
  let budget = 20_000;
  const walk = (r: number): boolean => {
    if (r === size) return cols.every((n) => n === k);
    if (--budget < 0) return false;
    // Each column must still be able to take its queens in the rows left (never two in neighbouring rows).
    for (let c = 0; c < size; c++) if (k - cols[c]! > Math.ceil((size - r) / 2)) return false;
    const prev = rows[r - 1] ?? [];
    for (const ch of rng.shuffle(choices)) {
      if (ch.some((c) => cols[c]! >= k || prev.some((p) => Math.abs(p - c) <= 1))) continue;
      rows.push(ch);
      ch.forEach((c) => cols[c]!++);
      if (walk(r + 1)) return true;
      rows.pop();
      ch.forEach((c) => cols[c]!--);
    }
    return false;
  };
  if (!walk(0)) return null;
  return rows.flatMap((ch, r) => ch.map((c) => r * size + c)).sort((a, b) => a - b);
}

/** Grows one patch from each seed cell, a random frontier square at a time, until every square belongs to one. */
export function growPatches(size: number, seeds: readonly number[], rng: SeededRng): number[] {
  const owner = new Array<number>(size * size).fill(-1);
  seeds.forEach((s, i) => (owner[s] = i));
  let left = size * size - seeds.length;
  while (left > 0) {
    const frontier: [number, number][] = [];
    for (let c = 0; c < owner.length; c++) {
      if (owner[c]! >= 0) continue;
      for (const n of queensOrth(size, c)) if (owner[n]! >= 0) frontier.push([c, owner[n]!]);
    }
    const [cell, g] = frontier[rng.below(frontier.length)]!;
    owner[cell] = g;
    left--;
  }
  return owner;
}

/** Expert: pairs the 2size patches into size regions, each pair touching; null when no pairing is found. */
export function pairPatches(size: number, patch: readonly number[], count: number, rng: SeededRng): number[] | null {
  const adj: Set<number>[] = Array.from({ length: count }, () => new Set());
  patch.forEach((g, c) => {
    for (const n of queensOrth(size, c)) if (patch[n] !== g) adj[g]!.add(patch[n]!);
  });
  const mate = new Array<number>(count).fill(-1);
  let budget = 5_000;
  const walk = (): boolean => {
    const a = mate.indexOf(-1);
    if (a < 0) return true;
    if (--budget < 0) return false;
    for (const b of rng.shuffle([...adj[a]!])) {
      if (mate[b] !== -1 || b === a) continue;
      mate[a] = b;
      mate[b] = a;
      if (walk()) return true;
      mate[a] = -1;
      mate[b] = -1;
    }
    return false;
  };
  if (!walk()) return null;
  const id = new Array<number>(count).fill(-1);
  let next = 0;
  for (let g = 0; g < count; g++) {
    if (id[g] !== -1) continue;
    id[g] = next;
    id[mate[g]!] = next;
    next++;
  }
  return patch.map((g) => id[g]!);
}

/** True when the region's squares, less `without`, are still all joined. */
function joinedWithout(size: number, regions: readonly number[], g: number, without: number): boolean {
  const cells = regions.map((x, c) => (x === g && c !== without ? c : -1)).filter((c) => c >= 0);
  if (!cells.length) return false;
  const set = new Set(cells);
  const seen = new Set([cells[0]!]);
  const stack = [cells[0]!];
  while (stack.length) {
    const c = stack.pop()!;
    for (const n of queensOrth(size, c))
      if (set.has(n) && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
  }
  return seen.size === set.size;
}

/** Ids renumbered 0 … in order of first appearance (row by row), so equal boards store equally. */
function normalise(regions: readonly number[]): number[] {
  const map = new Map<number, number>();
  return regions.map((g) => {
    if (!map.has(g)) map.set(g, map.size);
    return map.get(g)!;
  });
}

/** The most region changes one repair makes before the placement is dropped. */
const REPAIR_STEPS = 80;

/**
 * Moves squares under a second solution's queens into neighbouring regions until the board has exactly one solution
 * (the intended one). Null when it can't get there within its budget.
 */
export function repair(size: number, k: number, start: number[], target: readonly number[], rng: SeededRng): number[] | null {
  const regions = [...start];
  const fixed = new Set(target);
  const key = target.join(",");
  for (let step = 0; step < REPAIR_STEPS; step++) {
    // The target stays a solution (its queens' squares never move), so any other solution found is a rival.
    const sols = queensSolutions(size, k, regions, 2);
    const other = sols.find((s) => s.join(",") !== key);
    if (!other) return regions;
    // First a square under one of the rival's queens; when none can move, any square on a region's edge (a nudge that
    // changes the board so the next rival differs).
    const rivalSquares = rng.shuffle(other.filter((c) => !fixed.has(c)));
    const edgeSquares = rng.shuffle(regions.map((_, c) => c).filter((c) => !fixed.has(c)));
    let moved = false;
    for (const cell of [...rivalSquares, ...edgeSquares]) {
      const from = regions[cell]!;
      const to = rng.shuffle([...new Set(queensOrth(size, cell).map((n) => regions[n]!))].filter((g) => g !== from));
      if (!to.length || !joinedWithout(size, regions, from, cell)) continue;
      regions[cell] = to[0]!;
      moved = true;
      break;
    }
    if (!moved) return null;
  }
  return null;
}

export interface QueensBuild {
  regions: number[];
  solution: number[];
  grade: { eliminations: number; trials: number };
  /** Placements drawn before this one was kept. */
  tries: number;
}

/** The most placements one deal draws before falling back to the widest band. */
const MAX_TRIES = 400;

/**
 * One board for a level from a seed: unique (the exact solver), finished by the person-like solver inside the level's
 * band. Deterministic for a seed. If no board lands in the band within MAX_TRIES, the first unique person-solvable board
 * met is kept (never one that needs guessing).
 */
export function buildQueens(seed: number, level: QueensLevel, rule: QueensLevelRule = QUEENS_LEVEL_RULES[level]): QueensBuild {
  const { size, perLine: k } = rule;
  const rng = seededRng(saltSeed(seed, `queens:${level}`));
  let fallback: QueensBuild | null = null;
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const solution = drawPlacement(size, k, rng);
    if (!solution) continue;
    let regions: number[] | null;
    if (k === 1) regions = growPatches(size, solution, rng);
    else {
      const patch = growPatches(size, solution, rng);
      regions = pairPatches(size, patch, solution.length, rng);
      // Each region must hold exactly two of the solution's queens (always true: one queen a patch, two patches each).
    }
    if (!regions) continue;
    const fixedRegions = repair(size, k, regions, solution, rng);
    if (!fixedRegions) continue;
    const human = queensSolveLikeAPerson(size, k, fixedRegions);
    if (!human.solved) continue;
    const build: QueensBuild = {
      regions: normalise(fixedRegions),
      solution,
      grade: { eliminations: human.eliminations, trials: human.trials },
      tries,
    };
    const [lo, hi] = rule.eliminations;
    if (human.eliminations >= lo && human.eliminations <= hi) return build;
    fallback ??= build;
  }
  if (fallback) return fallback;
  throw new Error(`queens: no board for ${level} from seed ${seed}`);
}

/** The deal: the room seed (or practice's seed) and the level. Normal stores no `level`. */
export function generateQueens(seed: number, level: QueensLevel = "normal"): QueensPuzzleData {
  const pace = levelPaceLive();
  const rule = (pace ? QUEENS_PACE_RULES : QUEENS_LEVEL_RULES)[level];
  const b = level === "expert" ? (pace ? fromPaceBank(seed) : fromBank(seed)) : buildQueens(seed, level, rule);
  return {
    type: "queens",
    queensRev: QUEENS_REV,
    ...(level === "normal" ? {} : { level }),
    timeLimitMs: rule.timeLimitMs,
    levelFullByS: rule.fullByS,
    size: rule.size,
    perLine: rule.perLine,
    regions: b.regions,
    grade: b.grade,
    solution: b.solution,
  };
}

/** Expert: the bank's board for this seed (salted, so it draws apart from the other levels). */
export function queensExpertIndex(seed: number): number {
  return saltSeed(seed, "queens:expert:bank") % QUEENS_EXPERT_BANK.length;
}

function fromBank(seed: number): QueensBuild {
  const e = QUEENS_EXPERT_BANK[queensExpertIndex(seed)]!;
  return {
    regions: [...e.regions].map(Number),
    solution: [...e.solution],
    grade: { eliminations: e.eliminations, trials: e.trials },
    tries: 0,
  };
}

/**
 * Expert since 2 Jan 2027: a board of the wide bank (queensPaceBank.server.ts, "regions|the two columns of each row"), turned
 * and mirrored by the seed, so one entry is eight boards. Its regions are named again in the order they are met.
 */
function fromPaceBank(seed: number): QueensBuild {
  const at = saltSeed(seed, "queens:expert:pace");
  const [regions = "", columns = ""] = QUEENS_PACE_BANK[Math.floor(at / 8) % QUEENS_PACE_BANK.length]!.split("|");
  const n = QUEENS_PACE_RULES.expert.size;
  const from = Array.from({ length: n * n }, (_, c) => {
    let [x, y] = [c % n, Math.floor(c / n)];
    if (at & 1) x = n - 1 - x;
    if (at & 2) y = n - 1 - y;
    return at & 4 ? x * n + y : y * n + x;
  });
  const crowns = new Set([...columns].map((col, i) => Math.floor(i / 2) * n + Number(col)));
  const turned = normalise(from.map((c) => Number(regions[c])));
  const human = queensSolveLikeAPerson(n, 2, turned);
  return { regions: turned, solution: from.flatMap((c, i) => (crowns.has(c) ? [i] : [])), grade: { eliminations: human.eliminations, trials: human.trials }, tries: 0 };
}

/** The public half the phone gets (no solution). */
export function queensPublic(p: QueensPuzzleData): QueensPuzzleData {
  const { solution: _solution, ...pub } = p;
  return pub;
}
