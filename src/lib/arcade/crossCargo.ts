/**
 * Spacewalk crossRev 18, the cargo run (22 Dec 2026; docs/gameplay/games/cross.md, docs/arcade-standard/cross.md
 * "crossRev 18"). Five deliveries in 90 s, in the player's own order:
 *
 *  - rows 1–3 traffic, row 4 the first safe deck, rows 5–8 moving ships over open space, row 9 the second safe deck,
 *    rows 10–12 traffic, then the five bays;
 *  - every ship carries one bay's symbol. The first ship boarded whose bay is still open gives the walker its cargo; the
 *    cargo stays through transfers, hits and steps back until it is docked at its own bay. A finished bay stays lit and
 *    its ships are transport only;
 *  - traffic, or standing on a ship row with no ship underneath, costs a life: back to the latest safe deck with cargo
 *    and progress kept, then a short protection from traffic. The clock never stops;
 *  - each crossing's schedule is fixed by the seed and runs from that crossing's own start, whatever was delivered before.
 *
 * Scoring (sums to 200): docking 100 (20 each), first deck 25 (5 a journey), second deck with cargo 25 (5 a journey),
 * damage-free deliveries 20 (4 each), completion speed 30 (all five delivered only).
 *
 * States are CrossState (`retro` keeps the drawn rows) plus `cargo`. Integer maths only.
 */
import type { Level } from "@/lib/levels/levels";

import { bandCurve, type BandParts } from "./scoreBands";
import { stdBandParts, stdLine, stdSpeedInt, stdTotal, type StdBreakdown, type StdSpec } from "./arcadeStandard";
import {
  crossBay,
  crossBlocked,
  crossCourse,
  crossColumnCentreFp,
  crossGame,
  CROSS_COLS,
  CROSS_HOP_TICKS,
  CROSS_INPUT_MOVE,
  CROSS_INPUT_RANGES,
  CROSS_KIND_BUS,
  CROSS_KIND_ISLAND,
  type CrossCourse,
  type CrossLane,
  type CrossState,
} from "./cross";
import { CROSS_CARGO_LEVELS, CROSS_CARGO_TUNING, type BeltRow } from "./crossCargoTuning";
import { clampInt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";

export const CROSS_REV_CARGO = 18;

/** Points (agreed, 20–21 Dec 2026). */
export const CROSS_CARGO_POINTS = { firstDeck: 5, secondDeck: 5, dock: 20, clean: 4, speed: 30 } as const;
export const CROSS_CARGO_JOURNEYS = 5;
export const CROSS_CARGO_RUN_TICKS = CROSS_CARGO_TUNING.runSeconds * 60;

const FIRST_DECK = 4;
const SECOND_DECK = 9;
const ROWS = 12;

export const CROSS_CARGO_STD: StdSpec = {
  field: "crossRev",
  rev: CROSS_REV_CARGO,
  parts: [
    { key: "core", label: "Deliveries", max: 100, of: 5, item: "delivery", items: "deliveries", how: "20 for each cargo docked" },
    { key: "deck1", label: "First deck", max: 25, of: 5, item: "journey", how: "5 for reaching the first safe deck, once a journey" },
    { key: "deck2", label: "Second deck with cargo", max: 25, of: 5, item: "journey", how: "5 for reaching the second deck with cargo, once a journey" },
    { key: "clean", label: "Damage-free deliveries", max: 20, of: 5, item: "delivery", items: "deliveries", how: "4 for each delivery without losing a life" },
    { key: "speed", label: "Completion speed", max: 30, of: 1, how: "for all five deliveries, less the longer you take" },
  ],
};

/** The core on its straight line: 20 a delivery. */
export const CROSS_V18_BAND_CURVE = bandCurve([0, 5], [0, 100]);

/** What crossRev 18 adds to CrossState. */
export interface CargoFields {
  /** The bay (0–4) this journey's cargo is for, or −1 with none yet. */
  carrying: number;
  /** Finished bays, one bit each. */
  bays: number;
  /** The bays in the order they were finished, base 6 (bay + 1), for the reveal. */
  order: number;
  /** Decks banked this journey (1 the first, 2 the second with cargo). */
  decks: number;
  /** Journeys that reached the first deck, and the second with cargo. */
  first: number;
  second: number;
  /** The latest safe row stood on (0 the start pad, 4, 9). */
  safe: number;
  /** Traffic cannot hit up to and including this tick. */
  protectUntil: number;
  /** Completion speed is full by this tick (the level's). */
  parTick: number;
}

function lane(row: BeltRow, kind: number, speedPct: number, lengthPct: number, gapPx: number, flip: boolean, phase: number, syms?: number[]): CrossLane {
  const width = Math.trunc((row[0] * lengthPct) / 100);
  return {
    kind,
    dir: row[1] < 0 !== flip ? -1 : 1,
    speed: Math.trunc((Math.abs(row[1]) * speedPct * 256) / 6000),
    period: (width + gapPx) * 256,
    phase,
    blockW: width * 256,
    ...(syms ? { syms } : {}),
  };
}

/** Every crossing's rows, dealt once from the seed (a crossing's schedule then runs from its own start). */
export function cargoCourses(seed: number, level: Level): { rng: number; courses: CrossCourse[] } {
  const T = CROSS_CARGO_TUNING;
  const lv = CROSS_CARGO_LEVELS[level];
  let rng = seed | 0;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const shuffle = (n: number) => {
    const list = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = draw(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const order = shuffle(T.formations.length);
  const courses: CrossCourse[] = [];
  for (let k = 0; k < CROSS_CARGO_JOURNEYS; k++) {
    const traffic = T.traffic.map((row) => {
      const flip = lv.turns && draw(2) === 1;
      const gap = Math.trunc((row[2] * 12) / lv.density[k]!);
      return lane(row, 0, lv.trafficPct, 100, gap, flip, draw((row[0] + gap) * 256));
    });
    const belt: CrossLane[] = [];
    if (!lv.transfers) {
      const flip = draw(2) === 1;
      const phase = draw((T.convoy[0] + T.convoy[2]) * 256);
      const syms = shuffle(CROSS_CARGO_JOURNEYS);
      for (let i = 0; i < 4; i++) belt.push(lane(T.convoy, CROSS_KIND_BUS, lv.beltPct, lv.lengthPct, T.convoy[2], flip, phase, syms));
    } else {
      for (const row of T.formations[order[k % order.length]!]!) {
        const flip = lv.turns && draw(2) === 1;
        const phase = draw((row[0] + row[2]) * 256);
        belt.push(lane(row, CROSS_KIND_BUS, lv.beltPct, lv.lengthPct, row[2], flip, phase, shuffle(CROSS_CARGO_JOURNEYS)));
      }
    }
    const deck: CrossLane = { kind: CROSS_KIND_ISLAND, dir: 1, speed: 0, blockW: 0, period: 256, phase: 0 };
    courses.push({ lanes: [...traffic.slice(0, 3), deck, ...belt, deck, ...traffic.slice(3)] });
  }
  // The finished run still draws a crossing: the last one again.
  courses.push(courses[CROSS_CARGO_JOURNEYS - 1]!);
  return { rng, courses };
}

const mod = (v: number, m: number) => ((v % m) + m) % m;

/** The bay symbol (0–4) of the ship under this point, or −1 over open space. */
export function cargoShipAt(def: CrossLane, xFp: number, rel: number): number {
  const along = xFp - def.dir * def.speed * rel - def.phase;
  if (mod(along, def.period) >= def.blockW) return -1;
  return def.syms?.[mod(Math.floor(along / def.period), CROSS_CARGO_JOURNEYS)] ?? -1;
}

const built = new Map<string, { rng: number; courses: CrossCourse[] }>();

function initCargo(seed: number, level: Level): CrossState {
  const id = `${level}:${seed | 0}`;
  let deal = built.get(id);
  if (!deal) {
    deal = cargoCourses(seed, level);
    if (built.size >= 16) built.clear();
    built.set(id, deal);
  }
  const lv = CROSS_CARGO_LEVELS[level];
  return {
    tick: 0,
    rng: deal.rng,
    courses: deal.courses,
    crossings: 0,
    lane: 0,
    col: CROSS_COLS >> 1,
    hop: 0,
    hopDir: 1,
    reached: 0,
    crossStart: 0,
    pauseUntil: 0,
    dead: false,
    endedTick: 0,
    lives: lv.lives,
    clean: 0,
    hitThisCrossing: false,
    ghost: false,
    hitTick: -1000,
    rev: CROSS_REV_CARGO,
    band: 1,
    acted: 0,
    wide: 1,
    std: 1,
    retro: 1,
    drift: 0,
    riding: 0,
    dock: 0,
    banked: 0,
    lv: { lives: lv.lives } as NonNullable<CrossState["lv"]>,
    cargo: { carrying: -1, bays: 0, order: 0, decks: 0, first: 0, second: 0, safe: 0, protectUntil: 0, parTick: lv.parSeconds * 60 },
  };
}

function isOver(s: CrossState): boolean {
  return s.dead || s.crossings >= CROSS_CARGO_JOURNEYS || s.tick >= CROSS_CARGO_RUN_TICKS;
}

function step(state: CrossState, input: ArcadeInputEvent | null): CrossState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  const c: CargoFields = { ...state.cargo! };
  const s: CrossState = { ...state, tick, cargo: c, riding: 0, ...(input ? { acted: 1 } : {}) };
  const waiting = tick < state.pauseUntil;
  const lanes = crossCourse(state).lanes;
  const rel = tick - s.crossStart;

  // A ship carries the walker standing on it sideways, as far as the screen's edge.
  if (state.riding && state.hop === 0) {
    const ship = lanes[s.lane - 1]!;
    const x = clampInt(crossColumnCentreFp(s.col) + (s.drift ?? 0) + ship.speed * ship.dir, crossColumnCentreFp(0), crossColumnCentreFp(CROSS_COLS - 1));
    s.col = clampInt(Math.trunc((x - crossColumnCentreFp(0) + 13 * 256) / (26 * 256)), 0, CROSS_COLS - 1);
    s.drift = x - crossColumnCentreFp(s.col);
  }

  if (!waiting && s.hop === 0 && input && input.k === CROSS_INPUT_MOVE) {
    const move = clampInt(input.a, 0, 3);
    if (move === 0) {
      // The last hop goes only into the bay the cargo is for.
      if (s.lane < ROWS || (c.carrying >= 0 && crossBay(s.col, s.drift ?? 0) === c.carrying)) {
        s.hop = CROSS_HOP_TICKS;
        s.hopDir = 1;
      }
    } else if (move === 1) {
      if (s.lane > 0) {
        s.hop = CROSS_HOP_TICKS;
        s.hopDir = -1;
      }
    } else s.col = clampInt(s.col + (move === 2 ? -1 : 1), 0, CROSS_COLS - 1);
  }

  if (s.hop > 0) {
    s.hop -= 1;
    if (s.hop === 0) {
      s.lane += s.hopDir;
      if (s.lane > ROWS) {
        s.dock = c.carrying;
        c.bays |= 1 << c.carrying;
        c.order = c.order * 6 + c.carrying + 1;
        c.carrying = -1;
        c.decks = 0;
        c.safe = 0;
        s.crossings += 1;
        if (!s.hitThisCrossing) s.clean += 1;
        s.hitThisCrossing = false;
        s.banked = 0;
        s.lane = 0;
        s.col = CROSS_COLS >> 1;
        s.reached = 0;
        s.hopDir = 1;
        s.pauseUntil = tick + CROSS_CARGO_TUNING.waitTicks;
        s.crossStart = s.pauseUntil;
        s.drift = 0;
        if (s.crossings >= CROSS_CARGO_JOURNEYS) s.endedTick = tick;
        return s;
      }
      s.drift = 0;
      if (s.lane > s.reached) s.reached = s.lane;
    }
  }

  if (!waiting && s.hop === 0) {
    if (s.lane === 0 || s.lane === FIRST_DECK || s.lane === SECOND_DECK) {
      c.safe = s.lane;
      if (s.lane === FIRST_DECK && c.decks === 0) {
        c.decks = 1;
        c.first += 1;
      } else if (s.lane === SECOND_DECK && c.carrying >= 0 && c.decks === 1) {
        c.decks = 2;
        c.second += 1;
      }
      s.banked = c.decks;
    } else {
      const def = lanes[s.lane - 1]!;
      const x = crossColumnCentreFp(s.col) + (s.drift ?? 0);
      let hit = false;
      if (def.kind === CROSS_KIND_BUS) {
        const symbol = cargoShipAt(def, x, rel);
        if (symbol < 0) hit = true;
        else {
          s.riding = 1;
          if (c.carrying < 0 && !(c.bays & (1 << symbol))) c.carrying = symbol;
        }
      } else hit = tick > c.protectUntil && crossBlocked(def, x, rel, CROSS_CARGO_TUNING.halfPx * 256);
      if (hit) {
        s.lives -= 1;
        s.hitTick = tick;
        s.hitThisCrossing = true;
        s.riding = 0;
        s.drift = 0;
        if (s.lives <= 0) {
          s.dead = true;
          s.endedTick = tick;
          return s;
        }
        s.lane = c.safe;
        s.col = CROSS_COLS >> 1;
        s.hopDir = 1;
        s.pauseUntil = tick + CROSS_CARGO_TUNING.waitTicks;
        c.protectUntil = s.pauseUntil + CROSS_CARGO_TUNING.protectTicks;
      }
    }
  }
  if (tick >= CROSS_CARGO_RUN_TICKS) s.endedTick = tick;
  return s;
}

export function cargoScore(s: CrossState): StdBreakdown {
  const c = s.cargo!;
  const done = s.crossings >= CROSS_CARGO_JOURNEYS;
  const p = CROSS_CARGO_POINTS;
  const n = CROSS_CARGO_JOURNEYS;
  return {
    core: stdLine(p.dock * n, s.crossings, n),
    features: {
      deck1: stdLine(p.firstDeck * n, c.first, n),
      deck2: stdLine(p.secondDeck * n, c.second, n),
      clean: stdLine(p.clean * n, s.clean, n),
      speed: done ? stdSpeedInt(p.speed, s.endedTick, c.parTick, CROSS_CARGO_RUN_TICKS) : 0,
    },
    penalty: 0,
  };
}

export function cargoBandParts(s: CrossState): BandParts {
  const n = s.crossings;
  return stdBandParts(CROSS_CARGO_STD, cargoScore(s), n, `${n} of ${CROSS_CARGO_JOURNEYS} deliveries`, n >= CROSS_CARGO_JOURNEYS);
}

const games = new Map<Level, ArcadeGame<CrossState, ArcadeInputEvent | null>>();
/** crossRev 18 at a level (Normal when none). */
export function crossCargoGameFor(level?: Level | null): ArcadeGame<CrossState, ArcadeInputEvent | null> {
  const at = level ?? "normal";
  let game = games.get(at);
  if (!game) {
    game = {
      key: "cross",
      runTicks: CROSS_CARGO_RUN_TICKS,
      init: (seed) => initCargo(seed, at),
      step,
      isOver,
      score: (s) => stdTotal(cargoScore(s), !!s.acted),
      draw: crossGame.draw,
      inputRanges: CROSS_INPUT_RANGES,
    };
    games.set(at, game);
  }
  return game;
}
