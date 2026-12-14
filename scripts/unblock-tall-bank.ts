/**
 * Builds Gridlock's tall level banks (the Pattern redesign, 14 Dec 2026, unblockRev 5): Hard on a 7×8 lot and Expert
 * on a 7×9 lot, the exit on the middle row (src/lib/levels/pattern/unblock.levels.ts `UNBLOCK_TALL_LEVELS`). The
 * method is scripts/unblock-levels-bank.ts's (whose 7×7 banks stay as they are for unblockRev 4), with columns, rows
 * and the exit row apart:
 *
 * Seeded and rebuildable byte for byte. Entry i of a level starts from entry i of the level's 7×7 bank (already in the
 * level's range): its cars taken off in a seeded order (judged on the 7×7 lot) until the parked rows fit the car count,
 * then lifted onto the tall lot with every added row above it parked full (three sideways cars, which never move), so
 * the board is exactly as deep as on 7×7. A seeded walk of WALK_STEPS cars added, removed or moved then reshapes it,
 * each step kept only while the lot's hardest layout stays in range; the board is the first layout (in exploration
 * order) at the drawn depth or the lot's hardest, whichever is less, and a layout no earlier entry has. The exact
 * distance of every reachable layout is found by breadth-first search outward from every solved layout (slides are
 * reversible), so the stored minimum is the true minimum and the stored solution one shortest solution.
 *
 *   bun scripts/unblock-tall-bank.ts            rebuild and write src/lib/duel/unblockTallBank.server.ts
 *   bun scripts/unblock-tall-bank.ts --check    rebuild and compare with the file, writing nothing
 *   bun scripts/unblock-tall-bank.ts --level=hard --count=5            a quick trial (prints, writes nothing)
 *   bun scripts/unblock-tall-bank.ts --level=hard --from=a --count=b --raw=<file>   entries a…b-1 into <file>
 *   bun scripts/unblock-tall-bank.ts --merge=<hard parts>,<expert parts>  the file from such runs (parts joined by "+")
 *
 * Parts built apart are checked for shared layouts when merged; --check rebuilds each level in order.
 */
import { readFileSync, writeFileSync } from "node:fs";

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
const STATE_CAP = 20_000;
const MAX_ATTEMPTS = 300;
/** Seeded mutations tried from the parked start, each kept only while the lot stays in the level's range. */
const WALK_STEPS = 40;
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
 * lifted onto the tall lot (rows added above it, so its exit row becomes the tall lot's middle row), with the added row
 * next to the board parked full (a lorry and two cars across, which can't move), so no car of the board can reach the
 * new room and the board is exactly as deep as before. Cars are then taken off (the first, in a seeded order, whose
 * loss keeps the lot in range) until the lot holds at most the level's car count. Null if that can't be done.
 */
function parkedLayout(rng: SeededRng, s: UnblockTallSettings, seedLayout: string): V[] | null {
  const shift = s.exit - EXIT_7;
  let vs: V[] = seedLayout.split(",").map((part) => {
    const m = /^(\d+)([hv])(\d)(\d)(\d)$/.exec(part)!;
    return { id: Number(m[1]), axis: m[2] === "v" ? "v" : "h", len: Number(m[3]), row: Number(m[4]), col: Number(m[5]) };
  });
  const lens = [[3, 2, 2], [2, 3, 2], [2, 2, 3]][rng.below(3)]!;
  // Parked, the board plays exactly as on its 7×7 lot, so the cars to take off are judged there.
  while (vs.length - 1 + lens.length * shift > s.cars[1]) {
    const order = vs.slice(1).map((_, k) => k + 1);
    for (let k = order.length - 1; k > 0; k--) {
      const j = rng.below(k + 1);
      [order[k], order[j]] = [order[j]!, order[k]!];
    }
    const next = order
      .map((drop) => renumber(vs.filter((_, i) => i !== drop)))
      .find((cand) => (component(cand, 7, 7, EXIT_7)?.max ?? -1) >= s.minMoves[0]);
    if (!next) return null;
    vs = next;
  }
  vs = vs.map((v) => ({ ...v, row: v.row + shift }));
  for (let row = shift - 1; row >= 0; row--) {
    let col = 0;
    for (const len of row === shift - 1 ? lens : [...lens].reverse()) {
      vs.push({ id: vs.length, axis: "h", len, row, col });
      col += len;
    }
  }
  return vs;
}

/** One try at a random car or lorry in a free spot (never sideways on the exit row), or null. */
function randomCar(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings, taken?: Set<number>): V | null {
  const C = s.cols, R = s.rows;
  const used = taken ?? new Set(vs.flatMap((v) => cells(v, C)));
  const axis = rng.below(2) === 0 ? "h" : "v";
  const len = rng.next() < 0.66 ? 2 : 3;
  const row = rng.below(axis === "v" ? R - len + 1 : R);
  const col = rng.below(axis === "h" ? C - len + 1 : C);
  if (axis === "h" && row === s.exit) return null;
  const car: V = { id: vs.length, row, col, len, axis };
  return cells(car, C).some((c) => used.has(c)) ? null : car;
}

function placeCar(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings): V | null {
  for (let t = 0; t < 60; t++) {
    const car = randomCar(rng, vs, s);
    if (car) return car;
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

function placeAt(all: readonly V[], key: number, moving: readonly number[]): V[] {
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

function mutate(rng: SeededRng, vs: readonly V[], s: UnblockTallSettings): V[] | null {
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

/** One attempt from the parked start (see the file's header): "layout|minimum|solution", or null. */
function attempt(rng: SeededRng, s: UnblockTallSettings, seedLayout: string): string | null {
  const C = s.cols, R = s.rows, E = s.exit;
  const drawn = rng.int(s.minMoves[0], s.minMoves[1]);
  const target = s.minMoves[0];
  const start0 = parkedLayout(rng, s, seedLayout);
  if (!start0) return null;
  let lot: V[] = start0;
  let comp = component(lot, C, R, E);
  let score = comp ? comp.max : -1;
  for (let step = 0; step < WALK_STEPS; step++) {
    const next = mutate(rng, lot, s);
    if (!next) continue;
    const c = component(next, C, R, E);
    if (!c || c.max < target) continue;
    comp = c;
    score = c.max;
    let at = 0;
    for (let i = 0; i < c.count; i++) if (c.dist[i]! > c.dist[at]!) at = i;
    lot = placeAt(next, c.keys[at]!, c.moving);
  }
  if (!comp || score < target || lot.length - 1 < s.cars[0]) return null;
  const depth = Math.min(drawn, score);
  let at = -1;
  for (let i = 0; i < comp.count; i++) {
    if (comp.dist[i] === depth) {
      at = i;
      break;
    }
  }
  const start = placeAt(lot, comp.keys[at]!, comp.moving);
  const moves: string[] = [];
  let key = comp.keys[at]!;
  for (let d = depth; d > 0; d--) {
    let chosen: { next: number; car: number; to: number } | null = null;
    comp.neighbours(key, (next, car, to) => {
      if (!chosen && comp!.dist[comp!.indexOf(next)] === d - 1) chosen = { next, car, to };
    });
    const c = chosen as { next: number; car: number; to: number } | null;
    if (!c) throw new Error("no step down the distance gradient");
    moves.push(`${c.car}:${c.to}`);
    key = c.next;
  }
  return `${serialise(start)}|${depth}|${moves.join(";")}`;
}

export function buildTallEntry(level: TallLevel, i: number, earlier: ReadonlySet<string>): { entry: string; attempts: number } {
  const s = tallSettings(level);
  const seeds = UNBLOCK_LEVEL_BANK[level];
  const seedLayout = seeds[i % seeds.length]!.split("|")[0]!;
  for (let a = 0; a < MAX_ATTEMPTS; a++) {
    const rng = seededRng(saltSeed(saltSeed(i, `unblock-tall:${level}`), String(a)));
    const entry = attempt(rng, s, seedLayout);
    if (!entry) continue;
    if (earlier.has(entry.split("|")[0]!)) continue;
    return { entry, attempts: a + 1 };
  }
  throw new Error(`unblock tall ${level} entry ${i}: nothing after ${MAX_ATTEMPTS} attempts`);
}

export function buildTallLevel(level: TallLevel, count: number, log = false, from = 0): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const began = Date.now();
  for (let i = from; i < count; i++) {
    const { entry, attempts } = buildTallEntry(level, i, seen);
    seen.add(entry.split("|")[0]!);
    out.push(entry);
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
 */

export const UNBLOCK_TALL_BANK: Record<"hard" | "expert", readonly string[]> = {
${TALL_LEVELS.map(block).join("\n")}
};
`;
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
    const entries = buildTallLevel(only, count, true, from);
    if (raw) writeFileSync(raw, `${entries.join("\n")}\n`);
    const mins = entries.map((e) => Number(e.split("|")[1]));
    const cars = entries.map((e) => e.split("|")[0]!.split(",").length - 1);
    console.log(`${only}: ${entries.length} in ${((Date.now() - t) / 1000).toFixed(1)} s; minimums ${mins.join(" ")}; cars ${cars.join(" ")}`);
    process.exit(0);
  }
  const banks = Object.fromEntries(TALL_LEVELS.map((l) => [l, buildTallLevel(l, TALL_BANK_SIZE, true)])) as Record<TallLevel, string[]>;
  const source = tallBankSource(banks);
  if (args.includes("--check")) {
    const ok = readFileSync(TALL_BANK_FILE, "utf8") === source;
    console.log(ok ? "unblock tall banks rebuild byte for byte" : "FAIL: unblock tall banks differ from the file");
    process.exit(ok ? 0 : 1);
  }
  writeFileSync(TALL_BANK_FILE, source);
  console.log(`wrote ${TALL_BANK_FILE}`);
}
