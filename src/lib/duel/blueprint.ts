/**
 * Blueprint (Pattern, Dec 2026, blueprintRev 1), shared rules: phone and server read this file. Pure, integers only.
 *
 * A base of n × n columns. Three silhouettes are shown: the front, the side and the top (Expert shows the front and the
 * side only). Build a stack of cubes, each column solid from the base up, whose shadows match them. Columns stand solid,
 * so a stack's front shadow is each column line's tallest (`colMax`, seen from the front: left to right is y), its side
 * shadow each row's tallest (`rowMax`, seen from the side: left to right is x from the back), and its top shadow which
 * columns stand at all. Many stacks cast the same shadows; the answer is graded on the shadows, never on one stack.
 *
 * Par is the fewest cubes that cast them, exactly (`blueprintFewest`, proved against a brute force by
 * scripts/blueprint-check.ts): every standing column needs one cube; each row needs one column as tall as its shadow and
 * each column line one too; one column can be both only when the two heights are equal, so the best is a largest matching
 * of equal heights (per height, a bipartite matching over the columns the top shadow allows).
 *
 * The answer is the move log, "bp1:+5@1200,+5@1900,c@4100,l1@5000,-5@6200,c@9000": a cube added to (+) or taken off (−)
 * column i (x × n + y), a Check (c), the lamp lit on view v (l: 0 front, 1 side, 2 top), each at its round-clock ms.
 * The server replays the log (standard/blueprint.server.ts): the first Check whose stack casts every shown shadow is the
 * finish. Nothing about the answer is secret (the shadows are the clue); the dealt par stack stays in the private half
 * only for the reveal.
 */

import { roomFor, timeDigits } from "./longRound";
import { blueprintLevelOf, type BlueprintLevel } from "./blueprintLevels";
import { blueprintKeepsRules, replayBlueprintKept } from "./puzzlesB/blueprint";

export const BLUEPRINT_REV = 1;
/**
 * blueprintRev 2 (22 Dec 2026, docs/gameplay/games/blueprint.md): a missed Check costs only time, an unfinished round
 * scores the last checked build, view by view, and Hard's front and side each stand in two peaks.
 */
export const BLUEPRINT_REV_CHECKED = 2;
export const BLUEPRINT_MAX_N = 5;
export const BLUEPRINT_MAX_H = 5;
export const BLUEPRINT_LOG_PREFIX = "bp1:";
/** A missed Check's cost from Normal up (off the speed part first, then the cubes part; a finish never drops below 150). */
export const BLUEPRINT_MISSED_CHECK = 5;

export type BlueprintView = 0 | 1 | 2;
export const BLUEPRINT_VIEW_NAMES = ["Front", "Side", "Top"] as const;

export interface BlueprintPuzzleData {
  type: "blueprint";
  /** 1: the first rules, born on the puzzle scoring standard. 2: free Checks, the checked build scores (BLUEPRINT_REV_CHECKED). 3: matches are kept (puzzlesB/blueprint.ts). */
  blueprintRev?: number;
  n: number;
  hm: number;
  views: 2 | 3;
  live: boolean;
  lamp: boolean;
  timeLimitMs: number;
  fullByMs: number;
  /** The front shadow: each column line's height (y = 0 … n − 1, left to right). */
  front: number[];
  /** The side shadow: each row's height (x = 0 … n − 1, the back row first). */
  side: number[];
  /** The top shadow ("1" a standing column, row-major x × n + y), or null when not shown (Expert). */
  top: string | null;
  /** The fewest cubes that cast the shown shadows (blueprintFewest). */
  par: number;
  /** Private (secrets.ts): one par stack, heights row-major, for the reveal. Absent on the phone. */
  stack?: number[];
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
}

export function isBlueprintPuzzle(p: unknown): p is BlueprintPuzzleData {
  const x = p as Partial<BlueprintPuzzleData> | null | undefined;
  return !!x && x.type === "blueprint" && typeof x.n === "number" && typeof x.hm === "number" && Array.isArray(x.front) && Array.isArray(x.side);
}

export function blueprintDealOf(p: unknown): BlueprintPuzzleData | null {
  return isBlueprintPuzzle(p) ? p : null;
}

export function blueprintShape(level: BlueprintLevel): Pick<BlueprintPuzzleData, "blueprintRev" | "n" | "hm" | "views" | "live" | "lamp" | "timeLimitMs" | "fullByMs"> {
  return { blueprintRev: BLUEPRINT_REV, n: level.n, hm: level.hm, views: level.views, live: level.live, lamp: level.lamp, timeLimitMs: level.timeLimitMs, fullByMs: level.fullByMs };
}

export function blueprintTimeLimitMs(p: Pick<BlueprintPuzzleData, "timeLimitMs" | "level">): number {
  return typeof p.timeLimitMs === "number" && p.timeLimitMs > 0 ? p.timeLimitMs : blueprintLevelOf(p.level).timeLimitMs;
}

/** The views a deal shows, in order: front, side, and top when shown. */
export function blueprintViewsShown(p: Pick<BlueprintPuzzleData, "views">): BlueprintView[] {
  return p.views === 2 ? [0, 1] : [0, 1, 2];
}

/* ================================ Shadows ================================ */

export interface BlueprintShadows {
  front: number[];
  side: number[];
  top: string;
}

/** A stack's three shadows (heights row-major, x × n + y). */
export function blueprintShadows(heights: readonly number[], n: number): BlueprintShadows {
  const front = new Array<number>(n).fill(0);
  const side = new Array<number>(n).fill(0);
  let top = "";
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      const h = heights[x * n + y] ?? 0;
      if (h > front[y]!) front[y] = h;
      if (h > side[x]!) side[x] = h;
      top += h > 0 ? "1" : "0";
    }
  return { front, side, top };
}

/** Which shown views a stack matches, in blueprintViewsShown's order. */
export function blueprintMatches(heights: readonly number[], p: Pick<BlueprintPuzzleData, "n" | "views" | "front" | "side" | "top">): boolean[] {
  const s = blueprintShadows(heights, p.n);
  const out = [s.front.join() === p.front.join(), s.side.join() === p.side.join()];
  if (p.views === 3) out.push(s.top === p.top);
  return out;
}

/**
 * A view as a grid of squares, rows from the top down: the front and side are `hm` rows (a column's height fills from
 * the floor; the side reads left to right from the front, x = n − 1 first, as seen from the right), the top n rows (x =
 * 0, the back row, at the top; the front row at the bottom).
 */
export function blueprintViewGrid(view: BlueprintView, s: Pick<BlueprintShadows, "front" | "side"> & { top: string | null }, n: number, hm: number): boolean[][] {
  if (view === 2) {
    const t = s.top ?? "";
    return Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => t[x * n + y] === "1"));
  }
  const heights = view === 0 ? s.front : [...s.side].reverse();
  return Array.from({ length: hm }, (_, r) => {
    const z = hm - 1 - r;
    return Array.from({ length: n }, (_, j) => (heights[j] ?? 0) > z);
  });
}

/** The share (0 … 1) of the shown shadows' squares a stack gets right: hits less extras, over the goal's squares. */
export function blueprintShare(heights: readonly number[], p: Pick<BlueprintPuzzleData, "n" | "views" | "front" | "side" | "top">): number {
  const s = blueprintShadows(heights, p.n);
  let goal = 0;
  let got = 0;
  const line = (mine: readonly number[], want: readonly number[]) => {
    for (let i = 0; i < want.length; i++) {
      goal += want[i]!;
      got += Math.min(mine[i]!, want[i]!) - Math.max(0, mine[i]! - want[i]!);
    }
  };
  line(s.front, p.front);
  line(s.side, p.side);
  if (p.views === 3 && p.top) {
    for (let i = 0; i < p.top.length; i++) {
      const want = p.top[i] === "1";
      const on = s.top[i] === "1";
      if (want) goal++;
      if (on && want) got++;
      else if (on) got--;
    }
  }
  return goal > 0 ? Math.max(0, Math.min(1, got / goal)) : 0;
}

/** True on blueprintRev 2's rules. */
export function blueprintCheckedRules(p: Pick<BlueprintPuzzleData, "blueprintRev">): boolean {
  return (p.blueprintRev ?? 1) >= BLUEPRINT_REV_CHECKED;
}

/** blueprintRev 2's unfinished share (0 … 1): in each shown view, its squares filled less wrong extras over its goal's; the mean. */
export function blueprintViewShare(heights: readonly number[], p: Pick<BlueprintPuzzleData, "n" | "hm" | "views" | "front" | "side" | "top">): number {
  const mine = blueprintShadows(heights, p.n);
  const shares = blueprintViewsShown(p).map((v) => {
    const got = blueprintViewGrid(v, mine, p.n, p.hm).flat();
    const want = blueprintViewGrid(v, p, p.n, p.hm).flat();
    const net = got.reduce((sum, on, i) => sum + (on ? (want[i] ? 1 : -1) : 0), 0);
    return Math.max(0, net) / want.filter(Boolean).length;
  });
  return shares.reduce((a, b) => a + b, 0) / shares.length;
}

/** Peaks in a skyline: flat tops with lower ground (or the edge) on both sides. */
export function blueprintPeaks(line: readonly number[]): number {
  let peaks = 0;
  for (let i = 0; i < line.length; ) {
    let j = i;
    while (j + 1 < line.length && line[j + 1] === line[i]) j++;
    if (line[i]! > 0 && (line[i - 1] ?? 0) < line[i]! && (line[j + 1] ?? 0) < line[i]!) peaks++;
    i = j + 1;
  }
  return peaks;
}

/* ================================ The fewest cubes ================================ */

/** Largest matching between `rows` and `cols` where allowed(x, y): Kuhn's augmenting paths (n ≤ 5). */
function matchCount(rows: readonly number[], cols: readonly number[], allowed: (x: number, y: number) => boolean): Array<[number, number]> {
  const owner = new Map<number, number>();
  const tryRow = (x: number, seen: Set<number>): boolean => {
    for (const y of cols) {
      if (seen.has(y) || !allowed(x, y)) continue;
      seen.add(y);
      const o = owner.get(y);
      if (o === undefined || tryRow(o, seen)) {
        owner.set(y, x);
        return true;
      }
    }
    return false;
  };
  for (const x of rows) tryRow(x, new Set());
  return [...owner.entries()].map(([y, x]) => [x, y]);
}

/**
 * The fewest cubes casting these shadows, and one stack that does (heights row-major), or null when no stack casts them.
 * `top` null: the top is not shown, so any column may stand (Expert).
 */
export function blueprintFewest(front: readonly number[], side: readonly number[], top: string | null, n: number): { count: number; stack: number[] } | null {
  const allowed = (x: number, y: number) => (top ? top[x * n + y] === "1" : true);
  const H = new Array<number>(n * n).fill(0);
  if (top) for (let i = 0; i < n * n; i++) if (top[i] === "1") H[i] = 1;
  const rowDone = new Array<boolean>(n).fill(false);
  const colDone = new Array<boolean>(n).fill(false);
  const heights = new Set([...front, ...side].filter((h) => h > 0));
  for (const h of heights) {
    const rows = side.map((v, x) => (v === h ? x : -1)).filter((x) => x >= 0);
    const cols = front.map((v, y) => (v === h ? y : -1)).filter((y) => y >= 0);
    for (const [x, y] of matchCount(rows, cols, allowed)) {
      H[x * n + y] = h;
      rowDone[x] = true;
      colDone[y] = true;
    }
  }
  for (let x = 0; x < n; x++) {
    if (rowDone[x] || side[x]! === 0) continue;
    let y = -1;
    for (let k = 0; k < n; k++) if (allowed(x, k) && front[k]! >= side[x]! && H[x * n + k]! <= side[x]!) {
      y = k;
      break;
    }
    if (y < 0) return null;
    H[x * n + y] = side[x]!;
  }
  for (let y = 0; y < n; y++) {
    if (colDone[y] || front[y]! === 0) continue;
    let x = -1;
    for (let k = 0; k < n; k++) if (allowed(k, y) && side[k]! >= front[y]! && H[k * n + y]! <= front[y]!) {
      x = k;
      break;
    }
    if (x < 0) return null;
    H[x * n + y] = front[y]!;
  }
  const s = blueprintShadows(H, n);
  if (s.front.join() !== front.join() || s.side.join() !== side.join() || (top !== null && s.top !== top)) return null;
  return { count: H.reduce((a, b) => a + b, 0), stack: H };
}

/* ================================ The log ================================ */

export type BlueprintEvent =
  | { k: "+" | "-"; c: number; t: number }
  | { k: "c"; t: number }
  | { k: "l"; v: BlueprintView; t: number };

export function encodeBlueprintLog(events: readonly BlueprintEvent[]): string {
  return `${BLUEPRINT_LOG_PREFIX}${events
    .map((e) => {
      const t = Math.max(0, Math.round(e.t));
      return e.k === "c" ? `c@${t}` : e.k === "l" ? `l${e.v}@${t}` : `${e.k}${e.c}@${t}`;
    })
    .join(",")}`;
}

export interface BlueprintLogDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: string | null;
}

/** The most events a log may carry (far past any real round: a tap a fifth of a second for two minutes). */
export const BLUEPRINT_MAX_EVENTS = 600;

/** Reads a move log against the deal, repairing what it can and counting what it drops; never trusts it. */
export function decodeBlueprintLog(answer: string, p: Pick<BlueprintPuzzleData, "n" | "views" | "lamp">, latestMs: number): { events: BlueprintEvent[]; diag: BlueprintLogDiag } {
  const diag: BlueprintLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const events: BlueprintEvent[] = [];
  const text = typeof answer === "string" ? answer.trim() : "";
  if (!text.startsWith(BLUEPRINT_LOG_PREFIX)) {
    if (text) {
      diag.dropped = 1;
      diag.first = "not a move log";
    }
    return { events, diag };
  }
  const body = text.slice(BLUEPRINT_LOG_PREFIX.length);
  if (!body) return { events, diag };
  const note = (why: string) => {
    diag.first ??= why;
  };
  const re = /^(?:([+-])(\d{1,2})|(c)|l([0-2]))@(\d{1,8})$/;
  let last = 0;
  for (const raw of body.split(",")) {
    diag.received++;
    if (events.length >= roomFor(BLUEPRINT_MAX_EVENTS)) {
      diag.dropped++;
      note("too many moves");
      continue;
    }
    const m = re.exec(raw);
    if (!m || m[5]!.length > timeDigits()) {
      diag.dropped++;
      note(`unreadable move "${raw.slice(0, 12)}"`);
      continue;
    }
    let t = Number(m[5]);
    if (t > latestMs) {
      diag.dropped++;
      note("a move after the round's end or the server's receipt");
      continue;
    }
    if (t < last) {
      t = last;
      diag.clamped++;
      note("moves out of order");
    }
    last = t;
    if (m[1]) {
      const c = Number(m[2]);
      if (!(c >= 0 && c < p.n * p.n)) {
        diag.dropped++;
        note("a column off the base");
        continue;
      }
      events.push({ k: m[1] as "+" | "-", c, t });
    } else if (m[3]) events.push({ k: "c", t });
    else {
      const v = Number(m[4]) as BlueprintView;
      if (!p.lamp || v >= p.views) {
        diag.dropped++;
        note("a lamp the level does not have");
        continue;
      }
      events.push({ k: "l", v, t });
    }
  }
  return { events, diag };
}

/* ================================ The replay ================================ */

export interface BlueprintCheck {
  t: number;
  match: boolean[];
  cubes: number;
  heights: number[];
}

export interface BlueprintReplay {
  /** The stack at the finish, or at the log's end. */
  heights: number[];
  checks: BlueprintCheck[];
  finished: boolean;
  /** Round-clock ms of the finishing Check, or null. */
  finishMs: number | null;
  /** Checks that missed before the finish. */
  missed: number;
  /** The view the lamp lit, or null. */
  lamp: BlueprintView | null;
  /** The best share of the shadows' squares the stack reached (blueprintShare), and the first ms it did. */
  bestShare: number;
  bestMs: number | null;
  /** Moves that could not be made (a cube past the tallest, off an empty column). */
  refused: number;
}

/** Walks the log: the stack, every Check, the lamp, stopping at the first Check that matches every shown view. */
export function replayBlueprint(p: Pick<BlueprintPuzzleData, "n" | "hm" | "views" | "front" | "side" | "top"> & { blueprintRev?: number; par?: number }, events: readonly BlueprintEvent[]): BlueprintReplay {
  if (blueprintKeepsRules(p)) return replayBlueprintKept({ ...p, par: p.par ?? 0 }, events);
  const heights = new Array<number>(p.n * p.n).fill(0);
  const checks: BlueprintCheck[] = [];
  let lamp: BlueprintView | null = null;
  let missed = 0;
  let bestShare = 0;
  let bestMs: number | null = null;
  let refused = 0;
  for (const e of events) {
    if (e.k === "+" || e.k === "-") {
      const h = heights[e.c]!;
      if (e.k === "+" ? h >= p.hm : h <= 0) {
        refused++;
        continue;
      }
      heights[e.c] = h + (e.k === "+" ? 1 : -1);
      const share = blueprintShare(heights, p);
      if (share > bestShare) {
        bestShare = share;
        bestMs = e.t;
      }
    } else if (e.k === "l") {
      lamp ??= e.v;
    } else {
      const match = blueprintMatches(heights, p);
      const cubes = heights.reduce((a, b) => a + b, 0);
      checks.push({ t: e.t, match, cubes, heights: heights.slice() });
      if (cubes > 0 && match.every(Boolean)) return { heights, checks, finished: true, finishMs: e.t, missed, lamp, bestShare: 1, bestMs: bestMs ?? e.t, refused };
      missed++;
    }
  }
  return { heights, checks, finished: false, finishMs: null, missed, lamp, bestShare, bestMs, refused };
}

/** The deal's rule breaks (empty when sound): the generator and the checks call it. */
export function blueprintDealProblems(p: BlueprintPuzzleData): string[] {
  const out: string[] = [];
  if (!(p.n >= 3 && p.n <= BLUEPRINT_MAX_N)) out.push(`a ${p.n} × ${p.n} base`);
  if (!(p.hm >= 2 && p.hm <= BLUEPRINT_MAX_H)) out.push(`${p.hm} high`);
  if (p.front.length !== p.n || p.side.length !== p.n) out.push("a shadow's length");
  if ([...p.front, ...p.side].some((h) => !(h >= 0 && h <= p.hm))) out.push("a shadow past the tallest");
  if (Math.max(...p.front) !== p.hm || Math.max(...p.side) !== p.hm) out.push("no column at the tallest");
  if (p.views === 3 ? p.top === null || p.top.length !== p.n * p.n : p.top !== null) out.push("the top shadow");
  if (p.timeLimitMs > 120_000) out.push(`a ${p.timeLimitMs} ms clock`);
  const best = blueprintFewest(p.front, p.side, p.views === 3 ? p.top : null, p.n);
  if (!best) out.push("no stack casts the shadows");
  else if (best.count !== p.par) out.push(`par ${p.par}, fewest ${best.count}`);
  if (p.stack) {
    if (p.stack.length !== p.n * p.n) out.push("the stack's size");
    else if (!blueprintMatches(p.stack, p).every(Boolean)) out.push("the par stack casts other shadows");
    else if (p.stack.reduce((a, b) => a + b, 0) !== p.par) out.push("the par stack is not par");
  }
  return out;
}
