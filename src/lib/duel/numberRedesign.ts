/**
 * The Number redesign (14 Dec 2026; Joe's gallery, draft #717, `docs/mockups/number-galleries/`): the rule and scoring
 * changes the gallery agreed, each on a new stamp. Every older stamp deals, grades and draws exactly as before.
 *
 *   - Exact `exactParRev 1` (EXACT_REV_PAR): the elegance bonus becomes a fewest-steps par bonus. Each target stores its
 *     par (`par`, or `pars` on a round of targets in a row): the fewest steps any exact answer needs. A finish is 150 +
 *     speed (up to EXACT_PAR_SPEED, full by the game's own time) + par (EXACT_PAR_BONUS at par or fewer, falling evenly
 *     to 0 at twice par; averaged over the targets).
 *
 * Checks written for the stamps before pin new deals to them with `pinPreNumberRedesign(true)`. Shared by phone and
 * server, pure.
 */
import { ballparkLinesDealt } from "./ballparkLines";
import { puzzleLevel } from "@/lib/levels/levels";
import { dealPinned, setDealPin } from "./dealEra";
import { applyOperation, decodeSteps, replayTargetSteps, solveTarget, TARGET_OPERATORS } from "./target";
import type { TargetStep } from "./types";

/** Exact: the fewest-steps par bonus in place of elegance. */
export const EXACT_REV_PAR = 1;
/** Exact's par bonus at par or fewer steps (0 at twice par). */
export const EXACT_PAR_BONUS = 20;
/** Exact's speed part on the par stamp (150 + 30 + 20 = 200). */
export const EXACT_PAR_SPEED = 30;

/** Checks written for the stamps before the Number redesign deal them; returns the previous setting. */
export function pinPreNumberRedesign(on: boolean): boolean {
  return setDealPin("preNumberRedesign", on);
}

export function preNumberRedesignPinned(): boolean {
  return dealPinned("preNumberRedesign");
}

/* ------------------------------------------------------------------ Exact */

type ExactStamped = { type?: string; exactParRev?: number; par?: number; pars?: number[] };

/** Exact dealt on the par stamp. */
export function exactParDealt(puzzle: unknown): boolean {
  const p = puzzle as ExactStamped | null;
  return !!p && p.type === "target" && (p.exactParRev ?? 0) >= EXACT_REV_PAR;
}

/** Target `i`'s par (the fewest steps), or null when the puzzle carries none. */
export function exactParOf(puzzle: unknown, i = 0): number | null {
  if (!exactParDealt(puzzle)) return null;
  const p = puzzle as ExactStamped;
  const par = Array.isArray(p.pars) ? p.pars[i] : i === 0 ? p.par : undefined;
  return typeof par === "number" && par > 0 ? par : null;
}

/** A used intermediate still earns closeness credit. Untouched rack numbers never do. */
export function closestExactResult(steps: readonly TargetStep[], target: number): number | null {
  let best: number | null = null;
  for (const { result } of steps) {
    if (best === null || Math.abs(result - target) < Math.abs(best - target)) best = result;
  }
  return best;
}

function subsets(n: number, k: number): number[][] {
  const out: number[][] = [];
  const pick: number[] = [];
  const rec = (start: number) => {
    if (pick.length === k) return void out.push([...pick]);
    for (let i = start; i < n; i++) {
      pick.push(i);
      rec(i + 1);
      pick.pop();
    }
  };
  rec(0);
  return out;
}

/**
 * A route to the target in the fewest steps (each step joins two numbers, so k numbers take k − 1 steps), or null when
 * none reaches it. The deal's par and the loss's "a route that worked" both come from here.
 */
export function exactFewestRoute(tiles: readonly number[], target: number): TargetStep[] | null {
  const fewest = exactFewestSteps(tiles, target);
  if (!Number.isFinite(fewest) || fewest < 1) return null;
  // Only the subsets of the fewest steps' size can hold such a route.
  for (let k = fewest + 1; k <= fewest + 1; k++) {
    for (const subset of subsets(tiles.length, k)) {
      const route = solveTarget(subset.map((i) => tiles[i]!), target);
      if (route && route.length === k - 1) return route;
    }
  }
  return null;
}

/**
 * The fewest steps any exact answer needs (Infinity when none), by the values each subset of the rack makes using all
 * of its numbers (a subset of k numbers is k − 1 steps): the smallest subset whose values hold the target. Fast enough
 * for every deal (an Expert round of three racks in a few milliseconds).
 */
export function exactFewestSteps(tiles: readonly number[], target: number): number {
  const n = tiles.length;
  const vals: Set<number>[] = new Array(1 << n);
  const bySize: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let m = 1; m < 1 << n; m++) bySize[popcount(m)]!.push(m);
  for (let i = 0; i < n; i++) {
    vals[1 << i] = new Set([tiles[i]!]);
    if (tiles[i] === target) return 0;
  }
  for (let k = 2; k <= n; k++) {
    for (const m of bySize[k]!) {
      const out = new Set<number>();
      // Each split of m into two halves once (the lower half holds m's lowest number).
      const low = m & -m;
      for (let a = (m - 1) & m; a > 0; a = (a - 1) & m) {
        if (!(a & low)) continue;
        const b = m ^ a;
        for (const x of vals[a]!) for (const y of vals[b]!) {
          for (const op of TARGET_OPERATORS) {
            const r1 = applyOperation(x, y, op);
            if (r1 !== null) out.add(r1);
            if (op === "-" || op === "÷") {
              const r2 = applyOperation(y, x, op);
              if (r2 !== null) out.add(r2);
            }
          }
        }
      }
      vals[m] = out;
    }
    if (bySize[k]!.some((m) => vals[m]!.has(target))) return k - 1;
  }
  return Infinity;
}

function popcount(m: number): number {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
}

/** The steps an answer took to hit its target exactly (the first step that made it), or null when it never did. */
export function exactStepsToHit(tiles: number[], target: number, answer: string): number | null {
  const replay = replayTargetSteps(tiles, target, decodeSteps(answer));
  if (replay.distance !== 0) return null;
  const at = replay.steps.findIndex((s) => s.result === target);
  return at >= 0 ? at + 1 : replay.steps.length;
}

/* ------------------------------------------------------------------ Ballpark */

/** Ballpark: the wider accuracy bands. */
export const BALLPARK_REV_WIDE = 1;
/** Ballpark on ballparkRev 1: full credit within 3 % of the line, nothing at 20 %, a bullseye within 1.5 %. */
export const BALLPARK_WIDE_FULL = 0.03;
export const BALLPARK_WIDE_ZERO = 0.2;
export const BALLPARK_WIDE_BULLSEYE = 0.015;

/** Ballpark dealt on the wider bands. */
export function ballparkWideDealt(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; ballparkRev?: number } | null;
  return !!p && p.type === "numline" && (p.ballparkRev ?? 0) >= BALLPARK_REV_WIDE;
}

/** The accuracy bands a Ballpark round is judged on: today's (2 %, 15 %, 1 %) or the redesign's. */
/**
 * Easy on ballparkRev 1 (Joe, 14 Dec 2026): wider still, full credit within 4 % and nothing at 25 % (the bullseye is
 * unchanged), so Easy's elite reaches 200 at least as often as Normal's (number-levels-ladder-check). Read from the
 * deal's own `level`, so a stored round grades by the level it was dealt at.
 */
export const BALLPARK_WIDE_EASY_FULL = 0.04;
export const BALLPARK_WIDE_EASY_ZERO = 0.25;

export function ballparkBands(puzzle: unknown, today: { full: number; zero: number; bullseye: number }): { full: number; zero: number; bullseye: number } {
  if (!ballparkWideDealt(puzzle)) return today;
  // ballparkRev 2 (ballparkLines.ts): the same bands with no bullseye (no error is under 0).
  if (ballparkLinesDealt(puzzle)) {
    const easy = puzzleLevel(puzzle as never) === "easy";
    return { full: easy ? BALLPARK_WIDE_EASY_FULL : BALLPARK_WIDE_FULL, zero: easy ? BALLPARK_WIDE_EASY_ZERO : BALLPARK_WIDE_ZERO, bullseye: -1 };
  }
  return puzzleLevel(puzzle) === "easy"
    ? { full: BALLPARK_WIDE_EASY_FULL, zero: BALLPARK_WIDE_EASY_ZERO, bullseye: BALLPARK_WIDE_BULLSEYE }
    : { full: BALLPARK_WIDE_FULL, zero: BALLPARK_WIDE_ZERO, bullseye: BALLPARK_WIDE_BULLSEYE };
}

/**
 * A Ballpark item's value from its own text ("5/12", "83% of 6,000", "7 × 11 − 3", "(−2)³", "100√3", "1,000 ÷ 8 + 4"):
 * the text is public and fully decides the value, so the phone can show where each number truly sits once its line is
 * done (the redesign's drop). Null for any text it can't read (then that mark doesn't drop). number-redesign-check proves
 * it on every level's deals against the server's stored values.
 */
export function ballparkItemValue(text: string): number | null {
  const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const src = text.replace(/−/g, "-").replace(/,(?=\d{3})/g, "");
  let i = 0;
  const skip = () => {
    while (src[i] === " ") i++;
  };
  const peek = () => (skip(), src[i]);
  const word = (w: string) => {
    skip();
    if (src.startsWith(w, i)) {
      i += w.length;
      return true;
    }
    return false;
  };
  const number = (): number | null => {
    skip();
    const m = /^\d+(\.\d+)?/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    return Number(m[0]);
  };
  const sup = (base: number): number => {
    let digits = "";
    while (src[i] !== undefined && SUP[src[i]!] !== undefined) digits += SUP[src[i++]!];
    return digits ? base ** Number(digits) : base;
  };
  const primary = (): number | null => {
    if (word("(")) {
      const v = expr();
      if (v === null || !word(")")) return null;
      return sup(v);
    }
    if (word("√")) {
      const v = primary();
      return v === null || v < 0 ? null : Math.sqrt(v);
    }
    let v = number();
    if (v === null) return null;
    v = sup(v);
    if (src[i] === "%") {
      i++;
      v /= 100;
    }
    if (src[i] === "√") {
      i++;
      const r = primary();
      return r === null || r < 0 ? null : v * Math.sqrt(r);
    }
    return v;
  };
  const unary = (): number | null => {
    if (word("half of ")) {
      const v = unary();
      return v === null ? null : v / 2;
    }
    if (word("-")) {
      const v = unary();
      return v === null ? null : -v;
    }
    return primary();
  };
  const term = (): number | null => {
    let v = unary();
    while (v !== null) {
      const c = peek();
      if (c === "×" || c === "*") {
        i++;
        const r = unary();
        v = r === null ? null : v * r;
      } else if (c === "÷" || c === "/") {
        i++;
        const r = unary();
        v = r === null || r === 0 ? null : v / r;
      } else if (word("of ")) {
        const r = unary();
        v = r === null ? null : v * r;
      } else break;
    }
    return v;
  };
  const expr = (): number | null => {
    let v = term();
    while (v !== null) {
      const c = peek();
      if (c === "+") {
        i++;
        const r = term();
        v = r === null ? null : v + r;
      } else if (c === "-") {
        i++;
        const r = term();
        v = r === null ? null : v - r;
      } else break;
    }
    return v;
  };
  const v = expr();
  skip();
  return v !== null && i === src.length && Number.isFinite(v) ? v : null;
}

/* ------------------------------------------------------------------ Integer Pyramid: one near-miss decoy */

/** `npDecoyRev 1`: a Hard or Expert pyramid's tray holds its stones' numbers and exactly one decoy, one more than a real
    stone (the gallery's round 3), in place of today's two or three. Easy has none and Normal keeps today's tray. */
export const NP_REV_DECOY = 1;

export function npOneDecoyDealt(puzzle: unknown): boolean {
  return (puzzle as { npDecoyRev?: number } | null)?.npDecoyRev === NP_REV_DECOY;
}

/**
 * A tray placed stone that sits one more than the two stones below it make (the decoy's own mistake), for the figure's
 * explanation. Display only: `values` are the filled board, `cell` the stone just set.
 */
export function npIsOneOver(values: readonly (number | null)[], rows: number, cell: number): boolean {
  let row = 0;
  while (((row + 1) * (row + 2)) / 2 <= cell) row++;
  const col = cell - (row * (row + 1)) / 2;
  if (row >= rows - 1) return false;
  const left = values[((row + 1) * (row + 2)) / 2 + col];
  const right = values[((row + 1) * (row + 2)) / 2 + col + 1];
  const v = values[cell];
  return v != null && left != null && right != null && v === left + right + 1;
}

/** How many of a pyramid's sums are filled and right (a gold seam each), the figure's count at the buzzer. */
export function npSumsRight(values: readonly (number | null)[], rows: number): number {
  let n = 0;
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c <= r; c++) {
      const top = values[(r * (r + 1)) / 2 + c];
      const left = values[((r + 1) * (r + 2)) / 2 + c];
      const right = values[((r + 1) * (r + 2)) / 2 + c + 1];
      if (top != null && left != null && right != null && top === left + right) n++;
    }
  return n;
}

/* ------------------------------------------------------------------ Kakuro: a clue's digit sets */

/** Every set of `n` different digits 1–9 adding to `sum`, smallest first (the sets a run's clue allows). Display only. */
export function kakuroSets(sum: number, n: number, from = 1): number[][] {
  if (n === 0) return sum === 0 ? [[]] : [];
  const out: number[][] = [];
  for (let d = from; d <= 9 && d <= sum; d++) for (const rest of kakuroSets(sum - d, n - 1, d + 1)) out.push([d, ...rest]);
  return out;
}

/** A set the digits already in the run rule out (one of them isn't in it, or a digit is written twice). */
export function kakuroSetOut(set: readonly number[], placed: readonly number[]): boolean {
  return placed.some((d) => !set.includes(d)) || new Set(placed).size !== placed.length;
}
