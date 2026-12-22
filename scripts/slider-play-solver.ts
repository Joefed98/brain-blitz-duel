/**
 * Slider wordSlideRev 8's exact solver (docs/gameplay/games/wordslide.md): the fewest moves that make every row a
 * dictionary word, under the real rules (padlocks spent and rows skipped, linked columns, last-row swaps, any words).
 * A depth-first search of every line of play up to a depth, with only lines that reach the same board by reordering
 * slides that do not affect each other left out; Reset can never shorten a line. Script-only (the bank and its check).
 */
import { isWord, answerWords } from "../src/lib/duel/dictionary.server";
import { SCOWL_WORDS_RAW } from "../src/lib/duel/wordlist.server";
import type { SliderBoard } from "../src/lib/duel/wordPlay/slider";

export interface ValidRows {
  has(code: number): boolean;
}
const A = 65;
const tables = new Map<number, ValidRows>();
export function validRows(size: number): ValidRows {
  const hit = tables.get(size);
  if (hit) return hit;
  const cut = 26 ** Math.max(0, size - 5);
  const front = new Uint8Array(26 ** Math.min(5, size));
  const all = new Set<number>();
  const words = new Set([...allWords(size), ...answerWords(size).map((w) => w.toUpperCase())]);
  for (const w of words) {
    if (!isWord(w)) continue;
    const code = [...w].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - A, 0);
    all.add(code);
    front[Math.floor(code / cut)] = 1;
  }
  const t: ValidRows = cut === 1 ? { has: (c) => front[c] === 1 } : { has: (c) => front[Math.floor(c / cut)] === 1 && all.has(c) };
  tables.set(size, t);
  return t;
}
/** Every dictionary word of a length, upper case. */
export function allWords(size: number): string[] {
  const raw = SCOWL_WORDS_RAW as unknown as string | readonly string[];
  const list = typeof raw === "string" ? raw.split(/[\s,|]+/) : [...raw];
  return list.map((w) => w.toUpperCase()).filter((w) => w.length === size && /^[A-Z]+$/.test(w));
}

/** The first line found of at most `depth` moves that solves the board, or null when there is none (a proof). */
export function solveWithin(board: SliderBoard, depth: number): string[] | null {
  const n = board.size ?? 5;
  const valid = validRows(n);
  const pow = Array.from({ length: n }, (_, c) => 26 ** (n - 1 - c));
  const top = pow[0]!;
  const groups: number[][] = [];
  for (let c = 0; c < n; c++) {
    const pair = board.links?.find((p) => p.includes(c));
    if (!pair) groups.push([c]);
    else if (pair[0] === c) groups.push([...pair]);
  }
  const letters = Array.from({ length: depth + 1 }, () => new Uint8Array(n * n));
  const codes = Array.from({ length: depth + 1 }, () => new Float64Array(n));
  board.grid.forEach((l, i) => (letters[0]![i] = l.charCodeAt(0) - A));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) codes[0]![r]! += letters[0]![r * n + c]! * pow[c]!;
  const full = (1 << n) - 1;
  const route: string[] = [];
  const maskOf = (cs: Float64Array) => {
    let m = 0;
    for (let r = 0; r < n; r++) if (valid.has(cs[r]!)) m |= 1 << r;
    return m;
  };
  const bits = (m: number) => {
    let k = 0;
    for (let x = m; x; x &= x - 1) k++;
    return k;
  };

  /** lastKind: 0 none, 1 row, 2 column, 3 swap; last = its index, lastDir, lastLock = the locks it was made under. */
  const go = (d: number, mask: number, lock: number, left: number, lastKind: number, last: number, lastDir: number, lastLock: number): boolean => {
    if (mask === full) return true;
    if (d === depth) return false;
    const L = letters[d]!;
    const C = codes[d]!;
    const L2 = letters[d + 1]!;
    const C2 = codes[d + 1]!;
    const final = d === depth - 1;
    // Row slides. On the last move a row slide only helps when every other row is already a word.
    for (let r = 0; r < n; r++) {
      if (final && (mask | (1 << r)) !== full) continue;
      if (lastKind === 1 && r < last) continue;
      for (const dir of [1, -1] as const) {
        if (lastKind === 1 && r === last && dir !== lastDir) continue;
        L2.set(L);
        C2.set(C);
        const b = r * n;
        const code = C[r]!;
        if (dir === 1) {
          const l = L[b + n - 1]!;
          C2[r] = (code - l) / 26 + l * top;
          for (let c = 0; c < n; c++) L2[b + c] = L[b + ((c - 1 + n) % n)]!;
        } else {
          const l = L[b]!;
          C2[r] = (code - l * top) * 26 + l;
          for (let c = 0; c < n; c++) L2[b + c] = L[b + ((c + 1) % n)]!;
        }
        const m2 = valid.has(C2[r]!) ? mask | (1 << r) : mask & ~(1 << r);
        route.push(`r${r}${dir > 0 ? "+" : "-"}`);
        const lock2 = lock & ~(1 << r);
        if (go(d + 1, m2, lock2, left, 1, r, dir, lock2)) return true;
        route.pop();
      }
    }
    // The last row's swaps.
    if (bits(mask) === n - 1) {
      const r = Math.log2(full & ~mask);
      for (let a = 0; a < n; a++)
        for (let c = a + 1; c < n; c++) {
          const la = L[r * n + a]!;
          const lc = L[r * n + c]!;
          if (la === lc) continue;
          L2.set(L);
          C2.set(C);
          L2[r * n + a] = lc;
          L2[r * n + c] = la;
          C2[r] = C[r]! + (lc - la) * pow[a]! + (la - lc) * pow[c]!;
          route.push(`S${r}${a}${c}`);
          if (go(d + 1, valid.has(C2[r]!) ? full : mask, lock, left, 3, r, 0, lock)) return true;
          route.pop();
        }
    }
    // Column slides, under every set of locks the player could hold now (rows are locked only when a column needs it).
    const fresh = mask & ~lock;
    for (let set = mask; ; set = (set - 1) & mask) {
      const spend = bits(set & fresh);
      if (spend <= left && n - bits(set) >= 2) {
        const rows: number[] = [];
        for (let r = 0; r < n; r++) if (!(set & (1 << r))) rows.push(r);
        const k = rows.length;
        for (let g = 0; g < groups.length; g++) {
          if (lastKind === 2 && lastLock === set && g < last) continue;
          for (const dir of [1, -1] as const) {
            if (lastKind === 2 && lastLock === set && g === last && dir !== lastDir) continue;
            const cols = groups[g]!;
            if (final) {
              let good = true;
              for (let i = 0; i < k && good; i++) {
                const r = rows[i]!;
                const from = rows[(i - dir + k) % k]!;
                let code = C[r]!;
                for (const c of cols) code += (L[from * n + c]! - L[r * n + c]!) * pow[c]!;
                good = valid.has(code);
              }
              if (!good) continue;
            }
            L2.set(L);
            C2.set(C);
            for (let i = 0; i < k; i++) {
              const r = rows[i]!;
              const from = rows[(i - dir + k) % k]!;
              for (const c of cols) {
                L2[r * n + c] = L[from * n + c]!;
                C2[r]! += (L[from * n + c]! - L[r * n + c]!) * pow[c]!;
              }
            }
            const at = route.length;
            for (let r = 0; r < n; r++) if ((lock ^ set) & (1 << r)) route.push(`L${r}`);
            route.push(`c${cols[0]}${dir > 0 ? "+" : "-"}`);
            if (go(d + 1, maskOf(C2), set, left - spend, 2, g, dir, set)) return true;
            route.length = at;
          }
        }
      }
      if (set === 0) break;
    }
    return false;
  };
  return go(0, maskOf(codes[0]!), 0, board.padlocks ?? Infinity, 0, 0, 0, 0) ? [...route] : null;
}

/** The fewest moves and a line that takes them, searching up to `max` moves (null: more than that). */
export function solveExact(board: SliderBoard, max: number): { par: number; route: string[] } | null {
  for (let d = 0; d <= max; d++) {
    const route = solveWithin(board, d);
    if (route) return { par: d, route };
  }
  return null;
}
