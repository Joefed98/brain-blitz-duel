/**
 * Builds Gridlock's tall level banks (the Pattern redesign, 14 Dec 2026, unblockRev 5): Hard on a 7×8 lot and Expert
 * on a 7×9 lot, the exit on the middle row (src/lib/levels/pattern/unblock.levels.ts `UNBLOCK_TALL_LEVELS`). The
 * method is scripts/unblock-levels-bank.ts's (whose 7×7 banks stay as they are for unblockRev 4), with columns, rows
 * and the exit row apart:
 *
 * Seeded and rebuildable byte for byte. Entry i of a level starts from entry i of the level's 7×7 bank: its cars taken
 * off in a seeded order (judged on the 7×7 lot: the first loss that keeps it in range, else the one that keeps it
 * deepest) until it and two lorries for each added row fit the car count, then lifted onto the tall lot with each
 * added row above it holding two sideways lorries and one open bay (so they slide; no row is ever filled across). A
 * seeded hill-climbing walk of WALK_STEPS cars added, removed or moved (half the cars placed reach into an added row)
 * then reshapes it, each step kept while the lot's hardest layout is no shallower. The board is the first layout (in
 * exploration order) at the drawn depth or the lot's hardest, whichever is less, from which every shortest solution
 * moves a car on each added row (`everyShortestUses`), and a layout no earlier entry has. At most 17 vehicles (16 cars
 * and the gold one, so the base-8 layout number is exact) and at most STATE_CAP layouts a lot (under
 * src/lib/duel/puzzleProgress.ts's 200,000, so unfinished credit is exact). The exact distance of every reachable
 * layout is found by breadth-first search outward from every solved layout (slides are reversible), so the stored
 * minimum is the true minimum and the stored solution one shortest solution.
 *
 * Expert's range on the tall lot is 32–38 moves (unblock.levels.ts): with the added rows in play and no more than 17
 * vehicles, the climb rarely passes the mid 30s on a 7×9 lot (the 7×7 Expert's 40–48 came with parked rows).
 *
 *   bun scripts/unblock-tall-bank.ts            rebuild and write src/lib/duel/unblockTallBank.server.ts
 *   bun scripts/unblock-tall-bank.ts --check    rebuild and compare with the file, writing nothing
 *   bun scripts/unblock-tall-bank.ts [--check] --jobs=4 [--parts-dir=<dir>]   the same, each level in 4 parts side by
 *                                               side (with a parts dir, kept there and resumed from it)
 *   bun scripts/unblock-tall-bank.ts --level=hard --count=5            a quick trial (prints, writes nothing)
 *   bun scripts/unblock-tall-bank.ts --level=hard --from=a --count=b --raw=<file>   entries a…b-1 into <file>
 *   bun scripts/unblock-tall-bank.ts --merge=<hard parts>,<expert parts>  the file from such runs (parts joined by "+")
 *
 * Parts built apart are checked for shared layouts when merged; --check rebuilds each level in order.
 */
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { UNBLOCK_TALL_LEVELS, type UnblockTallSettings } from "../src/lib/levels/pattern/unblock.levels";
import { UNBLOCK_LEVEL_BANK } from "../src/lib/duel/unblockLevelsBank.server";
import { saltSeed, seededRng, type SeededRng } from "../src/lib/duel/seededRng";

export const TALL_BANK_FILE = "src/lib/duel/unblockTallBank.server.ts";
/** The boards each level's bank holds. */
export const TALL_BANK_SIZE = 120;
export const TALL_LEVELS = ["hard", "expert"] as const;
export type TallLevel = (typeof TALL_LEVELS)[number];
/** The 7×7 banks' exit row (their boards are lifted onto the tall lots so it becomes the middle row). */
const EXIT_7 = 2;
/** Part of the seed stream's rules: changing it changes every board. */
const STATE_CAP = 150_000;
const MAX_ATTEMPTS = 300;
/** Attempts from one 7×7 board before the next board along is tried (some boards climb poorly on the tall lot). */
const SEED_TRIES = 4;
/** Seeded mutations tried from the lifted start (a hill climb on the lot's hardest layout). */
const WALK_STEPS: Record<TallLevel, number> = { hard: 150, expert: 250 };
/** The most vehicles a lot may hold (16 cars and the gold one): 8^17 = 2^51, so a base-8 layout key is exact. */
const MAX_VEHICLES = 17;

export interface V {
  id: number;
  row: number;
  col: number;
  len: number;
  axis: "h" | "v";
}

export function tallSettings(level: TallLevel): UnblockTallSettings {
  return UNBLOCK_TALL_LEVELS[level];
}

function cells(v: V, C: number): number[] {
  return Array.from({ length: v.len }, (_, i) => (v.axis === "h" ? v.row * C + v.col + i : (v.row + i) * C + v.col));
}

/**
 * The walk's start: the level's own 7×7 board (its entry of the unblockRev 4 bank, already in the level's range),
 * lifted onto the tall lot (rows added above it, so its exit row becomes the tall lot's middle row), the added rows
 * left open: the walk fills them with cars that play. Cars are taken off (the first, in a seeded order) until the lot
 * holds at most the level's car count.
 */
function liftedLayout(rng: SeededRng, s: UnblockTallSettings, seedLayout: string): V[] | null {
  const shift = s.exit - EXIT_7;
  let vs: V[] = seedLayout.split(",").map((part) => {
    const m = /^(\d+)([hv])(\d)(\d)(\d)$/.exec(part)!;
    return { id: Number(m[1]), axis: m[2] === "v" ? "v" : "h", len: Number(m[3]), row: Number(m[4]), col: Number(m[5]) };
  });
  // Each added row takes two lorries with one bay open between or beside them (never filled across, so they slide).
  const perRow = 2;
  // The cars to take off are judged on the 7×7 lot (the first, in a seeded order, whose loss keeps it in range).
  while (vs.length - 1 + perRow * shift > s.cars[1]) {
    const order = vs.slice(1).map((_, k) => k + 1);
    for (let k = order.length - 1; k > 0; k--) {
      const j = rng.below(k + 1);
      [order[k], order[j]] = [order[j]!, order[k]!];
    }
    // The first whose 7×7 lot stays in range, else the one that keeps it deepest (the walk climbs from there).
    let best: V[] | null = null;
    let bestMax = -1;
    for (const drop of order) {
      const cand = renumber(vs.filter((_, i) => i !== drop));
      const max = component(cand, 7, 7, EXIT_7)?.max ?? -1;
      if (max > bestMax) (best = cand), (bestMax = max);
      if (max >= s.minMoves[0]) break;
    }
    if (!best) return null;
    vs = best;
  }
  vs = vs.map((v) => ({ ...v, row: v.row + shift }));
  for (let row = 0; row < shift; row++) {
    const gap = rng.below(3);
    const cols = gap === 0 ? [1, 4] : gap === 1 ? [0, 4] : [0, 3];
    for (const col of cols) vs.push({ id: vs.length, axis: "h", len: 3, row, col });
  }
  return vs;
}

/** The rows the tall lot adds above the 7×7 board's (Hard row 0, Expert rows 0 and 1). */
export function addedRows(s: UnblockTallSettings): number[] {
  return Array.from({ length: s.exit - EXIT_7 }, (_, r) => r);
}

/** A row filled across by sideways cars: none of them can ever move (parked filler, never dealt). */
export function packedRows(vs: readonly V[], C: number, R: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < R; r++) if (vs.filter((v) => v.axis === "h" && v.row === r).reduce((n, v) => n + v.len, 0) === C) out.push(r);
  return out;
}

/** Whether a slide of `v` from `from` to `to` moves a car on row `r` (before or after the slide). */
export function slideTouchesRow(v: Pick<V, "axis" | "len" | "row">, from: number, to: number, r: number): boolean {
  if (v.axis === "h") return v.row === r;
  return (from <= r && r < from + v.len) || (to <= r && r < to + v.len);
}

/** One try at a random car or lorry in a free spot (never sideways on the exit row), or null. */
export function randomCar(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings, taken?: Set<number>): V | null {
  const C = s.cols, R = s.rows;
  const used = taken ?? new Set(vs.flatMap((v) => cells(v, C)));
  const axis = rng.below(2) === 0 ? "h" : "v";
  const len = rng.next() < 0.4 ? 2 : 3;
  const row = rng.below(axis === "v" ? R - len + 1 : R);
  const col = rng.below(axis === "h" ? C - len + 1 : C);
  if (axis === "h" && row === s.exit) return null;
  const car: V = { id: vs.length, row, col, len, axis };
  return cells(car, C).some((c) => used.has(c)) ? null : car;
}

function placeCar(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings): V | null {
  // Half the cars placed must reach into an added row, so the walk keeps putting cars there.
  const added = addedRows(s);
  const intoAdded = rng.below(2) === 0;
  for (let t = 0; t < 60; t++) {
    const car = randomCar(rng, vs, s);
    if (!car) continue;
    if (intoAdded && !added.some((r) => (car.axis === "h" ? car.row === r : car.row <= r && r < car.row + car.len))) continue;
    return car;
  }
  return null;
}

const serialise = (vs: readonly V[]) => vs.map((v) => `${v.id}${v.axis}${v.len}${v.row}${v.col}`).join(",");

export interface Component {
  /** The vehicles in the layout number (every one but the cars of a row packed with sideways cars, which never move). */
  moving: number[];
  count: number;
  keys: Float64Array;
  dist: Int16Array;
  indexOf(key: number): number;
  neighbours(key: number, visit: (next: number, car: number, to: number) => void): void;
  max: number;
}

export const keyOf = (vs: readonly V[]) => vs.reduce((k, v) => k * 8 + (v.axis === "h" ? v.col : v.row), 0);

/**
 * Explores the whole component of `meta`'s layout on a C×R lot with the exit on row E, then breadth-first search
 * outward from every solved layout gives each layout its exact fewest moves. Null when the component is larger than
 * `cap` or holds no solved layout.
 */
export function component(all: readonly V[], C: number, R: number, E: number, cap = STATE_CAP): Component | null {
  const moving = movingOf(all, C, R);
  if (moving.length > MAX_VEHICLES) return null;
  const meta = moving.map((i) => all[i]!);
  const V = meta.length;
  // Never a layout with two vehicles on one bay or one off the lot.
  const used = new Uint8Array(C * R);
  for (const v of all) {
    if (v.axis === "h" ? v.col + v.len > C || v.row >= R : v.row + v.len > R || v.col >= C) return null;
    for (const c of cells(v, C)) {
      if (used[c]) return null;
      used[c] = 1;
    }
  }
  const walls = new Uint8Array(C * R);
  for (let i = 0; i < all.length; i++) {
    if (moving.includes(i)) continue;
    for (let c = 0; c < all[i]!.len; c++) walls[all[i]!.row * C + all[i]!.col + c] = 1;
  }
  const horiz = meta.map((v) => v.axis === "h");
  const lens = meta.map((v) => v.len);
  const line = meta.map((v) => (v.axis === "h" ? v.row : v.col));
  const span = meta.map((v) => (v.axis === "h" ? C : R));
  const place = new Array<number>(V);
  for (let i = 0, p = 1; i < V; i++) (place[V - 1 - i] = p), (p *= 8);
  if (!horiz[0] || line[0] !== E) return null;
  const goalPos = C - lens[0]!;
  const cell = (i: number, p: number) => (horiz[i] ? line[i]! * C + p : p * C + line[i]!);
  let keys = new Float64Array(4096);
  let count = 0;
  let slots = new Int32Array(1 << 14).fill(-1);
  let mask = slots.length - 1;
  const hash = (k: number) => {
    let h = Math.imul((k % 4294967296) ^ Math.imul(Math.floor(k / 4294967296), 0x85ebca6b), 0x9e3779b1);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    return (h ^ (h >>> 13)) & mask;
  };
  const find = (k: number): number => {
    for (let h = hash(k); ; h = (h + 1) & mask) {
      const j = slots[h]!;
      if (j === -1 || keys[j] === k) return h;
    }
  };
  const add = (k: number): void => {
    const h = find(k);
    if (slots[h] !== -1) return;
    if (count >= keys.length) {
      const grown = new Float64Array(keys.length * 2);
      grown.set(keys);
      keys = grown;
    }
    keys[count] = k;
    slots[h] = count++;
    if (count * 2 > slots.length) {
      slots = new Int32Array(slots.length * 2).fill(-1);
      mask = slots.length - 1;
      for (let i = 0; i < count; i++) slots[find(keys[i]!)] = i;
    }
  };
  const indexOf = (k: number) => slots[find(k)]!;
  const pos = new Uint8Array(V);
  const occ = new Uint8Array(C * R);
  const neighbours = (key: number, visit: (next: number, car: number, to: number) => void) => {
    let k = key;
    for (let i = V - 1; i >= 0; i--) {
      pos[i] = k % 8;
      k = Math.floor(k / 8);
    }
    occ.set(walls);
    for (let i = 0; i < V; i++) for (let c = 0; c < lens[i]!; c++) occ[cell(i, pos[i]! + c)] = 1;
    for (let i = 0; i < V; i++) {
      const p = pos[i]!;
      const base = key - p * place[i]!;
      for (let t = p - 1; t >= 0 && !occ[cell(i, t)]; t--) visit(base + t * place[i]!, moving[i]!, t);
      for (let t = p + 1; t + lens[i]! - 1 <= span[i]! - 1 && !occ[cell(i, t + lens[i]! - 1)]; t++) visit(base + t * place[i]!, moving[i]!, t);
    }
  };
  add(keyOf(meta));
  for (let s = 0; s < count; s++) {
    neighbours(keys[s]!, add);
    if (count > cap) return null;
  }
  const dist = new Int16Array(count).fill(-1);
  const goldPlace = place[0]!;
  let frontier: number[] = [];
  for (let j = 0; j < count; j++) {
    if (Math.floor(keys[j]! / goldPlace) % 8 === goalPos) {
      dist[j] = 0;
      frontier.push(j);
    }
  }
  if (!frontier.length) return null;
  let max = 0;
  for (let d = 1; frontier.length; d++) {
    const next: number[] = [];
    for (const j of frontier) {
      neighbours(keys[j]!, (nk) => {
        const i = indexOf(nk);
        if (dist[i] === -1) {
          dist[i] = d;
          next.push(i);
        }
      });
    }
    if (next.length) max = d;
    frontier = next;
  }
  return { moving, count, keys: keys.subarray(0, count), dist, indexOf, neighbours, max };
}

/**
 * The vehicles a layout number holds: on a lot of more than 17 vehicles every car of a row packed with sideways cars
 * is left out (none can ever move); src/lib/duel/puzzleProgress.ts reads the lot the same way.
 */
export function movingOf(all: readonly V[], C: number, R: number): number[] {
  const packed = new Set<number>();
  if (all.length > MAX_VEHICLES) {
    for (let r = 0; r < R; r++) {
      const inRow = all.filter((v) => v.axis === "h" && v.row === r);
      if (inRow.reduce((n, v) => n + v.len, 0) === C) for (const v of inRow) packed.add(all.indexOf(v));
    }
  }
  return all.map((_, i) => i).filter((i) => !packed.has(i));
}

export function placeAt(all: readonly V[], key: number, moving: readonly number[]): V[] {
  const out = all.map((v) => ({ ...v }));
  let k = key;
  for (let j = moving.length - 1; j >= 0; j--) {
    const v = out[moving[j]!]!;
    const p = k % 8;
    k = Math.floor(k / 8);
    if (v.axis === "h") v.col = p;
    else v.row = p;
  }
  return out;
}

const renumber = (vs: readonly V[]) => vs.map((v, id) => ({ ...v, id }));

export function mutate(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings): V[] | null {
  const cars = vs.length - 1;
  const op = rng.below(3);
  if (op === 0 && cars < s.cars[1]) {
    const car = placeCar(rng, vs, s);
    return car ? [...vs, car] : null;
  }
  if (op === 1 && cars > s.cars[0]) {
    const drop = 1 + rng.below(cars);
    return renumber(vs.filter((_, i) => i !== drop));
  }
  const drop = 1 + rng.below(cars);
  const rest = renumber(vs.filter((_, i) => i !== drop));
  const car = placeCar(rng, rest, s);
  return car ? [...rest, car] : null;
}

/**
 * Whether every shortest solution from layout `at` moves a car on each of `rows` (a car whose cells, before or after
 * the slide, lie on the row): for each row, no route down the distance gradient avoids it.
 */
export function everyShortestUses(all: readonly V[], comp: Component, at: number, rows: readonly number[]): boolean {
  const Vn = comp.moving.length;
  const place: number[] = [];
  for (let i = 0, p = 1; i < Vn; i++) (place[Vn - 1 - i] = p), (p *= 8);
  const slot = new Map(comp.moving.map((car, i) => [car, i]));
  for (const r of rows) {
    // avoid[j]: 0 unknown, 1 a route avoiding row r reaches the exit, 2 none does.
    const avoid = new Uint8Array(comp.count);
    const avoids = (j: number): boolean => {
      if (comp.dist[j] === 0) return true;
      if (avoid[j]) return avoid[j] === 1;
      const key = comp.keys[j]!;
      const d = comp.dist[j]!;
      let found = false;
      const nexts: { n: number; car: number; to: number }[] = [];
      comp.neighbours(key, (next, car, to) => {
        const n = comp.indexOf(next);
        if (comp.dist[n] === d - 1) nexts.push({ n, car, to });
      });
      for (const { n, car, to } of nexts) {
        const i = slot.get(car)!;
        const from = Math.floor(key / place[i]!) % 8;
        if (slideTouchesRow(all[car]!, from, to, r)) continue;
        if (avoids(n)) {
          found = true;
          break;
        }
      }
      avoid[j] = found ? 1 : 2;
      return found;
    };
    if (avoids(at)) return false;
  }
  return true;
}

/**
 * One attempt from the lifted start (see the file's header): "layout|minimum|solution", or null. The walk climbs
 * (a step is kept while the lot's hardest layout is at least the level's lowest minimum, or no worse than before),
 * then the board is the first layout at the drawn depth (or the lot's hardest, whichever is less) from which every
 * shortest solution moves a car on each added row.
 */
function attempt(rng: SeededRng, s: UnblockTallSettings, seedLayout: string, steps: number): string | null {
  const C = s.cols, R = s.rows, E = s.exit;
  const drawn = rng.int(s.minMoves[0], s.minMoves[1]);
  const target = s.minMoves[0];
  const lifted = liftedLayout(rng, s, seedLayout);
  if (!lifted) return null;
  let lot: V[] = lifted;
  let comp = component(lot, C, R, E);
  let score = comp ? comp.max : -1;
  for (let step = 0; step < steps; step++) {
    const next = mutate(rng, lot, s);
    if (!next || packedRows(next, C, R).length) continue;
    const c = component(next, C, R, E);
    if (!c || c.max < score) continue;
    comp = c;
    score = c.max;
    let at = 0;
    for (let i = 0; i < c.count; i++) if (c.dist[i]! > c.dist[at]!) at = i;
    lot = placeAt(next, c.keys[at]!, c.moving);
  }
  if (!comp || score < target || lot.length - 1 < s.cars[0] || lot.length - 1 > s.cars[1]) return null;
  if (comp.moving.length !== lot.length || packedRows(lot, C, R).length) return null;
  const depth = Math.min(drawn, score);
  const added = addedRows(s);
  let at = -1;
  for (let i = 0; i < comp.count; i++) {
    if (comp.dist[i] === depth && everyShortestUses(lot, comp, i, added)) {
      at = i;
      break;
    }
  }
  if (at < 0) return null;
  const start = placeAt(lot, comp.keys[at]!, comp.moving);
  const moves: string[] = [];
  let key = comp.keys[at]!;
  for (let d = depth; d > 0; d--) {
    let chosen: { next: number; car: number; to: number } | null = null;
    comp.neighbours(key, (next, car, to) => {
      if (!chosen && comp!.dist[comp!.indexOf(next)] === d - 1) chosen = { next, car, to };
    });
    const c = chosen as { next: number; car: number; to: number } | null;
    if (!c) throw new Error(`no step down the distance gradient: ${serialise(lot)} at ${comp.keys[at]} depth ${depth} d ${d} key ${key} count ${comp.count} dist ${comp.dist[comp.indexOf(key)]}`);
    moves.push(`${c.car}:${c.to}`);
    key = c.next;
  }
  return `${serialise(start)}|${depth}|${moves.join(";")}`;
}

export function buildTallEntry(level: TallLevel, i: number, earlier: ReadonlySet<string>): { entry: string; attempts: number } {
  const s = tallSettings(level);
  const seeds = UNBLOCK_LEVEL_BANK[level];
  for (let a = 0; a < MAX_ATTEMPTS; a++) {
    // Entry i's own 7×7 board for the first SEED_TRIES attempts, then the next board along, and so on.
    const seedLayout = seeds[(i + Math.floor(a / SEED_TRIES)) % seeds.length]!.split("|")[0]!;
    const rng = seededRng(saltSeed(saltSeed(i, `unblock-tall:${level}`), String(a)));
    const entry = attempt(rng, s, seedLayout, WALK_STEPS[level]);
    if (!entry) continue;
    if (earlier.has(entry.split("|")[0]!)) continue;
    return { entry, attempts: a + 1 };
  }
  throw new Error(`unblock tall ${level} entry ${i}: nothing after ${MAX_ATTEMPTS} attempts`);
}

export function buildTallLevel(level: TallLevel, count: number, log = false, from = 0, done: readonly string[] = [], onEntry?: (entry: string) => void): string[] {
  // `done`: entries from..from+done.length-1 already built (a resumed run): the build is deterministic, so they stand.
  const out: string[] = [...done];
  const seen = new Set<string>(done.map((e) => e.split("|")[0]!));
  const began = Date.now();
  for (let i = from + done.length; i < count; i++) {
    const { entry, attempts } = buildTallEntry(level, i, seen);
    seen.add(entry.split("|")[0]!);
    out.push(entry);
    onEntry?.(entry);
    if (log) console.log(`${level} #${i}: min ${entry.split("|")[1]} (${((Date.now() - began) / 1000).toFixed(1)} s, ${attempts} attempts)`);
  }
  return out;
}

export function tallBankSource(banks: Record<TallLevel, string[]>): string {
  const block = (level: TallLevel) => {
    const s = tallSettings(level);
    return `  // ${level}: ${s.cols}×${s.rows}, exit on row ${s.exit}, ${s.minMoves[0]}–${s.minMoves[1]} moves at the minimum, ${s.cars[0]}–${s.cars[1]} cars besides the gold one.\n  ${level}: [\n${banks[level].map((l) => `    "${l}",`).join("\n")}\n  ],`;
  };
  return `/**
 * Gridlock's tall level banks (the Pattern redesign, 14 Dec 2026, unblockRev 5) — generated by
 * scripts/unblock-tall-bank.ts from UNBLOCK_TALL_LEVELS in src/lib/levels/pattern/unblock.levels.ts; rebuilt byte for
 * byte with \`--check\`. Each entry is "layout|minimum moves|one shortest solution" on the level's lot (Hard 7×8 with
 * the exit on row 3, Expert 7×9 with the exit on row 4), the minimum proved by breadth-first search over the whole lot.
 * No row is parked full, and every shortest solution moves a car on each row the tall lot adds (Hard row 0, Expert
 * rows 0 and 1).
 */

export const UNBLOCK_TALL_BANK: Record<"hard" | "expert", readonly string[]> = {
${TALL_LEVELS.map(block).join("\n")}
};
`;
}

/**
 * `--jobs=N`: each level's entries built in N runs side by side (contiguous parts, this script's `--level --from
 * --count --raw`), then joined. A part never sees an earlier part's layouts, so the join is refused if two parts share
 * one (an in-order build would have skipped it); otherwise it is exactly the in-order build.
 */
async function buildInParts(jobs: number, partsDir?: string): Promise<Record<TallLevel, string[]>> {
  const dir = partsDir ?? mkdtempSync(join(tmpdir(), "unblock-tall-"));
  const runs: { level: TallLevel; file: string; done: Promise<number> }[] = [];
  const queue = TALL_LEVELS.flatMap((level) =>
    Array.from({ length: jobs }, (_, k) => ({ level, from: Math.floor((TALL_BANK_SIZE * k) / jobs), to: Math.floor((TALL_BANK_SIZE * (k + 1)) / jobs) })),
  );
  const script = new URL(import.meta.url).pathname;
  const running = new Set<Promise<number>>();
  for (const part of queue) {
    while (running.size >= jobs) await Promise.race(running);
    const file = join(dir, `${part.level}-${part.from}.txt`);
    const proc = Bun.spawn(["bun", script, `--level=${part.level}`, `--from=${part.from}`, `--count=${part.to}`, `--raw=${file}`], { stdout: "inherit", stderr: "inherit" });
    const done = proc.exited.then((code) => {
      running.delete(done);
      return code;
    });
    running.add(done);
    runs.push({ level: part.level, file, done });
  }
  const codes = await Promise.all(runs.map((r) => r.done));
  if (codes.some((c) => c !== 0)) throw new Error("a part failed");
  const banks = Object.fromEntries(TALL_LEVELS.map((l) => [l, runs.filter((r) => r.level === l).flatMap((r) => readFileSync(r.file, "utf8").trim().split("\n"))])) as Record<TallLevel, string[]>;
  if (!partsDir) rmSync(dir, { recursive: true, force: true });
  for (const l of TALL_LEVELS) {
    if (new Set(banks[l].map((e) => e.split("|")[0])).size !== banks[l].length) throw new Error(`${l}: parts share a layout (rebuild in order)`);
  }
  return banks;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const arg = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const only = arg("level") as TallLevel | undefined;
  const merge = arg("merge");
  if (merge) {
    const files = merge.split(",");
    const banks = Object.fromEntries(
      TALL_LEVELS.map((l, k) => [l, files[k]!.split("+").flatMap((f) => readFileSync(f, "utf8").trim().split("\n"))]),
    ) as Record<TallLevel, string[]>;
    for (const l of TALL_LEVELS) {
      if (banks[l].length !== TALL_BANK_SIZE) throw new Error(`${l}: ${banks[l].length} entries, not ${TALL_BANK_SIZE}`);
      if (new Set(banks[l].map((e) => e.split("|")[0])).size !== TALL_BANK_SIZE) throw new Error(`${l}: parts share a layout (rebuild in order)`);
    }
    writeFileSync(TALL_BANK_FILE, tallBankSource(banks));
    console.log(`wrote ${TALL_BANK_FILE}`);
    process.exit(0);
  }
  if (only) {
    const t = Date.now();
    const raw = arg("raw");
    const from = Number(arg("from") ?? 0);
    const count = Number(arg("count") ?? TALL_BANK_SIZE);
    // The raw file takes each entry as it is built, and a run on an unfinished file carries on from it.
    const done = raw && existsSync(raw) ? readFileSync(raw, "utf8").split("\n").filter(Boolean) : [];
    const entries = buildTallLevel(only, count, true, from, done, raw ? (e) => appendFileSync(raw, `${e}\n`) : undefined);
    const mins = entries.map((e) => Number(e.split("|")[1]));
    const cars = entries.map((e) => e.split("|")[0]!.split(",").length - 1);
    console.log(`${only}: ${entries.length} in ${((Date.now() - t) / 1000).toFixed(1)} s; minimums ${mins.join(" ")}; cars ${cars.join(" ")}`);
    process.exit(0);
  }
  const jobs = Number(arg("jobs") ?? 1);
  const banks = (jobs > 1 ? await buildInParts(jobs, arg("parts-dir")) : Object.fromEntries(TALL_LEVELS.map((l) => [l, buildTallLevel(l, TALL_BANK_SIZE, true)]))) as Record<TallLevel, string[]>;
  const source = tallBankSource(banks);
  if (args.includes("--check")) {
    const ok = readFileSync(TALL_BANK_FILE, "utf8") === source;
    console.log(ok ? "unblock tall banks rebuild byte for byte" : "FAIL: unblock tall banks differ from the file");
    process.exit(ok ? 0 : 1);
  }
  writeFileSync(TALL_BANK_FILE, source);
  console.log(`wrote ${TALL_BANK_FILE}`);
}
