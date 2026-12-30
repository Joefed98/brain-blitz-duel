/**
 * Hover 17. The course is a series of timed legs. Each gate sets the pace
 * of the leg that follows it, including the sprint over the line.
 * A perfect line is the physical lower bound (120 + 32 × 90 ticks).
 * Slower exits add whole 48-tick splits. Hence every reachable finish has
 * its own speed score, even the next finish after the record.
 *
 * One button, two edges. Integers in 1/256 px, 60 ticks/s. No drawing here.
 */
import type { Level } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { clampInt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import {
  hrAnswers, hrLane, hrPull, hrShieldAt, hoverRaceChecksum, hoverRaceLevelOf,
  HR_FALL, HR_FLOOR, HR_INPUT, HR_INPUT_RANGES, HR_LEVEL, HR_NONE, HR_RISE, HR_SHIELD_R, HR_SHIP_R, HR_SHIP_X,
  HR_POP_FINISH, HR_POP_NARROW, HR_POP_PICK, HR_POP_RIGHT, HR_POP_SHIELD, HR_POP_WRECK, HR_POP_WRONG,
  type HoverRaceCheckpoint, type HoverRaceState, type HrCourse, type HrItem,
} from "./hoverRace";

export const HOVER_REV_PITCH = 17;
export const HP_PRESS = 1;
export const HP_RELEASE = 2;
export const HP_GATES = 32;
export const HP_SPLIT = 48;
const ENTRY = 120;
const LEG = 90;
export const HP_BEST = ENTRY + HP_GATES * LEG;
export const HP_LIMIT = HP_BEST + 50 * HP_SPLIT;
const FP = 256;
const FIRST = 254 * FP;
const STRIDE = 232 * FP;
const FLOOR = HR_FLOOR * FP;
const R = HR_SHIP_R;

export const HP_LEVELS = {
  easy:   { gap: 230, narrow: 158, swing: 102, centre: 55, level: 700, current: 10, shields: 3 },
  normal: { gap: 202, narrow: 132, swing: 128, centre: 42, level: 540, current: 16, shields: 2 },
  hard:   { gap: 180, narrow: 118, swing: 148, centre: 32, level: 410, current: 21, shields: 1 },
  expert: { gap: 160, narrow: 102, swing: 168, centre: 25, level: 330, current: 26, shields: 0 },
} as const;

/** Gate positions measure to the point at which the tail clears the wall.
 * Teach up, down and level, then vary the rhythm. A fork is preceded by a
 * return towards mid-height, so either lane remains in reach. */
export function hoverPitchCourse(seed: number, level: Level): HrCourse {
  const l = HP_LEVELS[level];
  let rng = (seed ^ 0x17c0a9) | 0;
  const pick = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const items: HrItem[] = [];
  const currents: HrCourse["currents"] = [];
  const spare = 1 + pick(3);
  let mid = HR_FLOOR >> 1;
  let pull = pick(2) ? 1 : -1;
  for (let i = 0; i < HP_GATES; i++) {
    const fork = i % 6 === 1 && i >= 7 && i <= 25;
    const w = (fork ? 80 : 34) * FP;
    const x = HR_SHIP_X + FIRST + i * STRIDE - w - R;
    if (fork) {
      const narrow = pick(2) as 0 | 1;
      const h = narrow === 0 ? l.narrow : l.gap;
      const h2 = narrow === 1 ? l.narrow : l.gap;
      const split = 315 + pick(41);
      const top = split - 24 - h;
      const top2 = split + 24;
      items.push({
        x, w, top: top * FP, h: h * FP, top2: top2 * FP, h2: h2 * FP, ask: HR_NONE, narrow,
        ...((i - 7) / 6 === spare ? { shield: 1 as const } : {}),
      });
      mid = narrow === 0 ? top + (h >> 1) : top2 + (h2 >> 1);
      continue;
    }
    const delta = 68 + pick(l.swing - 67);
    let ask = i < 3 ? i + 1 : 1 + pick(3);
    if (i >= 26) ask = i % 2 ? HR_FALL : HR_RISE;
    if (items[i - 1]?.ask === ask && items[i - 2]?.ask === ask) ask = ask === HR_FALL ? HR_RISE : HR_FALL;
    const reset = (i % 6 === 0 && i >= 6 && i <= 24) || items[i - 1]?.narrow !== undefined;
    if (reset) {
      const next = 315 + pick(41);
      ask = Math.abs(next - mid) < 50 ? HR_LEVEL : next < mid ? HR_RISE : HR_FALL;
      mid = next;
    } else {
      const edge = (l.gap >> 1) + 42;
      if (ask === HR_RISE && mid - delta < edge) ask = HR_FALL;
      else if (ask === HR_FALL && mid + delta > HR_FLOOR - edge) ask = HR_RISE;
      mid = clampInt(mid + (ask === HR_LEVEL ? pick(55) - 27 : ask === HR_FALL ? delta : -delta), edge, HR_FLOOR - edge);
    }
    items.push({ x, w, top: (mid - (l.gap >> 1)) * FP, h: l.gap * FP, ask });
    if (i % 6 === 4 && i >= 10 && i < 26) {
      currents.push({ x: x - 146 * FP, w: 196 * FP, pull: pull * l.current });
      pull = -pull;
    }
  }
  return { items, currents, len: FIRST + HP_GATES * STRIDE };
}

/** Shares the signed race art, finish and result box. Each stamp has its own
 * game and checkpoint function. race16 identifies the race presentation. */
export interface HoverPitchState extends HoverRaceState {
  pitch17: 1;
  pressed: number;
  thrust: number;
  legAt: number;
  duration: number;
  centre: number;
  tolerance: number;
  verdict: number;
  clean: number;
  lastCost: number;
  splitAt: number;
}
export function isHoverPitch(s: unknown): s is HoverPitchState {
  return (s as HoverPitchState | null)?.pitch17 === 1;
}

function init(seed: number, level: Level): HoverPitchState {
  const l = HP_LEVELS[level];
  return {
    pitch17: 1, pressed: 0, thrust: 0, legAt: 0, duration: ENTRY, centre: l.centre * FP,
    tolerance: l.level, verdict: -1, clean: 0, lastCost: 0, splitAt: -1,
    race16: 1, tick: 0, y: FLOOR >> 1, vy: 0, distance: 0, steps: 0, charge: 0, stored: 0,
    boost: 0, jumped: 0, started: 0, launch: 0, flying: 0, hold: 0, stall: 0, safe: 0,
    ghost: 0, shields: l.shields, next: 0, spoiled: 0, right: 0, wrong: 0, run: 0,
    best: 0, narrows: 0, boosts: 0, used: 0, wrecks: 0, picked: 0, ended: 0, acted: 0,
    pop: 0, popAt: 0, course: hoverPitchCourse(seed, level),
  };
}

/** Circle against the nearest solid corner, including the divider at a fork. */
export function hpTouches(it: HrItem, distance: number, y: number, radius = R): boolean {
  const x = HR_SHIP_X + distance;
  const dx = Math.max(it.x - x, x - it.x - it.w, 0);
  if (dx >= radius) return false;
  const inside = (top: number, h: number) => {
    const dy = Math.min(y - top, top + h - y);
    return dy >= 0 && dx * dx + dy * dy >= radius * radius;
  };
  return !inside(it.top, it.h) && (it.top2 === undefined || !inside(it.top2, it.h2!));
}

function pop(s: HoverPitchState, kind: number) {
  s.pop = kind;
  s.popAt = s.tick;
}

/** A hit spoils one exit. It never advances the ship, teleports it, or
 * disables steering. A shield caps the loss at a missed arrow. */
function hit(s: HoverPitchState) {
  if (s.spoiled) return;
  s.ghost = 1;
  s.safe = 18;
  s.boost = 0;
  if (s.shields > 0) {
    s.shields--;
    s.used++;
    s.spoiled = 2;
    pop(s, HR_POP_SHIELD);
  } else {
    s.wrecks++;
    s.spoiled = 3;
    pop(s, HR_POP_WRECK);
  }
}

function exit(s: HoverPitchState, it: HrItem) {
  const cost = s.spoiled || s.verdict;
  if (!s.spoiled && it.narrow !== undefined) {
    if (!cost) s.narrows++;
    pop(s, cost ? HR_POP_RIGHT : HR_POP_NARROW);
  } else if (!s.spoiled && cost < 2) {
    s.right++;
    s.best = Math.max(s.best, ++s.run);
    pop(s, HR_POP_RIGHT);
  } else {
    s.run = 0;
    s.wrong++;
    if (!s.spoiled) pop(s, HR_POP_WRONG);
  }
  if (cost === 0) {
    s.clean++;
    s.boost = 36;
  }
  s.lastCost = cost;
  s.splitAt = s.legAt = s.tick;
  s.duration = LEG + cost * HP_SPLIT;
  s.next++;
  s.spoiled = 0;
  s.verdict = -1;
}

function step(prev: HoverPitchState, input: ArcadeInputEvent | null): HoverPitchState {
  if (prev.ended) return prev;
  const s = { ...prev, tick: prev.tick + 1 };
  if (input?.k === HR_INPUT) {
    if (input.a === HP_PRESS && !s.pressed) {
      s.pressed = s.started = s.acted = 1;
      // A very quick tap still has a readable nose-up response.
      s.thrust = 5;
    } else if (input.a === HP_RELEASE) s.pressed = 0;
  }
  if (s.boost > 0) s.boost--;
  if (s.safe > 0) s.safe--;
  if (s.started || s.tick > 24) {
    const lift = s.pressed || s.thrust > 0;
    const a = (lift ? -75 : 66) + hrPull(s.course, s.distance);
    // Mild drag lets a pilot reverse, with a little more headroom diving.
    s.vy = clampInt(s.vy + a - Math.trunc(s.vy / 24), -1110, 1220);
    s.y += s.vy;
    if (s.thrust > 0) s.thrust--;
  }
  // Losing lift against a rail cuts the drive until it can restart.
  // Steering still works. A glancing bounce never triggers the cut.
  // Whole splits preserve the time lattice even during recovery.
  const pinned = s.y <= R && s.pressed || s.y >= FLOOR - R && !s.pressed;
  if (!s.hold && pinned && Math.abs(s.vy) < 200 && s.next < HP_GATES) s.hold = HP_SPLIT;
  if (s.hold > 0) {
    s.hold--;
    s.legAt++;
  }
  const since = s.tick - s.legAt;
  const from = s.next ? FIRST + (s.next - 1) * STRIDE : 0;
  s.distance = from + Math.floor(((s.next ? STRIDE : FIRST) * since) / s.duration);
  const it = s.course.items[s.next];
  if (s.y < R || s.y > FLOOR - R) {
    s.y = clampInt(s.y, R, FLOOR - R);
    s.vy = -Math.trunc(s.vy / 2);
    if (it) hit(s);
  }
  if (it) {
    const touch = hpTouches(it, s.distance, s.y);
    if (touch) hit(s);
    if (!s.safe && !touch) s.ghost = 0;
    if (it.shield && !s.picked && !s.spoiled) {
      const p = hrShieldAt(it);
      const dx = p.x - s.distance - HR_SHIP_X;
      const dy = p.y - s.y;
      if (dx * dx + dy * dy <= (R + HR_SHIELD_R) ** 2) {
        s.shields++;
        s.picked = 1;
        pop(s, HR_POP_PICK);
      }
    }
    // Sample the requested motion at the arrow, commit only when the
    // entire ship clears the rear lip. A late clip cancels a fast split.
    if (s.verdict < 0 && s.distance + HR_SHIP_X >= it.x + (it.w >> 1)) {
      if (it.narrow !== undefined) s.verdict = hrLane(it, s.y) === it.narrow ? 0 : 1;
      else if (!hrAnswers(it.ask, s.vy, s.tolerance)) s.verdict = 2;
      else s.verdict = Math.abs(s.y - it.top - (it.h >> 1)) <= s.centre ? 0 : 1;
    }
    if (since === s.duration) exit(s, it);
  } else if (since === s.duration) {
    s.ended = 1;
    pop(s, HR_POP_FINISH);
  }
  if (!s.ended && s.tick === HP_LIMIT) s.ended = 2;
  return s;
}

export const HOVER_PITCH_SPEC: StdSpec = {
  field: "hoverRev", rev: HOVER_REV_PITCH,
  parts: [
    { key: "core", label: "Distance", max: 150, of: 100, item: "per cent", items: "per cent", how: "150 at the finish line, up to 149 for distance if time runs out" },
    { key: "speed", label: "Speed", max: 50, of: 50, item: "point", items: "points", how: "50 at 50 s, one less per 0.8 s down to zero at 90 s" },
  ],
};
function distance(s: HoverPitchState) {
  return s.ended === 1 ? 150 : Math.min(149, stdLine(150, s.distance, s.course.len));
}
export function hoverPitchParts(s: HoverPitchState): StdPart[] {
  const done = s.ended === 1;
  return [
    stdPart(HOVER_PITCH_SPEC, "core", distance(s), done ? "across the line" : `${Math.floor(100 * s.distance / s.course.len)}% flown`),
    stdPart(HOVER_PITCH_SPEC, "speed", done ? stdSpeedInt(50, s.tick, HP_BEST, HP_LIMIT) : 0, done ? `${(s.tick / 60).toFixed(1)} s` : "no finish"),
  ];
}

export function hoverPitchCheckpoint(s: HoverPitchState): HoverRaceCheckpoint {
  const checksum = hashInts([hoverRaceChecksum(s), s.pressed, s.thrust, s.legAt, s.duration, s.centre, s.tolerance, s.verdict, s.clean, s.lastCost]);
  return { tick: s.tick, y: s.y, distance: s.distance, checksum };
}

export function hoverPitchGameFor(levelName?: Level | null): ArcadeGame<HoverPitchState, ArcadeInputEvent | null> {
  const level = hoverRaceLevelOf(levelName);
  return {
    key: "hover", runTicks: HP_LIMIT, init: (seed) => init(seed, level), step,
    isOver: (s) => Boolean(s.ended),
    score: (s) => s.ended === 1 ? stdScore(hoverPitchParts(s), !!s.acted) : s.acted ? Math.max(1, distance(s)) : 0,
    draw: () => {}, inputRanges: HR_INPUT_RANGES,
  };
}
