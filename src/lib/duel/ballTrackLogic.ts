/**
 * Ball Tracker as a Logic puzzle (btRev 11, comebacks build 2, 18 Dec 2026; Joe's signed-off gallery,
 * docs/mockups/retired-return-dec-2026/balltrack/design.md). Shared by the phone and the server, pure, no randomness.
 *
 * A board of flip-paddles (switches) joined by rails, a queue of marbles at the top and coloured cups at the bottom.
 * Marbles drop one at a time in a fixed order; each paddle sends a marble down its left or right rail, then flips (with
 * its linked partner, Hard and Expert). The player sets each paddle's start (a tap flips it, and its partner), then
 * presses Go: the marbles run on these rules. Solved when every marble lands in the cup of its own colour.
 *
 * Par is the fewest changes from the dealt start to a solving start, found by brute force over every start (at most
 * 2^7 tap groups on Expert), never assumed. Changes count across tries: each Go adds the changes since the last Go.
 *
 * Every arcade round (btRev 1 to 10, the marble run, src/lib/arcade/ballTrack.ts) replays and scores as before.
 */
import { roomFor, timeDigits } from "./longRound";
import type { Level } from "@/lib/levels/levels";
import { levelPaceLive } from "./levelPace";

/** The stamp: Ball Tracker as a Logic puzzle. Every btRev below it is the arcade marble run. */
export const BT_REV_LOGIC = 11;

/** The round's clock (the gallery's 60 s buzzer) and when speed is full (30 s used). */
export const BTL_TIME_MS = 60_000;
export const BTL_FULL_BY_MS = 30_000;

/** The scoring split on the puzzle scoring standard (design.md "Scoring (200)"). */
export const BTL_STD = { finish: 150, par: 25, firstGo: 10, speed: 15, unfinished: 120, early: 10 } as const;

export type BtlLevel = "easy" | "normal" | "hard" | "expert";
export const BTL_LEVELS: readonly BtlLevel[] = ["easy", "normal", "hard", "expert"];

/** Where a paddle's outlet leads: another paddle ("s<i>") or a cup ("c<i>"). */
export type BtlTarget = `s${number}` | `c${number}`;

/** One paddle: its place in board units (x right, y up) and where its left and right outlets lead. */
export type BtlSwitch = readonly [x: number, y: number, left: BtlTarget, right: BtlTarget];

export interface BtlBoard {
  s: readonly BtlSwitch[];
  /** Each cup's x in board units (they stand on one shelf). */
  cups: readonly number[];
  /** Linked pairs (a brass rod: a tap or a passing marble flips both). */
  links: readonly (readonly [number, number])[];
  balls: number;
  par: number;
  /** Expert: the right outlet of paddle 6 crosses another rail on a bridge (drawing only). */
  crossover?: boolean;
}

/** The four boards, exactly the signed-off gallery's (source/games/balltrack.js BOARDS). */
export const BTL_BOARDS: Readonly<Record<BtlLevel, BtlBoard>> = {
  easy: {
    s: [
      [0.3, 2.6, "s1", "c1"],
      [-0.6, 1.6, "c0", "s2"],
      [0.2, 0.7, "c0", "c1"],
    ],
    cups: [-1.0, 1.0],
    links: [],
    balls: 3,
    par: 1,
  },
  normal: {
    s: [
      [0, 3.0, "s1", "s2"],
      [-1.1, 1.9, "c0", "s3"],
      [1.1, 1.9, "s3", "s4"],
      [-0.4, 0.8, "c0", "c1"],
      [1.15, 0.8, "c1", "c2"],
    ],
    cups: [-1.3, 0.35, 1.6],
    links: [],
    balls: 5,
    par: 2,
  },
  hard: {
    s: [
      [0, 3.6, "s1", "s2"],
      [-1.1, 2.6, "s3", "s4"],
      [1.1, 2.6, "s4", "s5"],
      [-1.5, 1.5, "c0", "s6"],
      [0, 1.5, "s6", "s5"],
      [1.45, 1.5, "c1", "c2"],
      [-0.6, 0.5, "c0", "c1"],
    ],
    cups: [-1.55, 0.35, 1.7],
    links: [[3, 5]],
    balls: 7,
    par: 3,
  },
  expert: {
    s: [
      [0, 4.6, "s1", "s2"],
      [-1.2, 3.6, "s3", "s4"],
      [1.2, 3.6, "s4", "s5"],
      [-1.8, 2.5, "c0", "s6"],
      [0, 2.5, "s6", "s7"],
      [1.8, 2.5, "s7", "c3"],
      [-0.9, 1.4, "s8", "c2"],
      [0.9, 1.4, "c1", "c3"],
      [-1.35, 0.4, "c0", "c1"],
    ],
    cups: [-1.85, -0.6, 0.6, 1.85],
    links: [
      [3, 5],
      [1, 7],
    ],
    balls: 9,
    par: 4,
    crossover: true,
  },
};

/** The cups' colour names, in cup order (red, blue, green, gold). */
export const BTL_CUP_NAMES = ["red", "blue", "green", "gold"] as const;

/** A dealt Ball Tracker puzzle's public half (the solving start stays on the server). */
export interface BtlDeal {
  level: BtlLevel;
  /** Each marble's cup, in drop order. */
  colours: number[];
  /** The dealt start: each paddle's side (0 left, 1 right). */
  start: number[];
  /** The exact minimum number of changes (public: the figure shows "n / par p"). */
  par: number;
}

export function btlBoard(level: BtlLevel | undefined | null): BtlBoard {
  return BTL_BOARDS[level && level in BTL_BOARDS ? level : "normal"];
}

export function btlLevelOf(level: Level | string | null | undefined): BtlLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/** The paddle linked to `i`, or −1. */
export function btlPartner(b: BtlBoard, i: number): number {
  for (const [a, c] of b.links) {
    if (a === i) return c;
    if (c === i) return a;
  }
  return -1;
}

/** The tap groups: one per paddle, a linked pair counted once (its lower index stands for it). */
export function btlGroups(b: BtlBoard): number[] {
  const out: number[] = [];
  for (let i = 0; i < b.s.length; i++) {
    const p = btlPartner(b, i);
    if (p < 0 || p > i) out.push(i);
  }
  return out;
}

/** A tap on paddle `i`: it flips, and its linked partner with it. */
export function btlTap(b: BtlBoard, cfg: number[], i: number): void {
  if (i < 0 || i >= cfg.length) return;
  cfg[i] = cfg[i]! ^ 1;
  const p = btlPartner(b, i);
  if (p >= 0) cfg[p] = cfg[p]! ^ 1;
}

export interface BtlStep {
  /** The paddle passed and the side it sent the marble (0 left, 1 right). */
  i: number;
  d: number;
}

export interface BtlRun {
  path: BtlStep[];
  cup: number;
  /** The board after this marble (every paddle it passed, and their partners, flipped). */
  after: number[];
}

/** Runs `n` marbles from the start `cfg` (left unchanged). */
export function btlSimulate(b: BtlBoard, cfg: readonly number[], n = b.balls): BtlRun[] {
  const st = cfg.slice();
  const runs: BtlRun[] = [];
  for (let k = 0; k < n; k++) {
    const path: BtlStep[] = [];
    let node: string = "s0";
    let guard = 0;
    while (node[0] === "s" && guard++ < 64) {
      const i = Number(node.slice(1));
      const d = st[i]! & 1;
      path.push({ i, d });
      btlTap(b, st, i);
      node = b.s[i]![2 + d] as string;
    }
    runs.push({ path, cup: Number(node.slice(1)), after: st.slice() });
  }
  return runs;
}

/** How many marbles a start sends to their own cup. */
export function btlHome(b: BtlBoard, cfg: readonly number[], colours: readonly number[]): number {
  return btlSimulate(b, cfg, colours.length).filter((r, k) => r.cup === colours[k]).length;
}

/** The changes between two starts, in taps (a linked pair counts once). */
export function btlChanges(b: BtlBoard, from: readonly number[], to: readonly number[]): number {
  let n = 0;
  for (const g of btlGroups(b)) if ((from[g]! & 1) !== (to[g]! & 1)) n++;
  return n;
}

/** Whether a start's linked pairs keep the deal's relation (a tap flips both, so a reachable start always does). */
export function btlReachable(b: BtlBoard, start: readonly number[], cfg: readonly number[]): boolean {
  for (const [a, c] of b.links) if (((start[a]! ^ start[c]!) & 1) !== ((cfg[a]! ^ cfg[c]!) & 1)) return false;
  return cfg.length === start.length;
}

/** The exact par: the fewest taps from `start` to any start that sends every marble home (brute force), or null. */
export function btlSolve(b: BtlBoard, start: readonly number[], colours: readonly number[]): { par: number; solution: number[] } | null {
  const groups = btlGroups(b);
  let best: { par: number; solution: number[] } | null = null;
  for (let m = 0; m < 1 << groups.length; m++) {
    let c = 0;
    for (let g = 0; g < groups.length; g++) if (m & (1 << g)) c++;
    if (best && c >= best.par) continue;
    const cfg = start.slice();
    for (let g = 0; g < groups.length; g++) if (m & (1 << g)) btlTap(b, cfg, groups[g]!);
    if (btlHome(b, cfg, colours) === colours.length) best = { par: c, solution: cfg };
  }
  return best;
}

/* ------------------------------------------------------------------ the answer: taps, undo, reset and Go, with times */

/** One logged action: a tap on paddle `i`, Undo, Reset or Go, at round-clock ms `t`. */
export type BtlAction = { k: "t"; i: number; t: number } | { k: "u"; t: number } | { k: "r"; t: number } | { k: "g"; t: number };

/** At most this many actions are read (a longer answer is cut there). */
export const BTL_MAX_ACTIONS = 400;

export function encodeBtl(actions: readonly BtlAction[]): string {
  return actions.map((a) => (a.k === "t" ? `t${a.i}.${Math.max(0, Math.round(a.t))}` : `${a.k}.${Math.max(0, Math.round(a.t))}`)).join(",");
}

export function decodeBtl(raw: string, switches: number): BtlAction[] {
  const out: BtlAction[] = [];
  for (const tok of (raw ?? "").split(",")) {
    if (out.length >= roomFor(BTL_MAX_ACTIONS)) break;
    const m = /^([tgur])(\d{0,2})\.(\d{1,8})$/.exec(tok.trim());
    if (!m || m[3]!.length > timeDigits()) continue;
    const t = Number(m[3]);
    if (m[1] === "t") {
      const i = Number(m[2]);
      if (m[2] === "" || !Number.isInteger(i) || i < 0 || i >= switches) continue;
      out.push({ k: "t", i, t });
    } else if (m[2] === "") out.push({ k: m[1] as "g" | "u" | "r", t });
  }
  return out;
}

export interface BtlGo {
  /** Round-clock ms of the press (held to the round). */
  t: number;
  /** Marbles home on this run. */
  home: number;
  solved: boolean;
  /** The start this Go ran. */
  cfg: number[];
}

export interface BtlReplay {
  /** The start standing at the end (after the last action). */
  cfg: number[];
  goes: BtlGo[];
  /** The Go that solved it (index into goes), or −1. */
  solvedAt: number;
  /** Changes counted so far: each Go's changes since the last Go, plus the changes standing since the last Go. */
  changes: number;
  /** Changes at the solving Go (the par measure), or null. */
  solveChanges: number | null;
  /** The most marbles home on any Go, and when that Go was pressed. */
  bestHome: number;
  bestAt: number | null;
  /** Marbles the dealt start sends home by itself (a Go on it earns nothing). */
  dealHome: number;
  /** Paddles changed from the deal in the start standing now (the teal rings). */
  changedFromDeal: number[];
}

/**
 * Replays an answer against a deal: the one place a Ball Tracker round is worked out (phone and server). Actions after
 * the solving Go are ignored; times later than `latestMs` count as `latestMs`.
 */
export function replayBtl(deal: BtlDeal, raw: string, latestMs = Number.POSITIVE_INFINITY): BtlReplay {
  const b = btlBoard(deal.level);
  const cfg = deal.start.slice();
  let lastGo = deal.start.slice();
  const stack: number[] = [];
  const goes: BtlGo[] = [];
  let committed = 0;
  let solvedAt = -1;
  let solveChanges: number | null = null;
  for (const a of decodeBtl(raw, b.s.length)) {
    if (solvedAt >= 0) break;
    if (a.k === "t") {
      btlTap(b, cfg, a.i);
      stack.push(a.i);
    } else if (a.k === "u") {
      const i = stack.pop();
      if (i !== undefined) btlTap(b, cfg, i);
    } else if (a.k === "r") {
      for (let i = 0; i < cfg.length; i++) cfg[i] = deal.start[i]!;
      stack.length = 0;
    } else {
      committed += btlChanges(b, lastGo, cfg);
      lastGo = cfg.slice();
      const home = btlHome(b, cfg, deal.colours);
      const solved = home === deal.colours.length;
      goes.push({ t: Math.min(a.t, latestMs), home, solved, cfg: cfg.slice() });
      if (solved) {
        solvedAt = goes.length - 1;
        solveChanges = committed;
      }
    }
  }
  const dealHome = btlHome(b, deal.start, deal.colours);
  // The best Go is the earliest Go reaching the most marbles home.
  let bestHome = 0;
  let bestAt: number | null = null;
  for (const g of goes)
    if (bestAt === null || g.home > bestHome) {
      bestHome = g.home;
      bestAt = g.t;
    }
  const changes = solvedAt >= 0 ? solveChanges! : committed + btlChanges(b, lastGo, cfg);
  const changedFromDeal: number[] = [];
  for (let i = 0; i < cfg.length; i++) if (cfg[i] !== deal.start[i]) changedFromDeal.push(i);
  return { cfg, goes, solvedAt, changes, solveChanges, bestHome, bestAt, dealHome, changedFromDeal };
}

/** The puzzle's public half from a stored puzzle (null when it is an arcade round). */
export function btlDealOf(p: { btRev?: number | undefined; level?: unknown; colours?: unknown; start?: unknown; par?: unknown } | null | undefined): BtlDeal | null {
  if (!p || typeof p.btRev !== "number" || p.btRev < BT_REV_LOGIC) return null;
  if (!Array.isArray(p.colours) || !Array.isArray(p.start) || typeof p.par !== "number") return null;
  return { level: btlLevelOf(p.level as string), colours: p.colours as number[], start: p.start as number[], par: p.par };
}

/* ------------------------------------------------------------------ the deal (pure: the caller supplies the randomness) */

/** How many paddles a level-pace deal (paceRev 1, 2 Jan 2027) needs changed, drawn evenly from its level's list: more on Easy and Normal, fewer on Expert. */
export const BTL_PACE_PAR: Readonly<Record<BtlLevel, readonly number[]>> = { easy: [1, 2], normal: [2, 3], hard: [3], expert: [3] };

/**
 * One deal from a source of random numbers: a seeded solving start gives the marble order (every cup used), the shown
 * start is `par` distinct tap groups away, and the exact par (brute force) must be the level's. Null if `rand` never
 * finds one in `tries` (never seen; the caller tries again).
 */
export function btlDeal(level: BtlLevel, rand: () => number, tries = 4000, pars = levelPaceLive() ? BTL_PACE_PAR[level] : [BTL_BOARDS[level].par]): (BtlDeal & { solution: number[] }) | null {
  const b = BTL_BOARDS[level];
  const n = b.s.length;
  const groups = btlGroups(b);
  // One number of changes takes no draw, so the deals before the level pace are unmoved.
  const par = pars.length > 1 ? pars[Math.floor(rand() * pars.length)]! : pars[0]!;
  for (let t = 0; t < tries; t++) {
    const sol = Array.from({ length: n }, () => (rand() < 0.5 ? 0 : 1));
    const colours = btlSimulate(b, sol).map((r) => r.cup);
    if (new Set(colours).size !== b.cups.length) continue;
    const start = sol.slice();
    const picked: number[] = [];
    while (picked.length < par) {
      const g = groups[Math.floor(rand() * groups.length)]!;
      if (!picked.includes(g)) picked.push(g);
    }
    for (const g of picked) btlTap(b, start, g);
    const solved = btlSolve(b, start, colours);
    if (!solved || solved.par !== par) continue;
    return { level, colours, start, par: par, solution: solved.solution };
  }
  return null;
}
