/**
 * Spacewalk's cargo runs by simulated players (docs/arcade-standard/cross.md "crossRev 19"): crossRev 18 and 19 on their
 * own dealt seeds, the skill-band tool's players (arcade-skill-bands/human.ts) held to the human limits. Measurement only.
 *
 * A player looks at the rows ahead as far as their skill reaches, misjudges where ships will be by a few pixels, keeps a
 * margin from every edge, thinks before a journey and before each hop, and swipes no faster than their hands. `ignore`
 * picks the ship that is quickest to reach, whatever the bays do; `read` also reads the timetable (as often as their skill
 * does) and picks the order, and the waits on the second deck, that look worth the most.
 *
 *   bun scripts/cross-cargo-bands.ts [--level=normal] [--deals=40] [--rev=18|19]
 */
import { crossBay, crossBlocked, crossColumnCentreFp, crossCourse, crossGameFor, CROSS_COLS, CROSS_HOP_TICKS, CROSS_INPUT_MOVE, type CrossState } from "../src/lib/arcade/cross";
import { bayWindowAt, bridgeAt, cargoRunTicks, cargoScore, cargoShipAt, CROSS_REV_CARGO, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_POINTS } from "../src/lib/arcade/crossCargo";
import { CROSS_CARGO_TUNING } from "../src/lib/arcade/crossCargoTuning";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { crossCargoDealSeed } from "../src/lib/duel/crossCargoDeals.server";
import { crossTimetableDealSeed } from "../src/lib/duel/crossTimetableDeals.server";
import type { Level } from "../src/lib/levels/levels";
import { roomSeed } from "./arcade-skill-bands/games";
import { ALL_LEVELS, Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";

interface Skill {
  /** Ticks between two swipes, and the thought before each. */
  gap: number;
  think: number;
  /** Space kept from an edge, and the misjudgement of where a row's ships are (sd), px. */
  margin: number;
  misread: number;
  /** Rows of a plan made at once, and how many swipes' time they want to be able to stand still after it. */
  rows: number;
  hold: number;
  /** How often a journey's bay is chosen by the timetable, and how many journeys ahead it is planned. */
  reads: number;
  ahead: number;
  /** What they reckon a journey takes them, s. */
  journey: number;
}
export const SKILLS: Record<SkillLevel, Skill> = {
  weak: { gap: 21, think: 30, margin: 3, misread: 13, rows: 2, hold: 2, reads: 0.25, ahead: 1, journey: 15 },
  average: { gap: 18, think: 20, margin: 5, misread: 9, rows: 2, hold: 2, reads: 0.5, ahead: 1, journey: 13 },
  good: { gap: 15, think: 13, margin: 6, misread: 6, rows: 3, hold: 2, reads: 0.7, ahead: 2, journey: 11 },
  great: { gap: 13, think: 8, margin: 6, misread: 4, rows: 4, hold: 2, reads: 0.85, ahead: 3, journey: 10 },
  near: { gap: 12, think: 4, margin: 5, misread: 3, rows: 5, hold: 1, reads: 0.95, ahead: 4, journey: 9 },
  elite: { gap: 12, think: 2, margin: 4, misread: 2, rows: 5, hold: 1, reads: 1, ahead: 5, journey: 8 },
  perfect: { gap: 12, think: 0, margin: 2, misread: 0, rows: 5, hold: 1, reads: 1, ahead: 5, journey: 7 },
};
const LEFT = crossColumnCentreFp(0);
const RIGHT = crossColumnCentreFp(CROSS_COLS - 1);
interface Spot { row: number; col: number; drift: number; carry: number }

/** The bay to go for: the best worth of the journeys ahead, each docked when it gets there or when its bay next opens. */
function chooseBay(s: CrossState, carry: number, takes: number[], journey: number, ahead: number): { bay: number; wait: number } {
  const table = s.timetable!;
  const end = cargoRunTicks(s);
  let first = true;
  const worth = (at: number, bays: number, k: number, left: number, only: number): { v: number; bay: number; wait: number } => {
    let best = { v: -1, bay: -1, wait: 0 };
    if (k >= 5 || left === 0) return { v: k >= 5 ? (CROSS_TIMETABLE_POINTS.speed * (end - at)) / (end * 0.35) : ((end - at) / end) * 40, bay: -1, wait: 0 };
    for (let bay = 0; bay < 5; bay++) {
      if (bays & (1 << bay) || (only >= 0 && bay !== only)) continue;
      const here = at + (first ? takes[bay]! : journey);
      const later = table.filter((w) => w.bay === bay && w.to > here + 60).map((w) => Math.max(here, w.from + 20));
      for (const dock of new Set([here, ...later])) {
        if (dock > end) continue;
        const pay = CROSS_TIMETABLE_POINTS.dock + 8 + (bayWindowAt(table, bay, dock) ? CROSS_TIMETABLE_POINTS.open[k]! : 0);
        const v = pay + Math.max(0, worthNext(dock, bays | (1 << bay), k + 1, left - 1));
        if (v > best.v) best = { v, bay, wait: dock };
      }
    }
    return best;
  };
  const worthNext = (dock: number, bays: number, k: number, left: number) => {
    first = false;
    const v = worth(dock + 60, bays, k, left, -1).v;
    first = true;
    return v;
  };
  return worth(s.tick, s.cargo!.bays, s.crossings, ahead, carry);
}

/** Ticks until bay `bay`'s ship can be boarded from the first deck, near the walker. */
function shipIn(s: CrossState, bay: number): number {
  const course = crossCourse(s);
  for (let t = 0; t < 1500; t += 10)
    for (let row = 5; row <= 8; row++)
      for (const dx of [-2, 0, 2]) {
        const col = Math.min(CROSS_COLS - 1, Math.max(0, s.col + dx));
        if (cargoShipAt(course.lanes[row - 1]!, crossColumnCentreFp(col), s.tick + t + (row - 4) * 20 - s.crossStart) === bay) return t;
      }
  return 1500;
}

export function playCargo(seed: number, level: Level, rev: number, skill: SkillLevel, reads: boolean, limits = HUMAN_LIMITS) {
  const game = crossGameFor(rev, level);
  const human = new Human("cross", seed, skill, limits);
  const k = SKILLS[skill];
  let s = game.init(seed) as CrossState;
  const events: ArcadeInputEvent[] = [];
  let ready = 0;
  let journey = -1;
  let choice = { bay: -1, wait: 0 };
  let lane = -1;
  let err: number[] = [];
  const plan = (goal: number, bay: number): number => {
    const course = crossCourse(s);
    const table = s.timetable;
    const step = k.gap;
    /** The walker after one swipe, a gap later, as this player sees it; null if it looks like a life lost. */
    const after = (n: Spot, act: number, at: number): Spot | null => {
      let { row, col, drift, carry } = n;
      let hop = 0;
      let held = row >= 5 && row <= 8 && !!table && bridgeAt(table, s.cargo!.bays, col, drift, at - 1) >= 0;
      for (let i = 0; i < step; i++) {
        const tick = at + i;
        const rel = tick - s.crossStart;
        const def = row >= 1 && row <= 12 ? course.lanes[row - 1]! : null;
        if (def?.kind === 4 && hop === 0 && !held) {
          const x = Math.min(RIGHT, Math.max(LEFT, crossColumnCentreFp(col) + drift + def.speed * def.dir));
          col = Math.min(CROSS_COLS - 1, Math.max(0, Math.trunc((x - LEFT + 13 * 256) / (26 * 256))));
          drift = x - crossColumnCentreFp(col);
        }
        if (i === 0) {
          if (act === 0) {
            if (row === 12 && crossBay(col, drift) !== carry) return null;
            hop = CROSS_HOP_TICKS;
          } else if (act === 2) { if (--col < 0) return null; }
          else if (act === 3) { if (++col >= CROSS_COLS) return null; }
        }
        if (hop > 0 && --hop === 0) { row++; drift = 0; if (row > 12) return { row, col, drift, carry }; }
        if (hop > 0 || row === 0) continue;
        const here = course.lanes[row - 1]!;
        if (here.kind === 3) continue;
        const bridge = bridgeAt(table, s.cargo!.bays, col, drift, tick);
        const x = crossColumnCentreFp(col) + drift + Math.round((err[row] ?? 0) * 256);
        if (here.kind === 4) {
          const a = cargoShipAt(here, x - k.margin * 256, rel);
          const sym = a >= 0 && a === cargoShipAt(here, x + k.margin * 256, rel) ? a : -1;
          held = bridge >= 0 && (sym < 0 || carry < 0 || carry === bridge);
          if (held) { if (sym === bridge) carry = bridge; }
          else if (sym < 0) return null;
          else if (carry < 0 && !(s.cargo!.bays & (1 << sym))) carry = sym;
        } else if (bridge < 0 && crossBlocked(here, x, rel, (CROSS_CARGO_TUNING.halfPx + k.margin) * 256)) return null;
      }
      return { row, col, drift, carry };
    };
    let frontier: { n: Spot; first: number }[] = [{ n: { row: s.lane, col: s.col, drift: s.drift ?? 0, carry: s.cargo!.carrying }, first: -2 }];
    let best = { first: -2, row: -1 };
    const layers = Math.ceil(600 / step);
    for (let t = 0; t < layers && frontier.length; t++) {
      const seen = new Set<number>();
      const next: typeof frontier = [];
      for (const { n, first } of frontier)
        for (const act of [0, 2, 3, -1]) {
          const m = after(n, act, s.tick + 1 + t * step);
          if (!m || (bay >= 0 && m.carry >= 0 && m.carry !== bay)) continue;
          const f = first === -2 ? act : first;
          if (goal === 9 && m.row >= 9 && m.carry < 0) continue;
          // Easy's four rows are one ship: one with no cargo to give has nowhere to go but off the edge, so nobody boards it.
          if (level === "easy" && m.row >= 5 && m.row <= 8 && m.carry < 0 && bridgeAt(s.timetable, s.cargo!.bays, m.col, m.drift, s.tick + (t + 1) * step) < 0) continue;
          if (m.row >= goal) {
            // Somewhere they can stand a moment longer, to think about the next one.
            let rest: Spot | null = m;
            for (let i = 1; rest && m.row < 13 && i <= k.hold; i++) rest = after(rest, -1, s.tick + 1 + (t + i) * step);
            if (rest) return f;
          }
          const key = (m.row * 512 + ((crossColumnCentreFp(m.col) + m.drift) >> 10)) * 2 + (m.carry >= 0 ? 1 : 0);
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ n: m, first: f });
        }
      frontier = next;
      for (const { n, first } of frontier) if (t === Math.min(layers - 1, Math.ceil(90 / step)) && n.row > best.row) best = { first, row: n.row };
    }
    // No way through in sight: whatever keeps them safe longest.
    return best.first;
  };
  while (!game.isOver(s)) {
    let act = -1;
    if (s.tick >= s.pauseUntil && s.hop === 0) {
      if (journey !== s.crossings) {
        journey = s.crossings;
        lane = -1;
        ready = s.tick + human.reactTicks() + human.thinkTicks(700);
        choice = { bay: -1, wait: 0 };
      }
      if (lane !== s.lane) {
        lane = s.lane;
        err = Array.from({ length: 13 }, () => k.misread * human.normal());
        ready = Math.max(ready, s.tick + Math.round(k.think * (0.6 + 0.8 * human.u())));
        const reading = !!s.timetable && reads;
        if (reading && s.lane === 4 && s.cargo!.carrying < 0 && choice.bay < 0 && human.chance(k.reads))
          choice = chooseBay(s, -1, [0, 1, 2, 3, 4].map((bay) => shipIn(s, bay) + k.journey * 35), k.journey * 60, k.ahead);
        if (reading && s.lane === 9 && s.cargo!.carrying >= 0 && choice.bay >= 0) choice = chooseBay(s, s.cargo!.carrying, Array.from({ length: 5 }, () => k.journey * 15), k.journey * 60, k.ahead);
      }
      if (s.tick >= ready) {
        const holding = s.lane === 9 && choice.bay >= 0 && choice.wait > s.tick + 90 && !bayWindowAt(s.timetable, s.cargo!.carrying, s.tick);
        if (s.lane === 9 && s.cargo!.carrying < 0) act = 1;
        else if (!holding) {
          const goal = Math.min(s.lane < 4 ? 4 : s.lane < 9 ? 9 : 13, s.lane + k.rows);
          act = plan(goal, s.cargo!.carrying < 0 ? choice.bay : -1);
          if (act === -2) act = plan(s.lane + 1, -1);
        }
        if (act >= 0) {
          if (human.slip(0.12)) act = human.int(0, 3);
          ready = s.tick + k.gap + Math.abs(human.timingTicks());
        } else ready = s.tick + 4;
      }
    }
    const e = act < 0 ? null : { t: s.tick + 1, k: CROSS_INPUT_MOVE, a: act, b: 0, c: 0, d: 0 };
    if (e) events.push(e);
    s = game.step(s, e) as CrossState;
  }
  return { state: s, events, score: game.score(s) };
}

const q = (list: number[], p: number) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))]!;
if (import.meta.main) {
  const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
  const level = (opt("level") ?? "normal") as Level;
  const deals = Number(opt("deals") ?? 40);
  for (const rev of opt("rev") ? [Number(opt("rev"))] : [CROSS_REV_CARGO, CROSS_REV_TIMETABLE])
    for (const reads of rev === CROSS_REV_CARGO ? [false] : [false, true])
      for (const skill of ALL_LEVELS) {
        const runs = Array.from({ length: deals }, (_, i) => playCargo((rev === CROSS_REV_CARGO ? crossCargoDealSeed : crossTimetableDealSeed)(level, roomSeed(i)), level, rev, skill, reads));
        const scores = runs.map((r) => r.score);
        const mean = (f: (s: CrossState) => number) => (runs.reduce((a, r) => a + f(r.state), 0) / runs.length).toFixed(1);
        console.log(`${rev} ${level} ${reads ? "read  " : "ignore"} ${skill.padEnd(8)} median ${q(scores, 0.5)} (${q(scores, 0.1)}–${q(scores, 0.9)}) docked ${mean((s) => s.crossings)} median ${q(runs.map((r) => r.state.crossings), 0.5)} open ${mean((s) => s.cargo!.open ?? 0)} clean ${mean((s) => s.clean)} speed ${mean((s) => cargoScore(s).features["speed"] ?? 0)} s ${mean((s) => s.tick / 60)} at 200 ${Math.round((100 * scores.filter((x) => x === 200).length) / deals)} %`);
      }
}
