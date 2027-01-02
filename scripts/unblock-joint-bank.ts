/**
 * Builds Gridlock's joint boards (unblockRev 6, 22 Dec 2026, docs/gameplay/games/unblock.md): every marked vehicle at its
 * gate at the same time. Normal 7×7 with two marked cars whose exit lanes cross, Hard 7×8 with a three-space lorry in the
 * shortest sequence, Expert 7×9 with three marked cars and a blocker standing in two of their lanes.
 *
 * Seeded. Entry i takes the lot of entry i of the level's proved one-car bank (later passes less a car or two) and marks a second (Expert: and a third)
 * vehicle; the whole reachable lot is explored and a breadth-first search outward from every joint finish gives each layout its exact fewest slides. A start is kept only
 * when that minimum is in the level's range and getting the gold car out first by its own shortest way costs at least
 * UNBLOCK_JOINT_LEVELS[level].poorPlan extra slides.
 *
 *   bun scripts/unblock-joint-bank.ts --level=normal --from=0 --count=10 --raw=<file>   some entries, appended to <file>
 *   bun scripts/unblock-joint-bank.ts --merge=<dir>                                      write the bank from <dir>/<level>-*
 * Rebuilding with the same rules writes the same entries.
 *
 * The wide bank (2 Jan 2027: a daily player met the same lot within weeks): try i takes entry i of the joint bank, sets
 * WIDE.moves of its unmarked cars down elsewhere and keeps up to WIDE.starts proved starts of the new lot.
 *   bun scripts/unblock-joint-bank.ts --wide --level=normal --step=3 --from=0 --count=200 --raw=<file>
 *   bun scripts/unblock-joint-bank.ts --wide --merge=<dir>
 */
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

import { UNBLOCK_JOINT_LEVELS, type UnblockJointLevel, type UnblockJointSettings } from "../src/lib/levels/pattern/unblock.levels";
import { parseLayout } from "../src/lib/duel/unblock";
import { UNBLOCK_JOINT_BANK } from "../src/lib/duel/unblockJointBank.server";
import { packJoint } from "../src/lib/duel/unblockPack.server";
import { UNBLOCK_BANK } from "../src/lib/duel/unblockBank.server";
import { UNBLOCK_TALL_BANK } from "../src/lib/duel/unblockTallBank.server";
import { saltSeed, seededRng, type SeededRng } from "../src/lib/duel/seededRng";

export const WIDE_BANK_FILE = "src/lib/duel/unblockWideBank.server.ts";
export const JOINT_BANK_FILE = "src/lib/duel/unblockJointBank.server.ts";
export interface JV { id: number; row: number; col: number; len: number; axis: "h" | "v" }
export interface JG { id: number; side: 1 | -1 }
const LEVELS: UnblockJointLevel[] = ["normal", "hard", "expert"];

const cellsOf = (v: JV, C: number) => Array.from({ length: v.len }, (_, i) => (v.axis === "h" ? v.row * C + v.col + i : (v.row + i) * C + v.col));
const at = (v: JV) => (v.axis === "h" ? v.col : v.row);

/** The whole reachable lot. Null over `cap` layouts. */
export function explore(vs: readonly JV[], C: number, R: number, cap: number) {
  const n = vs.length;
  const place = vs.map((_, i) => 8 ** (n - 1 - i));
  const span = vs.map((v) => (v.axis === "h" ? C : R));
  const cell = (i: number, p: number) => (vs[i]!.axis === "h" ? vs[i]!.row * C + p : p * C + vs[i]!.col);
  // Open addressing on the layout numbers (a Map was most of the build).
  let keys = new Float64Array(4096);
  let count = 0;
  let slots = new Int32Array(1 << 14).fill(-1);
  let mask = slots.length - 1;
  const slotOf = (k: number): number => {
    let h = Math.imul((k % 4294967296) ^ Math.imul(Math.floor(k / 4294967296), 0x85ebca6b), 0x9e3779b1);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    for (h = (h ^ (h >>> 13)) & mask; ; h = (h + 1) & mask) if (slots[h] === -1 || keys[slots[h]!] === k) return h;
  };
  const indexOf = (k: number) => slots[slotOf(k)]!;
  const add = (k: number): void => {
    const h = slotOf(k);
    if (slots[h] !== -1) return;
    if (count === keys.length) {
      const grown = new Float64Array(count * 2);
      grown.set(keys);
      keys = grown;
    }
    keys[count] = k;
    slots[h] = count++;
    if (count * 2 > slots.length) {
      slots = new Int32Array(slots.length * 2).fill(-1);
      mask = slots.length - 1;
      for (let i = 0; i < count; i++) slots[slotOf(keys[i]!)] = i;
    }
  };
  const startKey = vs.reduce((k, v, i) => k + at(v) * place[i]!, 0);
  add(startKey);
  const pos = new Uint8Array(n);
  const occ = new Uint8Array(C * R);
  const digits = (k: number) => {
    for (let i = n - 1; i >= 0; i--) {
      pos[i] = k % 8;
      k = Math.floor(k / 8);
    }
  };
  const each = (key: number, visit: (next: number, car: number, to: number) => void) => {
    digits(key);
    occ.fill(0);
    for (let i = 0; i < n; i++) for (let c = 0; c < vs[i]!.len; c++) occ[cell(i, pos[i]! + c)] = 1;
    for (let i = 0; i < n; i++) {
      const p = pos[i]!, len = vs[i]!.len, base = key - p * place[i]!;
      for (let t = p - 1; t >= 0 && !occ[cell(i, t)]; t--) visit(base + t * place[i]!, i, t);
      for (let t = p + 1; t + len <= span[i]! && !occ[cell(i, t + len - 1)]; t++) visit(base + t * place[i]!, i, t);
    }
  };
  for (let s = 0; s < count; s++) {
    each(keys[s]!, add);
    if (count > cap) return null;
  }
  keys = keys.slice(0, count);
  const digit = (k: number, i: number) => Math.floor(k / place[i]!) % 8;
  /** Each layout's fewest slides to every gated vehicle home at once; null when no layout is. */
  const joint = (gates: readonly JG[]) => {
    const goals = gates.map((g) => {
      const i = vs.findIndex((v) => v.id === g.id);
      return [i, g.side === 1 ? span[i]! - vs[i]!.len : 0] as const;
    });
    const dist = new Int16Array(count).fill(-1);
    let edge: number[] = [];
    for (let j = 0; j < count; j++) if (goals.every(([i, p]) => digit(keys[j]!, i) === p)) edge.push(j);
    if (!edge.length) return null;
    for (const j of edge) dist[j] = 0;
    for (let d = 1; edge.length; d++) {
      const next: number[] = [];
      for (const j of edge)
        each(keys[j]!, (k) => {
          const i = indexOf(k);
          if (dist[i] === -1) {
            dist[i] = d;
            next.push(i);
          }
        });
      edge = next;
    }
    return { keys, indexOf, each, dist, startKey, goldHome: (k: number) => digit(k, 0) === span[0]! - vs[0]!.len };
  };
  return { count, joint };
}

/** The reachable lot with each layout's fewest slides to the joint finish. */
export function jointTable(vs: readonly JV[], gates: readonly JG[], C: number, R: number, cap: number) {
  return explore(vs, C, R, cap)?.joint(gates) ?? null;
}

type Table = NonNullable<ReturnType<typeof jointTable>>;

export function layoutAt(vs: readonly JV[], key: number): JV[] {
  const out = vs.map((v) => ({ ...v }));
  for (let i = out.length - 1; i >= 0; i--) {
    const p = key % 8;
    key = Math.floor(key / 8);
    if (out[i]!.axis === "h") out[i]!.col = p;
    else out[i]!.row = p;
  }
  return out;
}

/** The slides when the gold car is got to its gate first, by its own shortest way, and the rest is then played best. */
export function goldFirst(t: Table, key: number): number {
  const seen = new Set([key]);
  let edge = [key];
  for (let d = 0; edge.length; d++) {
    const home = edge.filter(t.goldHome);
    if (home.length) return d + Math.min(...home.map((k) => t.dist[t.indexOf(k)]!));
    const next: number[] = [];
    for (const k of edge)
      t.each(k, (m) => {
        if (!seen.has(m)) {
          seen.add(m);
          next.push(m);
        }
      });
    edge = next;
  }
  return Infinity;
}

/** The bays a marked vehicle still has to cross to its gate. */
export function laneOf(v: JV, side: 1 | -1, C: number, R: number): number[] {
  const out: number[] = [];
  const end = v.axis === "h" ? C : R;
  if (side === 1) for (let p = at(v) + v.len; p < end; p++) out.push(v.axis === "h" ? v.row * C + p : p * C + v.col);
  else for (let p = 0; p < at(v); p++) out.push(v.axis === "h" ? v.row * C + p : p * C + v.col);
  return out;
}

/** The level's own shape at a start: crossing lanes, no marked car home, and Expert's blocker in two lanes. */
export function shapeOk(level: UnblockJointLevel, vs: readonly JV[], gates: readonly JG[], C: number, R: number): boolean {
  const lanes = gates.map((g) => laneOf(vs.find((v) => v.id === g.id)!, g.side, C, R));
  if (lanes.some((l) => l.length === 0)) return false;
  if (!lanes[1]!.some((c) => lanes[0]!.includes(c))) return false;
  if (level !== "expert") return true;
  return vs.some((v) => v.id >= gates.length && lanes.filter((l) => cellsOf(v, C).some((c) => l.includes(c))).length >= 2);
}

function solutionFrom(t: Table, key: number): { car: number; to: number }[] {
  const out: { car: number; to: number }[] = [];
  let d = t.dist[t.indexOf(key)]!;
  while (d > 0) {
    let step: { car: number; to: number; k: number } | null = null;
    t.each(key, (k, car, to) => {
      if (!step && t.dist[t.indexOf(k)] === d - 1) step = { car, to, k };
    });
    const s = step! as { car: number; to: number; k: number };
    out.push({ car: s.car, to: s.to });
    key = s.k;
    d--;
  }
  return out;
}

/** The proved boards a level's lots come from (their cars and lorries; the start, the marks and the minimum are new). */
const SOURCE: Record<UnblockJointLevel, readonly string[]> = { normal: UNBLOCK_BANK, hard: UNBLOCK_TALL_BANK.hard, expert: UNBLOCK_TALL_BANK.expert };

const shuffled = <T,>(rng: SeededRng, list: readonly T[]): T[] => {
  const out = [...list];
  for (let k = out.length - 1; k > 0; k--) {
    const j = rng.below(k + 1);
    [out[k], out[j]] = [out[j]!, out[k]!];
  }
  return out;
};

/** Every way to mark a second (and on Expert a third) vehicle of a lot, each with either end as its gate. */
function markings(level: UnblockJointLevel, lot: readonly JV[]): JG[][] {
  const out: JG[][] = [];
  const cars = lot.slice(1);
  const mark = (extra: JV[], sides: (1 | -1)[]) => out.push([{ id: 0, side: 1 }, ...sides.map((side, i) => ({ id: extra[i]!.id, side }))]);
  for (const v of cars.filter((x) => x.axis === "v"))
    for (const a of [1, -1] as const) {
      if (level !== "expert") mark([v], [a]);
      else for (const w of cars) if (w !== v && !(w.axis === "h" && w.row === v.row)) for (const b of [1, -1] as const) if (!(w.axis === v.axis && w.col === v.col)) mark([v, w], [a, b]);
    }
  return out;
}

/** Boards kept from one lot, each with its own marked vehicles. */
const PER_LOT = 3;

/** The wide bank: cars moved to another lane of a proved joint lot, and the starts kept from it, `apart` vehicles or more different. */
const WIDE = { moves: 2, starts: 2, apart: 6 } as const;

/** A proved joint lot with some of its unmarked cars taken out and set down again elsewhere, or null when they don't fit. */
function resettled(rng: SeededRng, entry: string, C: number, R: number): { lot: JV[]; marks: JG[] } | null {
  const b = readJointEntry(entry);
  const lot = b.lot;
  const free = () => lot.flatMap((v, i) => (i < b.marks.length ? [] : [i]));
  for (let k = 0; k < WIDE.moves; k++) {
    const i = rng.pick(free());
    const [was] = lot.splice(i, 1);
    const taken = new Set(lot.flatMap((v) => cellsOf(v, C)));
    const spots: JV[] = [];
    for (const axis of ["h", "v"] as const)
      for (let row = 0; row < R; row++)
        for (let col = 0; col < C; col++) {
          const v: JV = { id: was!.id, row, col, len: was!.len, axis };
          if ((axis === "h" ? col : row) + v.len > (axis === "h" ? C : R)) continue;
          // No other car on the gold car's row: it could never leave it.
          if (axis === "h" && row === lot[0]!.row) continue;
          if (cellsOf(v, C).every((c) => !taken.has(c))) spots.push(v);
        }
    if (!spots.length) return null;
    lot.push(rng.pick(spots));
  }
  lot.forEach((v, i) => (v.id = i));
  return { lot, marks: b.marks };
}

function readJointEntry(entry: string): { lot: JV[]; marks: JG[] } {
  const [layout = "", gates = ""] = entry.split("|");
  return { lot: parseLayout(layout) as JV[], marks: [...gates.matchAll(/(\d)([+-])/g)].map((m) => ({ id: Number(m[1]), side: m[2] === "+" ? 1 : -1 })) };
}

/** The wide bank's boards from try `index`: one resettled lot, its marks kept, every start proved as `buildJoint` proves them. */
export function buildWide(level: UnblockJointLevel, index: number): string[] {
  const s = UNBLOCK_JOINT_LEVELS[level];
  const bank = UNBLOCK_JOINT_BANK[level];
  const rng = seededRng(saltSeed(index * 7919 + 29, `unblock-wide:${level}`));
  const made = resettled(rng, bank[index % bank.length]!, s.cols, s.rows);
  if (!made) return [];
  const { lot, marks: gates } = made;
  const t = jointTable(lot, gates, s.cols, s.rows, s.states);
  if (!t) return [];
  const kept: string[] = [];
  const starts: string[][] = [];
  const pool: number[] = [];
  for (let j = 0; j < t.keys.length; j++) if (t.dist[j]! >= s.minMoves[0] && t.dist[j]! <= s.minMoves[1]) pool.push(j);
  for (let k = 0; k < 60 && pool.length && kept.length < WIDE.starts; k++) {
    const key = t.keys[pool[rng.below(pool.length)]!]!;
    const par = t.dist[t.indexOf(key)]!;
    const start = layoutAt(lot, key);
    if (!shapeOk(level, start, gates, s.cols, s.rows)) continue;
    const at = start.map((v) => String(v.axis === "h" ? v.col : v.row));
    if (starts.some((o) => o.filter((x, i) => x !== at[i]).length < WIDE.apart)) continue;
    const line = solutionFrom(t, key);
    if (level === "hard" && !line.some((m) => start[m.car]!.len === 3)) continue;
    if (goldFirst(t, key) < par + s.poorPlan) continue;
    starts.push(at);
    kept.push([start.map((v) => `${v.id}${v.axis}${v.len}${v.row}${v.col}`).join(","), gates.map((g) => `${g.id}${g.side === 1 ? "+" : "-"}`).join(""), par, line.map((m) => `${m.car}:${m.to}`).join(";")].join("|"));
  }
  return kept;
}

export function buildJoint(level: UnblockJointLevel, index: number): string[] {
  const kept: string[] = [];
  let tried = 0;
  const s = UNBLOCK_JOINT_LEVELS[level];
  const source = SOURCE[level];
  const rng = seededRng(saltSeed(index * 7919 + 13, `unblock-joint:${level}`));
  const lot: JV[] = parseLayout(source[index % source.length]!.split("|")[0]!) as JV[];
  // Each later pass over the source takes one or two cars off first, so a jammed lot opens up.
  const off = Math.floor(index / source.length) % 3;
  for (let k = 0; k < off; k++) lot.splice(1 + rng.below(lot.length - 1), 1);
  const lotTable = explore(lot, s.cols, s.rows, s.states);
  if (!lotTable) return kept;
  for (const marks of shuffled(rng, markings(level, lot))) {
    if (kept.length === PER_LOT || tried === s.tries) break;
    const t = lotTable.joint(marks);
    if (!t) continue;
    tried++;
    // The marked vehicles take the first numbers: the gold car 0, then 1 (and 2).
    const order = [...marks.map((g) => g.id), ...lot.map((v) => v.id).filter((id) => !marks.some((g) => g.id === id))];
    const as = new Map(order.map((id, i) => [id, i]));
    const gates: JG[] = marks.map((g, i) => ({ id: i, side: g.side }));
    const want = s.minMoves[0] + rng.below(s.minMoves[1] - s.minMoves[0] + 1);
    const pool: number[] = [];
    for (let j = 0; j < t.keys.length; j++) if (t.dist[j] === want) pool.push(j);
    for (let k = 0; k < 40 && pool.length; k++) {
      const key = t.keys[pool[rng.below(pool.length)]!]!;
      const start = layoutAt(lot, key).map((v) => ({ ...v, id: as.get(v.id)! })).sort((x, y) => x.id - y.id);
      if (!shapeOk(level, start, gates, s.cols, s.rows)) continue;
      const line = solutionFrom(t, key).map((m) => ({ car: as.get(lot[m.car]!.id)!, to: m.to }));
      if (level === "hard" && !line.some((m) => start[m.car]!.len === 3)) continue;
      if (goldFirst(t, key) < want + s.poorPlan) continue;
      kept.push([start.map((v) => `${v.id}${v.axis}${v.len}${v.row}${v.col}`).join(","), gates.map((g) => `${g.id}${g.side === 1 ? "+" : "-"}`).join(""), want, line.map((m) => `${m.car}:${m.to}`).join(";")].join("|"));
      break;
    }
  }
  return kept;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const merge = arg("merge");
  if (process.argv.includes("--wide")) {
    if (merge) {
      // Easy is the gold car alone: unblock-levels-bank.ts --level=easy --count=2000 --raw=<dir>/easy builds it.
      const easy = [...new Set(readFileSync(`${merge}/easy`, "utf8").split("\n").filter(Boolean))].map((e) => {
        const [layout, par, line] = e.split("|");
        return packJoint([layout, "", par, line].join("|"));
      });
      console.log(`easy: ${easy.length} boards`);
      const body = [`  easy: [\n${easy.map((x) => `    "${x}",`).join("\n")}\n  ],`].concat(LEVELS.map((level) => {
        const lots = readdirSync(merge).filter((x) => x.startsWith(`${level}-`)).flatMap((f) => readFileSync(`${merge}/${f}`, "utf8").split("\n").filter(Boolean));
        const list = lots.map((l) => [Number(l.slice(0, l.indexOf(" "))), l.slice(l.indexOf(" ") + 1)] as const).sort((a, b) => a[0] - b[0]);
        const seen = new Set<string>();
        const entries = list.flatMap(([, entry]) => {
          const board = entry.split("|")[0]!.split(",").map((v) => v.slice(-4)).join();
          return seen.has(board) ? [] : (seen.add(board), [packJoint(entry)]);
        });
        console.log(`${level}: ${entries.length} boards`);
        return `  ${level}: [\n${entries.map((x) => `    "${x}",`).join("\n")}\n  ],`;
      }));
      writeFileSync(WIDE_BANK_FILE, `/**\n * Gridlock's wide bank of joint boards (unblockRev 6, 2 Jan 2027), generated by scripts/unblock-joint-bank.ts --wide:\n * "vehicles|gates|one shortest sequence", packed by unblockPack.ts. Server only: it holds the solutions.\n */\nexport const UNBLOCK_WIDE_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
      console.log(`wrote ${WIDE_BANK_FILE}`);
    } else {
      const level = arg("level") as UnblockJointLevel;
      const from = Number(arg("from") ?? 0), step = Number(arg("step") ?? 1), raw = arg("raw")!;
      for (let i = from; i < from + Number(arg("count") ?? 500) * step; i += step) {
        const out = buildWide(level, i).map((entry, k) => `${i * 100 + k} ${entry}\n`).join("");
        appendFileSync(raw, out);
      }
    }
  } else if (merge) {
    const body = LEVELS.map((level) => {
      const rows = new Map<number, string>();
      // Parts built side by side (--step) are kept only as far as the slowest got, so the entries are the first ones.
      let reach = Infinity;
      for (const f of readdirSync(merge).filter((x) => x.startsWith(`${level}-`)))
      {
        const lines = readFileSync(`${merge}/${f}`, "utf8").split("\n").filter(Boolean);
        for (const line of lines) rows.set(Number(line.slice(0, line.indexOf(" "))), line.slice(line.indexOf(" ") + 1));
        reach = Math.min(reach, Math.max(...[...lines].map((line) => Number(line.slice(0, line.indexOf(" "))))));
      }
      const list = [...rows].filter(([i]) => i <= reach).sort((a, b) => a[0] - b[0]).slice(0, UNBLOCK_JOINT_LEVELS[level].bank).map(([, v]) => v);
      if (list.length !== UNBLOCK_JOINT_LEVELS[level].bank || new Set(list.map((x) => x.split("|")[0])).size !== list.length) throw new Error(`${level}: ${list.length} entries, or a repeat`);
      return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
    });
    writeFileSync(JOINT_BANK_FILE, `/**\n * Gridlock's joint boards (unblockRev 6), generated by scripts/unblock-joint-bank.ts: "layout|gates|fewest slides|one\n * shortest sequence". A gate is the vehicle's id and the end of its lane (+ right or bottom, - left or top).\n */\nexport const UNBLOCK_JOINT_BANK: Record<"normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
    console.log(`wrote ${JOINT_BANK_FILE}`);
  } else {
    const level = arg("level") as UnblockJointLevel;
    const from = Number(arg("from") ?? 0), count = Number(arg("count") ?? 5), step = Number(arg("step") ?? 1), raw = arg("raw");
    for (let i = from; i < from + count * step; i += step) {
      buildJoint(level, i).forEach((entry, k) => (raw ? appendFileSync(raw, `${i * PER_LOT + k} ${entry}\n`) : console.log(i, entry)));
    }
  }
}
