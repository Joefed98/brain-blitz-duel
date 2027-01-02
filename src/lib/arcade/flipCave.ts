/**
 * Roofbound, flipRev 16 (22 Dec 2026; docs/gameplay/games/flip.md, docs/arcade-standard/flip.md "flipRev 16"): the cave of
 * forty gates.
 *
 * Captain Joulz runs through a four-sided cave at one steady speed, so a place along it is a tick: the gate at 900 is met
 * on tick 900 by everyone. A gate stands across all four faces for a stretch and leaves a way through. A tap crosses to
 * the opposite face, a swipe to the next one round, and the surface underfoot at the take-off decides how long the
 * crossing takes: stone, crystal (about twice as fast) or rough rock (twice as long in the air). Crumbling rock breaks shortly
 * after it is touched. He is only hit by what he touches: in the air, everything passes under him.
 *
 * Twelve of the gates offer a second, harder passage: a gold landing between two rows of spikes on another face.
 *
 * Score: 4 a clean gate (160) and 4 more a gold landing in a clean gate, for ten at most (40). A crash loses that gate, breaks
 * the streak (feedback only) and carries him to a face that is open at the next gate.
 *
 * Deterministic: whole ticks, the course drawn once from the seed, no floats. Nothing here reads a clock or the drawing.
 * Imports from flip.ts are types only (flip.ts dispatches to this file).
 */
import { inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import type { FlipState } from "./flip";
import { bandCurve } from "./scoreBands";

export const FLIP_REV_CAVE = 16;
/**
 * flipRev 17 (26 Dec 2026; docs/arcade-standard/flip.md "flipRev 17"): the gates come in pairs. The gate after each of the
 * twelve gold landings is tied to it. Left alone it is one long open face. Touch the gold and it turns: that face shuts,
 * another opens, and the way through it ends on a second gold landing. A crash before the first gate is over turns it back.
 * 3 a clean gate (120) and 4 a gold landing, for twenty of the twenty-four (80).
 */
export const FLIP_REV_PAIRS = 17;
/**
 * flipRev 18 (30 Dec 2026; docs/arcade-standard/flip.md "flipRev 18"): the cave that stands still. The picture no longer
 * rolls with him: he is seen to run up the walls and along the roof, and a swipe goes to the wall it points at. The
 * simple gates come first at every level; Easy and Normal keep to spikes, lava and gold. A press a moment after his boots
 * touch the spikes still saves him, and an early one is kept longer. Gates, pairs and points as on flipRev 17.
 */
export const FLIP_REV_STEADY = 18;
export const CV_STEADY = {
  /** An input this close to the landing is kept. */
  buffer: 14,
  /** Ticks on spikes or lava a press can still save him from. */
  late: 4,
} as const;
/** An input naming the wall itself: this plus the wall (0 floor, 1 right, 2 roof, 3 left). */
export const CAVE_TO = 2;
/** Points on flipRev 17: a clean gate, a gold landing, and the most gold landings that pay. */
export const CVP = { clean: 3, hard: 4, hardCap: 20, golds: 24 } as const;
export type CaveLevel = "easy" | "normal" | "hard" | "expert";
export const CAVE_LEVELS_LIST = ["easy", "normal", "hard", "expert"] as const;

export const CAVE_STONE = 0;
export const CAVE_CRYSTAL = 1;
export const CAVE_ROUGH = 2;
export const CAVE_CRUMBLE = 3;

/** Trial numbers, the same at every level (docs/gameplay/games/flip.md). Ticks, 60 a second. */
export const CV = {
  runTicks: 3600,
  gates: 40,
  choices: 12,
  /** The first gate, and the last tick a gate may end on. */
  first: 120,
  last: 3560,
  /** By surface (stone, crystal, rough, crumbling): a crossing's ticks, and how many at each end he still touches a face. */
  flight: [19, 10, 38, 19],
  touch: [4, 2, 4, 4],
  /** Ticks of touching before crumbling rock breaks. */
  crumble: 45,
  /** An input this close to the landing is kept and used on the landing. */
  buffer: 8,
  /** A crash: ticks until he is back on a safe face with the controls. */
  recover: 24,
  /** Points: a clean gate, a gold landing in a clean gate, and the most gold landings that pay. */
  clean: 4,
  hard: 4,
  hardCap: 10,
} as const;

export interface CaveCfg {
  /** A spike row's ticks, and how often (per cent) a plain gate leaves two faces open instead of one. */
  row: number;
  wide: number;
  /** Ticks between the rows of a gate with two or three rows. */
  step: number;
  /** A lava gate's ticks. */
  lava: number;
  /** A bed of spikes on all four faces (crossed from rough rock), and the rough pads before it. */
  bed: number;
  pads: number;
  /** The gold landing's ticks: on stone, and on crystal. */
  gold: number;
  goldFast: number;
  /** How many of the 28 plain gates are each kind: row, lava, two rows, three rows, bed, crumbling. */
  mix: readonly [number, number, number, number, number, number];
  /** How many of the 12 choice gates have the crystal landing. */
  fast: number;
  /** flipRev 17: the same for its 16 plain gates, and the rows of a turned gate. */
  pairMix: readonly [number, number, number, number, number, number];
  turnRows: number;
  /** Per cent of the gates with two or three rows whose first face is crystal or rough. */
  mixed: number;
  code: number;
}
/** Trial numbers by level. */
export const CAVE_LEVELS: Readonly<Record<CaveLevel, CaveCfg>> = {
  easy: { row: 10, wide: 100, step: 34, lava: 28, bed: 0, pads: 0, gold: 44, goldFast: 32, mix: [16, 6, 6, 0, 0, 0], pairMix: [9, 5, 2, 0, 0, 0], turnRows: 2, fast: 4, mixed: 0, code: 1 },
  normal: { row: 12, wide: 20, step: 20, lava: 32, bed: 17, pads: 2, gold: 34, goldFast: 24, mix: [8, 4, 8, 0, 4, 4], pairMix: [3, 2, 5, 0, 3, 3], turnRows: 2, fast: 5, mixed: 30, code: 2 },
  hard: { row: 13, wide: 0, step: 16, lava: 34, bed: 20, pads: 1, gold: 30, goldFast: 21, mix: [3, 3, 7, 7, 4, 4], pairMix: [1, 2, 4, 4, 3, 2], turnRows: 2, fast: 6, mixed: 50, code: 3 },
  expert: { row: 14, wide: 0, step: 13, lava: 36, bed: 22, pads: 1, gold: 27, goldFast: 19, mix: [0, 2, 6, 12, 4, 4], pairMix: [0, 1, 3, 6, 3, 3], turnRows: 3, fast: 7, mixed: 60, code: 4 },
};
/** flipRev 18's: more rows with two ways through, and beds, crumbling and mixed rock only from Hard up. */
export const CAVE_STEADY_LEVELS: Readonly<Record<CaveLevel, CaveCfg>> = {
  easy: { ...CAVE_LEVELS.easy, fast: 0 },
  normal: { ...CAVE_LEVELS.normal, wide: 60, pairMix: [7, 4, 5, 0, 0, 0], fast: 2, mixed: 0 },
  hard: { ...CAVE_LEVELS.hard, wide: 25, pairMix: [3, 3, 5, 2, 2, 1], fast: 5, mixed: 25 },
  expert: { ...CAVE_LEVELS.expert, mixed: 45 },
};
export const caveCfgOf = (level: CaveLevel, rev: number): CaveCfg => (rev >= FLIP_REV_STEADY ? CAVE_STEADY_LEVELS : CAVE_LEVELS)[level];
export function caveLevelOf(level: unknown): CaveLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

export const GATE_ROW = 0;
export const GATE_LAVA = 1;
export const GATE_STEP = 2;
export const GATE_TRIPLE = 3;
export const GATE_BED = 4;
export const GATE_CRUMBLE = 5;
export const GATE_CHOICE = 6;
export const GATE_CHOICE_FAST = 7;
/** flipRev 17: the gate tied to the gold landing before it, as it stands and turned. */
export const GATE_PAIR = 8;
export const GATE_TURNED = 9;
/** Spikes before and after a gold landing. */
const SHOULDER = 8;
/** The least ticks before a gate of each kind, and after a crumbling one. */
const LEAD = [26, 26, 26, 26, 48, 34, 30, 30, 30] as const;
const AFTER_CRUMBLE = 48;
/** Rough pads before a bed; the crumbling stretch before and after its gate. */
const PAD = 44;
const CRUMB_IN = 30;
const CRUMB_OUT = 32;

/** A stretch of one face, from tick `a` up to (not including) `b`. */
export interface CaveSpan {
  w: number;
  a: number;
  b: number;
  /** A hazard: 1 = lava, 0 = spikes. A patch: the surface. */
  k: number;
}
export interface CaveGate {
  at: number;
  until: number;
  kind: number;
  haz: CaveSpan[];
  /** A face that is open at the gate's start: where a crash at the gate before sets him down. */
  entry: number;
  /** The harder passage: the gold landing. */
  gold: CaveSpan | null;
  /** flipRev 17: what this gate becomes once the gold landing before it is touched. */
  turned?: CaveGate;
}
export interface CaveFields {
  gates: CaveGate[];
  patches: CaveSpan[];
  /** The crossing: where it goes, how long it takes, its touching ticks at either end. */
  target: number;
  dur: number;
  touch: number;
  /** An input kept for the landing (null: none). */
  kept: number | null;
  /** Ticks left of a crash's recovery. */
  rec: number;
  /** Ticks on the crumbling rock underfoot. */
  crumb: number;
  /** This gate: 1 = lost, 1 = its gold was touched. */
  lost: number;
  gold: number;
  clean: number;
  golds: number;
  /** For the drawing and the sounds: the ticks of the last crash, landing and gold landing (0: none). */
  crashAt: number;
  landAt: number;
  goldAt: number;
  code: number;
  /** flipRev 17: 1; the next gate as it stood before it turned (null: it stands as dealt); the turned gates cleared; and the tick a gate last turned (0: none; for the sounds). */
  pairs?: 1;
  stood?: CaveGate | null;
  runs?: number;
  turnAt?: number;
  /** flipRev 18: 1; and the ticks his boots have been on spikes or lava (-1: pressed in time, on his way off). */
  steady?: 1;
  hurt?: number;
}
export type CaveState = FlipState & { cave: CaveFields };
export const isCave = (s: unknown): s is CaveState => !!(s as Partial<CaveState> | null)?.cave;

/* =============================== The course =============================== */

/** The whole cave: gates and surfaces, from the seed and the level. */
export function caveCourse(seed: number, level: CaveLevel, rev = FLIP_REV_CAVE): { gates: CaveGate[]; patches: CaveSpan[]; rng: number } {
  const cfg = caveCfgOf(level, rev);
  const pairs = rev >= FLIP_REV_PAIRS;
  let rng = (seed ^ (0x6b17 * cfg.code)) | 0;
  const roll = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const shuffle = (list: number[]): number[] => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = roll(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  // The order: three choices in every ten gates (never the first gate), the plain kinds dealt between them.
  const plain = shuffle((pairs ? cfg.pairMix : cfg.mix).flatMap((n, k) => Array.from({ length: n }, () => k)));
  // (flipRev 18: the simple kinds first, so the cave teaches itself; `plain` is taken from its end.)
  if (rev >= FLIP_REV_STEADY) plain.sort((a, b) => b - a);
  const choice = shuffle(Array.from({ length: CV.choices }, (_, i) => (i < cfg.fast ? GATE_CHOICE_FAST : GATE_CHOICE)));
  const kinds: number[] = [];
  for (let ten = 0; ten < CV.gates / 10; ten++) {
    if (pairs) {
      // A plain gate, then three pairs and three more plain gates in any order.
      kinds.push(plain.pop()!);
      for (const two of shuffle([0, 0, 0, 1, 1, 1])) kinds.push(...(two ? [choice.pop()!, GATE_PAIR] : [plain.pop()!]));
      continue;
    }
    const spots = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    for (let i = 0; i < 10; i++) kinds.push(spots.includes(i) ? choice.pop()! : plain.pop()!);
  }
  const length = (k: number): number =>
    k === GATE_LAVA ? cfg.lava
      : k === GATE_STEP ? cfg.row * 2 + cfg.step
        : k === GATE_TRIPLE ? cfg.row * 3 + cfg.step * 2
          : k === GATE_BED ? cfg.bed
            : k === GATE_CHOICE ? cfg.gold + SHOULDER * 2
              : k === GATE_CHOICE_FAST ? cfg.goldFast + SHOULDER * 2
                : k === GATE_PAIR ? cfg.row * cfg.turnRows + cfg.step * (cfg.turnRows - 1)
                  : cfg.row;
  const least = kinds.map((k, i) => (i === 0 ? 0 : Math.max(LEAD[k]!, kinds[i - 1] === GATE_CRUMBLE ? AFTER_CRUMBLE : 0)));
  // What the gates and their least gaps leave of the minute is shared out evenly, with a seeded wobble.
  const used = kinds.reduce((n, k, i) => n + length(k) + least[i]!, 0);
  const spare = Math.trunc((CV.last - CV.first - used) / (CV.gates - 1));

  const gates: CaveGate[] = [];
  const patches: CaveSpan[] = [];
  let t: number = CV.first;
  let here = 0;
  /** A face other than those given. */
  const other = (...not: number[]): number => {
    const free = [0, 1, 2, 3].filter((w) => !not.includes(w));
    return free[roll(free.length)]!;
  };
  kinds.forEach((kind, i) => {
    if (i > 0) t += least[i]! + spare - (spare > 1 ? roll(Math.trunc(spare / 2)) : 0);
    const at = t;
    const until = at + length(kind);
    const haz: CaveSpan[] = [];
    let gold: CaveSpan | null = null;
    let entry = 0;
    let turned: CaveGate | undefined;
    const shut = (a: number, b: number, open: readonly number[], lava = false) => {
      for (let w = 0; w < 4; w++) if (!open.includes(w)) haz.push({ w, a, b, k: lava && w === 0 ? 1 : 0 });
    };
    if (kind === GATE_ROW) {
      const a = other(here);
      const open = roll(100) < cfg.wide ? [a, other(a)] : [a];
      shut(at, until, open);
      entry = a;
      here = a;
    } else if (kind === GATE_LAVA) {
      const a = other(0, here);
      const open = roll(100) < cfg.wide ? [a, other(0, a)] : [a];
      shut(at, until, open, true);
      entry = a;
      here = a;
    } else if (kind === GATE_STEP || kind === GATE_TRIPLE) {
      let a = other(here);
      entry = a;
      const rows = kind === GATE_STEP ? 2 : 3;
      for (let r = 0; r < rows; r++) {
        const from = at + r * (cfg.row + cfg.step);
        shut(from, from + cfg.row, [a]);
        if (r === 0 && roll(100) < cfg.mixed) patches.push({ w: a, a: from - 10, b: from + cfg.row + cfg.step - 4, k: roll(2) ? CAVE_CRYSTAL : CAVE_ROUGH });
        here = a;
        a = other(a);
      }
    } else if (kind === GATE_BED) {
      shut(at, until, []);
      const a = other(here);
      const pads = cfg.pads > 1 ? [a, other(a)] : [a];
      for (const w of pads) patches.push({ w, a: at - PAD, b: at, k: CAVE_ROUGH });
      entry = a;
      here = a;
    } else if (kind === GATE_CRUMBLE) {
      const a = other(here);
      shut(at, until, [a]);
      patches.push({ w: a, a: at - CRUMB_IN, b: until + CRUMB_OUT, k: CAVE_CRUMBLE });
      entry = a;
      here = a;
    } else if (kind === GATE_PAIR) {
      const a = other(here);
      shut(at, until, [a]);
      // Turned: the open face is shut, and rows with one opening each lead to the second gold landing.
      const rows: CaveSpan[] = [];
      let b = other(a, here);
      for (let r = 0; r < cfg.turnRows; r++) {
        const from = at + r * (cfg.row + cfg.step);
        for (let w = 0; w < 4; w++) if (w !== b) rows.push({ w, a: from, b: from + cfg.row, k: 0 });
        if (r < cfg.turnRows - 1) b = other(b);
      }
      const open = [0, 1, 2, 3].find((w) => !rows.some((h) => h.w === w && h.a === at))!;
      turned = { at, until, kind: GATE_TURNED, haz: rows, entry: open, gold: { w: b, a: until - cfg.row, b: until, k: 0 } };
      entry = a;
      here = a;
    } else {
      // The safe passage is one face, open all the way; the harder one is the gold landing on another.
      const safe = other(here);
      const hard = other(safe);
      const fast = kind === GATE_CHOICE_FAST;
      for (let w = 0; w < 4; w++) {
        if (w === safe) continue;
        if (w === hard) haz.push({ w, a: at, b: at + SHOULDER, k: 0 }, { w, a: until - SHOULDER, b: until, k: 0 });
        else haz.push({ w, a: at, b: until, k: w === 0 ? 1 : 0 });
      }
      gold = { w: hard, a: at + SHOULDER, b: until - SHOULDER, k: 0 };
      if (fast) patches.push({ w: safe, a: at - 14, b: until, k: CAVE_CRYSTAL }, { w: hard, a: gold.a, b: gold.b, k: CAVE_CRYSTAL });
      entry = safe;
      here = safe;
    }
    gates.push({ at, until, kind, haz, entry, gold, ...(turned ? { turned } : {}) });
    t = until;
  });
  return { gates, patches, rng };
}

/** The surface of face `w` at tick `t`. */
export function caveSurface(patches: readonly CaveSpan[], w: number, t: number): number {
  for (const p of patches) if (p.w === w && t >= p.a && t < p.b) return p.k;
  return CAVE_STONE;
}
/** The face he touches (-1 in the air), `left` ticks before the end of a crossing of `dur` ticks. */
export function caveTouches(side: number, target: number, left: number, dur: number, touch: number): number {
  if (left === 0) return target;
  if (dur - left <= touch) return side;
  return left <= touch ? target : -1;
}

/* ================================= The run ================================= */

/** How far through the air he is, 0 to 1 (the drawing's): still 0 or 1 while his boots touch a face. */
export function caveAir(s: CaveState): number {
  const { dur, touch, rec } = s.cave;
  if (!s.flipT) return 1;
  if (rec) return 1 - rec / CV.recover;
  return Math.max(0, Math.min(1, (dur - s.flipT - touch) / (dur - 2 * touch)));
}

export function caveInit(seed: number, level: CaveLevel, rev = FLIP_REV_CAVE): CaveState {
  const { gates, patches, rng } = caveCourse(seed, level, rev);
  return {
    tick: 0, rng, x: 0, side: 0, flipT: 0, cursor: 0, ended: 0, endedTick: 0, segs: [], warpPeriod: 1, warpFloor: 0, warpCeil: 0, warpY: 0,
    acted: 0, saves: 0, streak: 0, bestStreak: 0,
    cave: {
      gates, patches, target: 0, dur: 0, touch: 0, kept: null, rec: 0, crumb: 0, lost: 0, gold: 0, clean: 0, golds: 0, crashAt: 0, landAt: 0, goldAt: 0,
      code: CAVE_LEVELS[level].code,
      ...(rev >= FLIP_REV_PAIRS ? { pairs: 1, stood: null, runs: 0, turnAt: 0 } : {}),
      ...(rev >= FLIP_REV_STEADY ? { steady: 1, hurt: 0 } : {}),
    },
  } as unknown as CaveState;
}

/**
 * One tick, in this order: the input (or a kept one), the crossing, the rock underfoot, the gate's spikes and lava, the gold
 * landing, and last the gate settling on the tick it ends. A crossing still in the air then doesn't matter: a gate is
 * clean if he touched none of it. The last gate ends before the buzzer on every course, and ends the run.
 */
export function caveStep(state: CaveState, input: ArcadeInputEvent | null): CaveState {
  if (state.ended) return state;
  const c: CaveFields = { ...state.cave };
  const s: CaveState = { ...state, tick: state.tick + 1, x: (state.tick + 1) * 256, cave: c };
  const t = s.tick;
  const gate = c.gates[s.cursor]!;
  const press = input ? (c.steady ? Math.max(-1, Math.min(CAVE_TO + 3, input.a)) : Math.max(-1, Math.min(1, input.a))) : null;
  const early = c.steady ? CV_STEADY.buffer : CV.buffer;
  if (press !== null) s.acted = 1;

  let touching = -1;
  if (c.rec > 0) {
    // Carried to a safe face: nothing touches him, and a late press is kept for the landing.
    c.rec -= 1;
    s.flipT = c.rec;
    if (press !== null && c.rec <= early) c.kept = press;
    if (c.rec === 0) {
      s.side = c.target;
      c.landAt = t;
      touching = s.side;
    }
  } else {
    let go: number | null = s.flipT === 0 ? (press ?? c.kept) : null;
    if (s.flipT > 0 && press !== null && s.flipT <= early) c.kept = press;
    // A swipe at the wall he is on: nothing to do.
    if (go !== null && go === CAVE_TO + s.side) go = c.kept = null;
    if (go !== null) {
      const k = caveSurface(c.patches, s.side, t);
      c.target = go >= CAVE_TO ? go - CAVE_TO : (s.side + (go || 2) + 4) % 4;
      c.dur = CV.flight[k]!;
      c.touch = CV.touch[k]!;
      c.kept = null;
      s.flipT = c.dur;
      // Off the spikes in time: they no longer touch him on this wall.
      if (c.hurt) c.hurt = -1;
    }
    if (s.flipT > 0) {
      s.flipT -= 1;
      touching = caveTouches(s.side, c.target, s.flipT, c.dur, c.touch);
      if (s.flipT === 0) {
        s.side = c.target;
        c.landAt = t;
      }
    } else touching = s.side;
  }

  // The rock underfoot, then the gate.
  let crash = false;
  if (touching >= 0 && caveSurface(c.patches, touching, t) === CAVE_CRUMBLE) {
    c.crumb += 1;
    if (c.crumb > CV.crumble) crash = true;
  } else c.crumb = 0;
  if (c.steady && !(s.flipT > 0 && touching === s.side) && c.hurt! < 0) c.hurt = 0;
  const sharp = !c.lost && touching >= 0 && t >= gate.at && gate.haz.some((h) => h.w === touching && t >= h.a && t < h.b);
  if (c.steady && !sharp && c.hurt! > 0) c.hurt = 0;
  if (!c.lost && touching >= 0 && t >= gate.at) {
    if (sharp) {
      if (!c.steady) crash = true;
      else if (c.hurt! >= 0 && ++c.hurt! > CV_STEADY.late) crash = true;
    } else if (gate.gold && !c.gold && touching === gate.gold.w && t >= gate.gold.a && t < gate.gold.b) {
      c.gold = 1;
      c.goldAt = t;
      const next = c.pairs ? c.gates[s.cursor + 1] : undefined;
      if (next?.turned) {
        // The gold turns the gate tied to it.
        c.stood = next;
        c.gates = c.gates.map((g) => (g === next ? next.turned! : g));
        c.turnAt = t;
      }
    }
  }
  if (crash) {
    if (c.stood) {
      // Crashed before the first gate of the pair was over: the next one turns back.
      const back = c.stood;
      c.gates = c.gates.map((g) => (g === back.turned ? back : g));
      c.stood = null;
    }
    c.lost = 1;
    if (c.steady) c.hurt = 0;
    c.crumb = 0;
    c.kept = null;
    c.crashAt = t;
    c.target = (c.gates[s.cursor + 1] ?? gate).entry;
    c.rec = CV.recover;
    c.dur = CV.recover;
    s.flipT = CV.recover;
    s.saves = (s.saves ?? 0) + 1;
    s.streak = 0;
  }
  if (t >= gate.until) {
    if (!c.lost) {
      c.clean += 1;
      c.golds += c.gold;
      if (c.pairs && gate.kind === GATE_TURNED) c.runs = c.runs! + 1;
      s.streak = (s.streak ?? 0) + 1;
      s.bestStreak = Math.max(s.bestStreak ?? 0, s.streak);
    }
    c.lost = 0;
    c.gold = 0;
    if (c.pairs) c.stood = null;
    s.cursor += 1;
    if (s.cursor === c.gates.length) s.ended = 1;
  }
  if (t >= CV.runTicks) s.ended = 1;
  if (s.ended) s.endedTick = t;
  return s;
}

/* ================================= Scoring ================================= */

export const CAVE_STD_SPEC: StdSpec = {
  field: "flipRev",
  rev: FLIP_REV_CAVE,
  parts: [
    { key: "core", label: "Clean gates", max: CV.gates * CV.clean, of: CV.gates, how: `${CV.clean} for every gate you get through without a crash` },
    { key: "gold", label: "Gold landings", max: CV.hardCap * CV.hard, of: CV.hardCap, how: `${CV.hard} more for landing on the gold in a clean gate, ${CV.hardCap} of the ${CV.choices} for all of it` },
  ],
};
export const PAIRS_STD_SPEC: StdSpec = {
  field: "flipRev",
  rev: FLIP_REV_PAIRS,
  parts: [
    { key: "core", label: "Clean gates", max: CV.gates * CVP.clean, of: CV.gates, how: `${CVP.clean} for every gate you get through without a crash` },
    { key: "gold", label: "Gold landings", max: CVP.hardCap * CVP.hard, of: CVP.hardCap, how: `${CVP.hard} more for landing on the gold in a clean gate, ${CVP.hardCap} of the ${CVP.golds} for all of it` },
  ],
};
/** flipRev 18: the same parts under its own stamp. */
export const STEADY_STD_SPEC: StdSpec = { ...PAIRS_STD_SPEC, rev: FLIP_REV_STEADY };
export const FLIP_V17_BAND_CURVE = bandCurve([0, CV.gates], [0, CV.gates * CVP.clean]);
/** The core's line on clean gates. */
export const FLIP_V16_BAND_CURVE = bandCurve([0, CV.gates], [0, CV.gates * CV.clean]);
export function caveStdParts(s: CaveState): StdPart[] {
  const { clean, golds, pairs } = s.cave;
  if (pairs)
    return [
      stdPart(PAIRS_STD_SPEC, "core", stdLine(CV.gates * CVP.clean, clean, CV.gates), `${clean} of ${CV.gates}`),
      stdPart(PAIRS_STD_SPEC, "gold", stdEach(golds, CVP.hard, CVP.hardCap * CVP.hard), `${golds} of ${CVP.golds}, ${CVP.hardCap} pay`),
    ];
  return [
    stdPart(CAVE_STD_SPEC, "core", stdLine(CV.gates * CV.clean, clean, CV.gates), `${clean} of ${CV.gates}`),
    stdPart(CAVE_STD_SPEC, "gold", stdEach(golds, CV.hard, CV.hardCap * CV.hard), `${golds} of ${CV.choices}, ${CV.hardCap} pay`),
  ];
}
/** How far along the cave he is, 0 to 1: the last gate's end is 1 (the header's strip; display only). */
export const caveCourseShare = (s: CaveState): number => {
  const end = s.cave?.gates.at(-1)?.until;
  return end ? Math.min(1, Math.max(0, s.tick / end)) : 0;
};
export const caveScore = (s: CaveState): number => stdScore(caveStdParts(s), !!s.acted);

const make = (level: CaveLevel, rev = FLIP_REV_CAVE): ArcadeGame<FlipState, ArcadeInputEvent | null> => ({
  key: "flip",
  runTicks: CV.runTicks,
  init: (seed) => caveInit(seed, level, rev),
  step: (s, input) => caveStep(s as CaveState, input),
  isOver: (s) => s.ended !== 0,
  score: (s) => caveScore(s as CaveState),
  draw: () => {},
  inputRanges: [inputRange(0, rev >= FLIP_REV_STEADY ? [-1, CAVE_TO + 3] : [-1, 1])],
});
/** flipRev 16 at each level (one object each: a game's identity must not change between renders). */
export const caveGames: Readonly<Record<CaveLevel, ArcadeGame<FlipState, ArcadeInputEvent | null>>> = { easy: make("easy"), normal: make("normal"), hard: make("hard"), expert: make("expert") };
/** flipRev 17 at each level. */
export const pairGames: Readonly<Record<CaveLevel, ArcadeGame<FlipState, ArcadeInputEvent | null>>> = {
  easy: make("easy", FLIP_REV_PAIRS), normal: make("normal", FLIP_REV_PAIRS), hard: make("hard", FLIP_REV_PAIRS), expert: make("expert", FLIP_REV_PAIRS),
};
/** flipRev 18 at each level. */
export const steadyGames: typeof pairGames = {
  easy: make("easy", FLIP_REV_STEADY), normal: make("normal", FLIP_REV_STEADY), hard: make("hard", FLIP_REV_STEADY), expert: make("expert", FLIP_REV_STEADY),
};
export const caveGameFor = (level: unknown, rev = FLIP_REV_CAVE) => (rev >= FLIP_REV_STEADY ? steadyGames : rev >= FLIP_REV_PAIRS ? pairGames : caveGames)[caveLevelOf(level)];
