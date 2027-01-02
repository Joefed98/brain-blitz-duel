/**
 * Turntable as a gear train (ringsRev 5, comebacks build 2, 18 Dec 2026; Joe's signed-off gallery,
 * docs/mockups/retired-return-dec-2026/rings/design.md). Shared by the phone and the server, pure, no randomness.
 *
 * A walnut plate holds 3 to 6 brass rings meshed side by side. Each ring has one jewel; beside it a mark of the same
 * colour. Goal: every jewel on its mark (every ring at position 0). A turn moves the picked ring one of its own steps
 * and every ring it touches one of THEIR own steps the other way (a big ring has 8 positions, a pinion 4, so the same
 * mesh swings a pinion twice as far). Rings further along slip on their clutches. Expert has a locked ring that only
 * its neighbours move.
 *
 * Par is the exact fewest turns, by breadth-first search over every position (at most 8^4 x 4^2 = 65,536 states on
 * Expert), never assumed. Undo and Reset are not turns, and a turn undone is not counted (design.md "Par").
 *
 * Every older Turntable round (ringsRev 4 and before: five concentric rings and a link legend, rings.ts) replays and
 * scores exactly as before.
 */
import { roomFor, timeDigits } from "./longRound";
import type { Level } from "@/lib/levels/levels";

/** The stamp: Turntable as a gear train. Every ringsRev below it is the concentric-rings puzzle. */
export const RINGS_REV_GEARS = 5;

/**
 * ringsRev 6 (22 Dec 2026, docs/gameplay/games/rings.md): the same trains and deals; speed is worth 30 and turns 20, and
 * an unfinished round scores how much nearer to solved it stands, in turns still needed (gearTurnsCredit).
 */
export const RINGS_REV_TURNS = 6;

/**
 * ringsRev 7 (26 Dec 2026, puzzlesB.ts): the round names one of its level's trains (`train`, GEAR_TRAINS_ALL), and holding a
 * turn arrow shows where every jewel it moves would land. The clock, the turns and the scoring are ringsRev 6's.
 */
export const RINGS_REV_TRAINS = 7;

/** The round's clock (the gallery's 60 s buzzer) and when speed is full (25 s used). */
export const GEAR_TIME_MS = 60_000;
export const GEAR_FULL_BY_MS = 25_000;

/** The scoring split on the puzzle scoring standard (design.md "Scoring (200)"). */
export const GEAR_STD = { finish: 150, par: 30, speed: 20, unfinished: 120, early: 10 } as const;

/** ringsRev 6's split (GEAR_STD's early part is gone). TRIAL (Joe tunes), with GEAR_FULL_BY_MS. */
export const GEAR_STD_TURNS = { finish: 150, par: 20, speed: 30, unfinished: 130 } as const;

export type GearLevel = "easy" | "normal" | "hard" | "expert";
export const GEAR_LEVELS: readonly GearLevel[] = ["easy", "normal", "hard", "expert"];

/** A big ring (24 teeth, 8 positions, 45 degrees a step) or a pinion (12 teeth, 4 positions, 90 degrees a step). */
export type GearKind = "B" | "P";
export const GEAR_KIND = {
  B: { R: 1, teeth: 24, steps: 8 },
  P: { R: 0.5, teeth: 12, steps: 4 },
} as const;

/** The level pace (paceRev 1, 2 Jan 2027): how many turns from home a deal starts (3, 4, 6 and 8 before it). */
export const GEAR_PACE_PAR: Readonly<Record<GearLevel, number>> = { easy: 4, normal: 6, hard: 8, expert: 10 };

/** One ring of a train: its kind, the ring it meshes with when placed (-1 for the first) and the angle from it (deg). */
export type GearSpec = readonly [kind: GearKind, parent: number, angle: number];

export interface GearTrain {
  rings: readonly GearSpec[];
  /** The ring you cannot pick (Expert), or -1. */
  locked: number;
  /** The level's par: every deal's exact minimum is exactly this. */
  par: number;
}

/** The four trains, exactly the signed-off gallery's (source/games/rings.js LAYOUTS, LOCKED, and the runs' lengths). */
export const GEAR_TRAINS: Readonly<Record<GearLevel, GearTrain>> = {
  easy: {
    rings: [
      ["B", -1, 0],
      ["B", 0, -60],
      ["B", 1, -120],
    ],
    locked: -1,
    par: 3,
  },
  normal: {
    rings: [
      ["B", -1, 0],
      ["B", 0, -70],
      ["P", 1, -10],
      ["B", 2, -80],
    ],
    locked: -1,
    par: 4,
  },
  hard: {
    rings: [
      ["B", -1, 0],
      ["B", 0, 110],
      ["P", 0, 10],
      ["B", 0, -110],
      ["P", 3, -40],
    ],
    locked: -1,
    par: 6,
  },
  expert: {
    rings: [
      ["B", -1, 0],
      ["B", 0, -80],
      ["P", 1, 0],
      ["B", 2, -70],
      ["B", 1, -150],
      ["P", 3, -150],
    ],
    locked: 4,
    par: 8,
  },
};

/**
 * ringsRev 7's trains, by the round's `train`: the first is the one every round had before, the others mesh the same kinds of
 * ring in another order. The angles place ringsRev 5's plate only (0 here); the deck places these (turntableArt.ts SPOTS).
 */
const also = (level: GearLevel, locked: number, ...rings: (readonly [GearKind, number])[]): GearTrain => ({ rings: rings.map(([k, parent]) => [k, parent, 0] as const), locked, par: GEAR_TRAINS[level].par });
export const GEAR_TRAINS_ALL: Readonly<Record<GearLevel, readonly GearTrain[]>> = {
  easy: [GEAR_TRAINS.easy, also("easy", -1, ["B", -1], ["B", 0], ["P", 1]), also("easy", -1, ["B", -1], ["P", 0], ["B", 1])],
  normal: [
    GEAR_TRAINS.normal,
    also("normal", -1, ["B", -1], ["B", 0], ["B", 1], ["P", 2]),
    also("normal", -1, ["B", -1], ["B", 0], ["B", 0], ["P", 0]),
    also("normal", -1, ["P", -1], ["B", 0], ["B", 0], ["B", 0]),
  ],
  hard: [
    GEAR_TRAINS.hard,
    also("hard", -1, ["B", -1], ["B", 0], ["B", 0], ["P", 0], ["P", 0]),
    also("hard", -1, ["B", -1], ["P", 0], ["B", 1], ["B", 2], ["P", 2]),
    also("hard", -1, ["P", -1], ["B", 0], ["B", 1], ["B", 2], ["P", 3]),
  ],
  expert: [
    GEAR_TRAINS.expert,
    also("expert", 2, ["B", -1], ["P", 0], ["B", 1], ["B", 2], ["P", 3], ["B", 4]),
    also("expert", 1, ["B", -1], ["B", 0], ["B", 0], ["P", 0], ["B", 3], ["P", 1]),
    also("expert", 0, ["B", -1], ["B", 0], ["P", 1], ["B", 1], ["P", 0], ["B", 4]),
  ],
};

/** The rings' colour names, in ring order (the gallery's inlays: orange, blue, red, green, yellow, teal). */
export const GEAR_COLOUR_NAMES = ["Orange", "Blue", "Red", "Green", "Yellow", "Teal"] as const;

export function gearLevelOf(level: Level | string | null | undefined): GearLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

export function gearTrain(level: GearLevel | string | null | undefined): GearTrain {
  return GEAR_TRAINS[gearLevelOf(level)];
}

/** A deal's own train: its level's `train` (ringsRev 7), else the level's one train. */
export function gearTrainOf(deal: Pick<GearDeal, "level" | "train">): GearTrain {
  return GEAR_TRAINS_ALL[deal.level][deal.train ?? 0] ?? GEAR_TRAINS[deal.level];
}

/** Each ring's positions (8 or 4). */
export function gearSteps(train: GearTrain): number[] {
  return train.rings.map(([k]) => GEAR_KIND[k].steps);
}

const NB = new WeakMap<GearTrain, number[][]>();
/** The rings each ring meshes with (its parent and its children). */
export function gearNeighbours(train: GearTrain): number[][] {
  const hit = NB.get(train);
  if (hit) return hit;
  const nb: number[][] = train.rings.map(() => []);
  train.rings.forEach(([, parent], i) => {
    if (parent >= 0) {
      nb[i]!.push(parent);
      nb[parent]!.push(i);
    }
  });
  NB.set(train, nb);
  return nb;
}

const mod = (v: number, n: number) => ((v % n) + n) % n;

/** Whether a ring may be picked (not the locked one, and on the train). */
export function gearPickable(train: GearTrain, ring: number): boolean {
  return Number.isInteger(ring) && ring >= 0 && ring < train.rings.length && ring !== train.locked;
}

/** A turn: `ring` one of its steps by `dir` (+1 right, -1 left); each ring it touches one of its own steps the other way. */
export function gearTurn(train: GearTrain, pos: readonly number[], ring: number, dir: 1 | -1): number[] {
  const steps = gearSteps(train);
  const out = pos.slice();
  out[ring] = mod(out[ring]! + dir, steps[ring]!);
  for (const j of gearNeighbours(train)[ring]!) out[j] = mod(out[j]! - dir, steps[j]!);
  return out;
}

/** The jewels on their marks (rings at position 0). */
export function gearOnMarks(pos: readonly number[]): number {
  let n = 0;
  for (const p of pos) if (p === 0) n++;
  return n;
}

export function gearSolved(pos: readonly number[]): boolean {
  return pos.length > 0 && pos.every((p) => p === 0);
}

/* ------------------------------------------------------------------ the exact search */

function keyOf(steps: readonly number[], pos: readonly number[]): number {
  let k = 0;
  for (let i = 0; i < steps.length; i++) k = k * steps[i]! + pos[i]!;
  return k;
}

function posOf(steps: readonly number[], key: number): number[] {
  const out = new Array<number>(steps.length);
  for (let i = steps.length - 1; i >= 0; i--) {
    out[i] = key % steps[i]!;
    key = Math.floor(key / steps[i]!);
  }
  return out;
}

const DIST = new WeakMap<GearTrain, Int16Array>();

/**
 * Every position's fewest turns to the goal (-1 when the goal can't be reached from it), by one breadth-first search
 * out from the goal. A turn's inverse is the same ring turned the other way, so the distance is the same both ways.
 */
export function gearDistances(train: GearTrain): Int16Array {
  const hit = DIST.get(train);
  if (hit) return hit;
  const steps = gearSteps(train);
  const total = steps.reduce((a, b) => a * b, 1);
  const dist = new Int16Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  dist[0] = 0;
  queue[tail++] = 0;
  const rings = train.rings.length;
  while (head < tail) {
    const k = queue[head++]!;
    const pos = posOf(steps, k);
    for (let r = 0; r < rings; r++) {
      if (!gearPickable(train, r)) continue;
      for (const d of [1, -1] as const) {
        const nk = keyOf(steps, gearTurn(train, pos, r, d));
        if (dist[nk] === -1) {
          dist[nk] = dist[k]! + 1;
          queue[tail++] = nk;
        }
      }
    }
  }
  DIST.set(train, dist);
  return dist;
}

/** The exact fewest turns from `pos` to the goal, or null when it can't be reached. */
export function gearPar(train: GearTrain, pos: readonly number[]): number | null {
  if (pos.length !== train.rings.length) return null;
  const steps = gearSteps(train);
  for (let i = 0; i < pos.length; i++) if (!Number.isInteger(pos[i]) || pos[i]! < 0 || pos[i]! >= steps[i]!) return null;
  const d = gearDistances(train)[keyOf(steps, pos)]!;
  return d < 0 ? null : d;
}

/** The turns that bring `pos` one closer to the goal (the Easy hint and the checks). */
export function gearBestTurns(train: GearTrain, pos: readonly number[]): { ring: number; dir: 1 | -1 }[] {
  const now = gearPar(train, pos);
  if (now === null || now === 0) return [];
  const out: { ring: number; dir: 1 | -1 }[] = [];
  for (let r = 0; r < train.rings.length; r++) {
    if (!gearPickable(train, r)) continue;
    for (const d of [-1, 1] as const) if (gearPar(train, gearTurn(train, pos, r, d)) === now - 1) out.push({ ring: r, dir: d });
  }
  return out;
}

/** ringsRev 6's unfinished credit: 130 x the turns no longer needed ÷ par, from the positions left standing. */
export function gearTurnsCredit(turnsLeft: number | null, par: number): number {
  if (turnsLeft === null || !(par > 0)) return 0;
  return GEAR_STD_TURNS.unfinished * Math.max(0, Math.min(1, (par - turnsLeft) / par));
}

export function gearTurnsRules(p: { ringsRev?: number | undefined }): boolean {
  return (p.ringsRev ?? 0) >= RINGS_REV_TURNS;
}

/** One shortest solution (turns in order) from `pos`, or null. */
export function gearSolution(train: GearTrain, pos: readonly number[]): { ring: number; dir: 1 | -1 }[] | null {
  if (gearPar(train, pos) === null) return null;
  const out: { ring: number; dir: 1 | -1 }[] = [];
  let at = pos.slice();
  while (!gearSolved(at)) {
    const next = gearBestTurns(train, at)[0];
    if (!next) return null;
    out.push(next);
    at = gearTurn(train, at, next.ring, next.dir);
  }
  return out;
}

/* ------------------------------------------------------------------ the answer: turns, undo and reset, with times */

/** One logged action at round-clock ms `t`: a turn of `ring` left or right, Undo, or Reset. */
export type GearAction = { k: "l" | "r"; i: number; t: number } | { k: "u" | "x"; t: number };

/** At most this many actions are read (a longer answer is cut there). */
export const GEAR_MAX_ACTIONS = 400;

export function encodeGear(actions: readonly GearAction[]): string {
  return actions.map((a) => (a.k === "l" || a.k === "r" ? `${a.k}${a.i}.${Math.max(0, Math.round(a.t))}` : `${a.k}.${Math.max(0, Math.round(a.t))}`)).join(",");
}

export function decodeGear(raw: string, train: GearTrain): GearAction[] {
  const out: GearAction[] = [];
  for (const tok of String(raw ?? "").split(",")) {
    if (out.length >= roomFor(GEAR_MAX_ACTIONS)) break;
    const m = /^([lrux])(\d?)\.(\d{1,8})$/.exec(tok.trim());
    if (!m || m[3]!.length > timeDigits()) continue;
    const t = Number(m[3]);
    if (m[1] === "l" || m[1] === "r") {
      const i = Number(m[2]);
      if (m[2] === "" || !gearPickable(train, i)) continue;
      out.push({ k: m[1], i, t });
    } else if (m[2] === "") out.push({ k: m[1] as "u" | "x", t });
  }
  return out;
}

/** A dealt Turntable gear puzzle's public half (the whole puzzle is public: par is shown, the layout is the level's). */
export interface GearDeal {
  level: GearLevel;
  /** Each ring's dealt position (0 = its jewel on its mark). */
  start: number[];
  /** The exact fewest turns (public: the figure shows "n / par p"). */
  par: number;
  /** ringsRev 7: which of the level's trains (GEAR_TRAINS_ALL); absent = the first. */
  train?: number;
}

export interface GearReplay {
  /** The positions standing at the end. */
  pos: number[];
  solved: boolean;
  /** Turns standing (a turn undone, or reset away, is not counted); at the solve, the turns that solved it. */
  turns: number;
  /** Round-clock ms of the solving turn (held to `latestMs`), or null. */
  solvedAtMs: number | null;
  /** Jewels on their marks now, and at the dealt start. */
  onMarks: number;
  dealOnMarks: number;
  /**
   * For each ring on its mark now and not at the start: the round-clock ms from which it has stayed there (its last
   * landing). The unfinished credit's "how early".
   */
  landedAt: number[];
}

/**
 * Replays an answer against a deal: the one place a Turntable gear round is worked out (phone and server). Actions after
 * the solving turn are ignored; times later than `latestMs` count as `latestMs`.
 */
export function replayGear(deal: GearDeal, raw: string, latestMs = Number.POSITIVE_INFINITY): GearReplay {
  const train = gearTrainOf(deal);
  const n = train.rings.length;
  const history: number[][] = [deal.start.slice()];
  let pos = history[0]!;
  // When each ring last arrived on its mark (the start counts as 0 for rings already there).
  let since: number[] = pos.map(() => 0);
  const sinceHistory: number[][] = [since];
  let solvedAtMs: number | null = null;
  for (const a of decodeGear(raw, train)) {
    if (gearSolved(pos)) break;
    const t = Math.min(a.t, latestMs);
    if (a.k === "u") {
      if (history.length > 1) {
        history.pop();
        sinceHistory.pop();
      }
      pos = history[history.length - 1]!;
      since = sinceHistory[sinceHistory.length - 1]!;
      continue;
    }
    if (a.k === "x") {
      history.length = 1;
      sinceHistory.length = 1;
      pos = history[0]!;
      since = sinceHistory[0]!;
      continue;
    }
    if (a.k !== "l" && a.k !== "r") continue;
    const next = gearTurn(train, pos, a.i, a.k === "r" ? 1 : -1);
    const nextSince = since.slice();
    for (let i = 0; i < n; i++) if (next[i] === 0 && pos[i] !== 0) nextSince[i] = t;
    history.push(next);
    sinceHistory.push(nextSince);
    pos = next;
    since = nextSince;
    if (gearSolved(pos)) solvedAtMs = t;
  }
  const landedAt: number[] = [];
  for (let i = 0; i < n; i++) if (pos[i] === 0 && deal.start[i] !== 0) landedAt.push(since[i]!);
  return {
    pos,
    solved: gearSolved(pos),
    turns: history.length - 1,
    solvedAtMs,
    onMarks: gearOnMarks(pos),
    dealOnMarks: gearOnMarks(deal.start),
    landedAt,
  };
}

/** The puzzle's public half from a stored puzzle (null when it is an older concentric-rings round). */
export function gearDealOf(p: { ringsRev?: number | undefined; level?: unknown; start?: unknown; par?: unknown; train?: unknown } | null | undefined): GearDeal | null {
  if (!p || typeof p.ringsRev !== "number" || p.ringsRev < RINGS_REV_GEARS) return null;
  if (!Array.isArray(p.start) || typeof p.par !== "number") return null;
  return { level: gearLevelOf(p.level as string), start: p.start as number[], par: p.par, ...(p.ringsRev >= RINGS_REV_TRAINS && typeof p.train === "number" ? { train: p.train } : {}) };
}

/** The unfinished credit: up to 120 by the share of jewels moved onto their marks, + up to 10 for how early. */
export function gearUnfinishedCredit(r: Pick<GearReplay, "onMarks" | "dealOnMarks" | "landedAt">, rings: number, limitMs: number): number {
  const room = rings - r.dealOnMarks;
  if (!(room > 0)) return 0;
  // Only jewels put on their marks count: a ring knocked off its dealt mark costs its share back.
  const gained = Math.max(0, r.onMarks - r.dealOnMarks);
  const share = Math.max(0, Math.min(1, gained / room));
  if (share <= 0) return 0;
  const counted = r.landedAt.slice().sort((a, b) => a - b).slice(0, gained);
  let early = 0;
  for (const t of counted) early += Math.max(0, 1 - Math.max(0, Math.min(limitMs, t)) / limitMs);
  return GEAR_STD.unfinished * share + (GEAR_STD.early * early) / room;
}

/* ------------------------------------------------------------------ the deal (pure: the caller supplies the randomness) */

/**
 * One deal from a source of random numbers: seeded positions, kept only when the exact search says the level's par
 * (and at least one jewel is off its mark on every ring but at most one). Null if `rand` never finds one in `tries`.
 */
export function gearDeal(level: GearLevel, rand: () => number, tries = 20_000, train: GearTrain = GEAR_TRAINS[level]): GearDeal | null {
  const steps = gearSteps(train);
  for (let t = 0; t < tries; t++) {
    const start = steps.map((s) => Math.floor(rand() * s));
    if (gearOnMarks(start) > 1) continue;
    if (gearPar(train, start) !== train.par) continue;
    return { level, start, par: train.par };
  }
  return null;
}
