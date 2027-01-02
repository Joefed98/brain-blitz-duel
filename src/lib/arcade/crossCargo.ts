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
 *
 * crossRev 19, the timetable (26 Dec 2026; docs/arcade-standard/cross.md "crossRev 19"): crossRev 18's crossings, walker,
 * cargo and hits, on a 75 s clock, and every bay opens twice, at times dealt from the seed and fixed on the round's own
 * clock. While a bay is open and still waiting for its cargo, a bridge of safe deck lies over the rows in front of it:
 *
 *  - nothing hits a walker on it, and there is no open space under it;
 *  - a ship carries a walker past under it, unless the bridge is their cargo's own: that one takes them off the ship;
 *  - a walker with no cargo stands still on it, and takes only that bay's cargo, from its ship as it passes below.
 *
 * Scoring (sums to 200): deliveries 50 (10 each), docking while the bay is open 85 (13, 15, 17, 19 and 21: each one worth
 * more than the last), safe decks 30 (3 each), damage-free deliveries 15 (3 each), completion speed 20.
 *
 * crossRev 20, the kept swipe (2 Jan 2027; docs/arcade-standard/cross.md "crossRev 20"): crossRev 19 exactly, its deal, scoring and
 * levels, but a swipe made in the last moments of the wait before a crossing (and after a hit) goes on the tick the wait ends. The
 * newest one counts; an earlier one is lost, as every one was.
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
import { CROSS_CARGO_LEVELS, CROSS_CARGO_TUNING, CROSS_TIMETABLE, CROSS_TIMETABLE_LEVELS, type BeltRow } from "./crossCargoTuning";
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

export const CROSS_REV_TIMETABLE = 19;
export const CROSS_TIMETABLE_RUN_TICKS = CROSS_TIMETABLE.runSeconds * 60;
/** What each pays; `open` for the first, second … fifth cargo docked at an open bay. */
export const CROSS_TIMETABLE_POINTS = { dock: 10, open: [13, 15, 17, 19, 21], deck: 3, clean: 3, speed: 20 } as const;
export const CROSS_TIMETABLE_STD: StdSpec = {
  field: "crossRev",
  rev: CROSS_REV_TIMETABLE,
  parts: [
    { key: "core", label: "Deliveries", max: 50, of: 5, item: "delivery", items: "deliveries", how: "10 each" },
    { key: "open", label: "Open bays", max: 85, of: 5, item: "open bay", how: "13, 15, 17, 19 and 21 for docking while the bay is open, so each is worth more than the last" },
    { key: "decks", label: "Safe decks", max: 30, of: 10, item: "deck", how: "3 for each of the two decks a journey, the second with cargo" },
    { key: "clean", label: "Damage-free deliveries", max: 15, of: 5, item: "delivery", items: "deliveries", how: "3 for each delivery without losing a life" },
    { key: "speed", label: "Completion speed", max: 20, of: 1, how: "for all five deliveries, less the longer you take" },
  ],
};
/** crossRev 20: crossRev 19 with the swipe made as the wait ends kept. Rooms deal it. */
export const CROSS_REV_KEPT = 20;
export const CROSS_REV_DEALT = CROSS_REV_KEPT;
/** How long before the end of the wait a swipe is kept (ticks, of its 60). */
export const CROSS_KEEP_TICKS = 10;
export const CROSS_KEPT_STD: StdSpec = { ...CROSS_TIMETABLE_STD, rev: CROSS_REV_KEPT };
/** Points for `n` cargoes docked at open bays. */
export const cargoOpenPoints = (n: number): number => CROSS_TIMETABLE_POINTS.open.slice(0, n).reduce((a, b) => a + b, 0);
export const CROSS_V19_BAND_CURVE = bandCurve([0, CROSS_CARGO_JOURNEYS], [0, 50]);

/** One opening of a bay: open from tick `from` up to, not including, tick `to`. */
export interface BayWindow {
  bay: number;
  from: number;
  to: number;
}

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
  /** crossRev 19: cargoes docked while their bay was open. */
  open?: number;
  /** crossRev 20: the swipe waiting for the wait to end (its direction + 1), or 0. */
  kept?: number;
  /** crossRev 20: how many ticks before the wait's end that swipe was made. */
  early?: number;
}

/** Whether a swipe made now counts on the next tick: always out on a crossing, and on crossRev 20 in the last moments of the wait too. */
export function crossTakes(s: CrossState): boolean {
  return s.tick >= s.pauseUntil || (s.cargo?.kept !== undefined && s.tick + 1 >= s.pauseUntil - CROSS_KEEP_TICKS);
}

/** The round's length of a cargo run's state. */
export const cargoRunTicks = (s: Pick<CrossState, "timetable">): number => (s.timetable ? CROSS_TIMETABLE_RUN_TICKS : CROSS_CARGO_RUN_TICKS);
/** Bay `bay`'s opening at this tick, if it is open then (crossRev 19). */
export function bayWindowAt(table: readonly BayWindow[] | undefined, bay: number, tick: number): BayWindow | undefined {
  return table?.find((w) => w.bay === bay && tick >= w.from && tick < w.to);
}
/** The bay whose bridge a walker stands on at this tick, or −1: open, and still waiting for its cargo. */
export function bridgeAt(table: readonly BayWindow[] | undefined, bays: number, col: number, drift: number, tick: number): number {
  if (!table) return -1;
  const bay = crossBay(col, drift);
  return bay >= 0 && !(bays & (1 << bay)) && bayWindowAt(table, bay, tick) ? bay : -1;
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

/** Whether the latest delivery was docked at an open bay (crossRev 19; display only). */
export function dockedOpen(s: CrossState): boolean {
  return s.crossings > 0 && !!bayWindowAt(s.timetable, s.dock ?? -1, s.crossStart - CROSS_CARGO_TUNING.waitTicks - CROSS_HOP_TICKS + 1);
}

/**
 * crossRev 19's timetable, dealt after the crossings from the same stream: ten openings, two a bay. The first five follow
 * one another a journey apart in a dealt order, so one order of deliveries meets them all; each bay's other opening falls
 * at another time. The later an opening starts, the shorter it is.
 */
export function cargoTimetable(from: number, level: Level): { rng: number; windows: BayWindow[] } {
  const T = CROSS_TIMETABLE;
  const lv = CROSS_TIMETABLE_LEVELS[level];
  let rng = from;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const shuffled = () => {
    const list = [0, 1, 2, 3, 4];
    for (let i = 4; i > 0; i--) {
      const j = draw(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const make = (bay: number, start: number): BayWindow => {
    const length = lv.openTicks[0] - Math.trunc(((lv.openTicks[0] - lv.openTicks[1]) * start) / CROSS_TIMETABLE_RUN_TICKS);
    return { bay, from: start, to: start + length };
  };
  const windows = shuffled().map((bay, k) => make(bay, lv.firstTick + k * lv.stepTicks + draw(T.jitterTicks)));
  const slots = [0, 1, 2, 3, 4].map((i) => T.otherFrom + i * T.otherStep + draw(T.jitterTicks));
  // Which opening each slot's bay is taken from: the draw that keeps a bay's two openings furthest apart.
  let best = { gap: -1, order: [0, 1, 2, 3, 4] };
  for (let tries = 0; tries < T.shuffles; tries++) {
    const order = shuffled();
    const gap = Math.min(...order.map((k, i) => Math.abs(windows[k]!.from - slots[i]!)));
    if (gap > best.gap) best = { gap, order };
  }
  slots.forEach((start, i) => windows.push(make(windows[best.order[i]!]!.bay, start)));
  return { rng, windows: windows.sort((a, b) => a.from - b.from || a.bay - b.bay) };
}

const mod = (v: number, m: number) => ((v % m) + m) % m;

/** The bay symbol (0–4) of the ship under this point, or −1 over open space. */
export function cargoShipAt(def: CrossLane, xFp: number, rel: number): number {
  const along = xFp - def.dir * def.speed * rel - def.phase;
  if (mod(along, def.period) >= def.blockW) return -1;
  return def.syms?.[mod(Math.floor(along / def.period), CROSS_CARGO_JOURNEYS)] ?? -1;
}

const built = new Map<string, { rng: number; courses: CrossCourse[]; windows?: BayWindow[] }>();

function initCargo(seed: number, level: Level, timed: boolean, kept: boolean): CrossState {
  const id = `${timed ? CROSS_REV_TIMETABLE : CROSS_REV_CARGO}:${level}:${seed | 0}`;
  let deal = built.get(id);
  if (!deal) {
    deal = cargoCourses(seed, level);
    if (timed) deal = { ...deal, ...cargoTimetable(deal.rng, level) };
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
    rev: kept ? CROSS_REV_KEPT : timed ? CROSS_REV_TIMETABLE : CROSS_REV_CARGO,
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
    cargo: {
      carrying: -1, bays: 0, order: 0, decks: 0, first: 0, second: 0, safe: 0, protectUntil: 0,
      parTick: (timed ? CROSS_TIMETABLE_LEVELS[level].parSeconds : lv.parSeconds) * 60,
      ...(timed ? { open: 0 } : {}),
      ...(kept ? { kept: 0, early: 0 } : {}),
    },
    ...(deal.windows ? { timetable: deal.windows } : {}),
  };
}

function isOver(s: CrossState): boolean {
  return s.dead || s.crossings >= CROSS_CARGO_JOURNEYS || s.tick >= cargoRunTicks(s);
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

  let move = input && input.k === CROSS_INPUT_MOVE ? clampInt(input.a, 0, 3) : -1;
  // crossRev 20: a swipe in the wait's last moments goes as it ends, unless a newer one comes.
  if (c.kept !== undefined) {
    if (waiting) {
      if (move >= 0 && tick >= state.pauseUntil - CROSS_KEEP_TICKS) {
        c.kept = move + 1;
        c.early = state.pauseUntil - tick;
      }
    } else if (c.kept > 0) {
      // After a hit an early swipe takes the protection with it: 10 to 19 of its 30 ticks are left, about what blind tapping was left with
      // when it was lost, so drumming through the wait gains nothing.
      if (move < 0) {
        move = c.kept - 1;
        c.protectUntil -= c.early! + CROSS_KEEP_TICKS;
      }
      c.kept = 0;
      c.early = 0;
    }
  }
  if (!waiting && s.hop === 0 && move >= 0) {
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
        // The bay counts as it was when the last hop set off.
        if (c.open !== undefined && bayWindowAt(s.timetable, c.carrying, tick - CROSS_HOP_TICKS + 1)) c.open += 1;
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
      const bridge = bridgeAt(s.timetable, c.bays, s.col, s.drift ?? 0, tick);
      let hit = false;
      if (def.kind === CROSS_KIND_BUS) {
        const symbol = cargoShipAt(def, x, rel);
        if (bridge >= 0 && (symbol < 0 || c.carrying < 0 || c.carrying === bridge)) {
          if (symbol === bridge) c.carrying = bridge;
        } else if (symbol < 0) hit = true;
        else {
          s.riding = 1;
          if (c.carrying < 0 && !(c.bays & (1 << symbol))) c.carrying = symbol;
        }
      } else hit = bridge < 0 && tick > c.protectUntil && crossBlocked(def, x, rel, CROSS_CARGO_TUNING.halfPx * 256);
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
  if (tick >= cargoRunTicks(s)) s.endedTick = tick;
  return s;
}

export function cargoScore(s: CrossState): StdBreakdown {
  const c = s.cargo!;
  const done = s.crossings >= CROSS_CARGO_JOURNEYS;
  const p = CROSS_CARGO_POINTS;
  const n = CROSS_CARGO_JOURNEYS;
  if (s.timetable) {
    const q = CROSS_TIMETABLE_POINTS;
    return {
      core: stdLine(q.dock * n, s.crossings, n),
      features: {
        open: cargoOpenPoints(c.open ?? 0),
        decks: stdLine(q.deck * 2 * n, c.first + c.second, 2 * n),
        clean: stdLine(q.clean * n, s.clean, n),
        speed: done ? stdSpeedInt(q.speed, s.endedTick, c.parTick, CROSS_TIMETABLE_RUN_TICKS) : 0,
      },
      penalty: 0,
    };
  }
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
  const c = s.cargo!;
  return stdBandParts(c.kept !== undefined ? CROSS_KEPT_STD : s.timetable ? CROSS_TIMETABLE_STD : CROSS_CARGO_STD, cargoScore(s), n, `${n} of ${CROSS_CARGO_JOURNEYS} deliveries`, n >= CROSS_CARGO_JOURNEYS);
}

const games = new Map<string, ArcadeGame<CrossState, ArcadeInputEvent | null>>();
/** crossRev 18, 19 with `timed`, or 20 with `kept` too, at a level (Normal when none). */
export function crossCargoGameFor(level?: Level | null, timed = false, kept = false): ArcadeGame<CrossState, ArcadeInputEvent | null> {
  const at = level ?? "normal";
  const id = `${at}:${timed}:${kept}`;
  let game = games.get(id);
  if (!game) {
    game = {
      key: "cross",
      runTicks: timed ? CROSS_TIMETABLE_RUN_TICKS : CROSS_CARGO_RUN_TICKS,
      init: (seed) => initCargo(seed, at, timed, kept),
      step,
      isOver,
      score: (s) => stdTotal(cargoScore(s), !!s.acted),
      draw: crossGame.draw,
      inputRanges: CROSS_INPUT_RANGES,
    };
    games.set(id, game);
  }
  return game;
}
