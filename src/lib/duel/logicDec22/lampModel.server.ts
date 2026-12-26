/**
 * How a person solves a lampRev 1 board: for each open square, the set of things it could still be (bit 0 no lamp, bit 1 a
 * bulb; on a bracket bits 1 to 4 a corner lamp by its facing). Server only; logicHuman.server.ts runs it.
 */
import { cornerLamp, lampShines, lightUpHeightOf, lightUpValid, LAMP_DIRS, oppositeDir, orth, type LightUpBoard } from "../lightUp";

const EMPTY = 1;

export function lampModel(p: LightUpBoard) {
  const w = p.size;
  const h = lightUpHeightOf(p);
  const n = w * h;
  const walls = new Set(p.walls);
  const brackets = new Set(p.brackets ?? []);
  const open = [...Array(n).keys()].filter((c) => !walls.has(c));
  const init = new Int8Array(n);
  for (const c of open) init[c] = brackets.has(c) ? 31 : 3;
  const step = (c: number, dir: number): number => {
    const [dr, dc] = LAMP_DIRS[dir]!;
    const r = Math.floor(c / w) + dr;
    const col = (c % w) + dc;
    return r < 0 || col < 0 || r >= h || col >= w || walls.has(r * w + col) ? -1 : r * w + col;
  };
  /** The states of square `c` that shine towards `dir`, as a mask of all its states. */
  const shining = [0, 1, 2, 3].map((dir) => [0, 1, 2, 3].reduce((m, f) => m | (lampShines(f, dir) ? 2 << f : 0), 0));
  const shines = (c: number, dir: number) => (brackets.has(c) ? shining[dir]! : 2);
  const single = (m: number) => (m & (m - 1)) === 0;
  const numbers = p.walls.map((wall, i) => ({ n: p.wallNumbers[i] ?? -1, around: orth(wall, w, h).filter((c) => !walls.has(c)) })).filter((x) => x.n >= 0);

  const deduce = (s: Int8Array): boolean => {
    let changed = true;
    /** Narrows a square to `mask`; false when nothing is left. */
    const keep = (c: number, mask: number): boolean => {
      const next = s[c]! & mask;
      if (next === s[c]) return true;
      s[c] = next;
      changed = true;
      return next !== 0;
    };
    while (changed) {
      changed = false;
      for (const c of open) if (s[c] === 0) return false;
      // A lamp's light: no lamp it reaches may shine back.
      for (const c of open) {
        const m = s[c]!;
        if (m & EMPTY) continue;
        for (let dir = 0; dir < 4; dir++) {
          if (m & ~shines(c, dir)) continue; // not sure to shine this way
          for (let x = step(c, dir); x >= 0; x = step(x, dir)) {
            if (!keep(x, ~shines(x, oppositeDir(dir)))) return false;
            if (s[x] !== EMPTY) break; // a hood may stand here
          }
        }
      }
      for (const { n: want, around } of numbers) {
        const sure = around.filter((c) => !(s[c]! & EMPTY)).length;
        const may = around.filter((c) => s[c] !== EMPTY).length;
        if (sure > want || may < want) return false;
        if (sure === want) {
          for (const c of around) if (s[c]! & EMPTY && !keep(c, EMPTY)) return false;
        } else if (may === want) for (const c of around) if (s[c] !== EMPTY && !keep(c, ~EMPTY)) return false;
      }
      // Every square needs a lamp on it or shining to it.
      for (const c of open) {
        if (!(s[c]! & EMPTY)) continue;
        const from: { x: number; mask: number }[] = s[c] === EMPTY ? [] : [{ x: c, mask: ~EMPTY }];
        for (let dir = 0; dir < 4 && from.length < 2; dir++) {
          for (let x = step(c, dir); x >= 0; x = step(x, dir)) {
            const mask = s[x]! & shines(x, oppositeDir(dir));
            if (mask) from.push({ x, mask });
            if (!(s[x]! & EMPTY)) break;
          }
        }
        if (!from.length) return false;
        if (from.length === 1 && !keep(from[0]!.x, from[0]!.mask)) return false;
      }
    }
    return true;
  };
  const lampsOf = (s: Int8Array) =>
    open.flatMap((c) => (s[c]! & EMPTY ? [] : [brackets.has(c) ? cornerLamp(c, Math.log2(s[c]!) - 1) : c]));
  return {
    init,
    copy: (s: Int8Array) => s.slice(),
    deduce,
    choices: (s: Int8Array) =>
      open.filter((c) => !single(s[c]!)).flatMap((c) =>
        [1, 2, 4, 8, 16].filter((bit) => s[c]! & bit).map((bit) => ({ take: (t: Int8Array) => void (t[c] = bit), refuse: (t: Int8Array) => void (t[c] = t[c]! & ~bit) }))),
    lamps: lampsOf,
    branch: (s: Int8Array) => {
      const bits = (m: number) => [1, 2, 4, 8, 16].filter((bit) => m & bit);
      let best = -1;
      for (const c of open) if (!single(s[c]!) && (best < 0 || bits(s[c]!).length < bits(s[best]!).length)) best = c;
      return best < 0 ? null : bits(s[best]!).reverse().map((bit) => (t: Int8Array) => void (t[best] = bit));
    },
    finished: (s: Int8Array) => open.every((c) => single(s[c]!)) && lightUpValid(p, lampsOf(s)),
  };
}
