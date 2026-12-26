/**
 * Round Trip on its agreed rules (roundTripRev 2, 22 Dec 2026; docs/gameplay/games/roundtrip.md): a closed loop can be
 * taken back until Finish, the time that counts is the last close, crossing legs are only pointed out, and Hard's towns
 * stand in competing clusters. The map, the tolls, the exact solver and the length and speed points are roundTrip.ts's.
 */
import {
  ROUND_TRIP_FULL_BY_MS,
  ROUND_TRIP_LENGTH_MAX,
  ROUND_TRIP_LEVEL_RULES,
  ROUND_TRIP_OPEN_MAX,
  ROUND_TRIP_SPEED_MAX,
  ROUND_TRIP_TOLL_KM,
  ROUND_TRIP_ZERO_OVER,
  RT_MAP_H,
  RT_MAP_W,
  RT_UNIT,
  dealRoundTrip,
  decodeRoundTrip,
  heldKarp,
  legDistanceKm,
  loopLengthKm,
  replayRoundTrip,
  riverCrossings,
  roundTripCosts,
  type RoundTripEvent,
  type RoundTripLevel,
  type RoundTripPuzzleData,
  type RoundTripReplay,
  type RoundTripTown,
} from "../roundTrip";
import type { PuzzleInstructions } from "../instructions";
import { scoreList } from "../scoreList";
import { saltSeed, seededRng } from "../seededRng";
import { STANDARD_FINISH } from "../standard/shape";

export const ROUND_TRIP_REV_AGREED = 2;

/**
 * Trial values, for Joe's tuning. Towns, clocks and the toll are ROUND_TRIP_LEVEL_RULES and ROUND_TRIP_TOLL_KM; the
 * 25 speed (full by 30 s), 25 length (0 at 10 % over) and 120 open points are roundTrip.ts's, all unchanged.
 */
export const ROUND_TRIP_AGREED = {
  /** Hard's clusters: towns in each, the least distance between two centres, and how far a town strays from its own (km). */
  hardClusters: [4, 4, 3, 3],
  hardCentreGapKm: 48,
  hardSpreadKm: 18,
  /** Hard: always going to the nearest town next must cost at least this share over the best loop. */
  hardNearestOver: 0.05,
} as const;

export function usesRoundTripAgreed(p: { type?: string; roundTripRev?: number } | null | undefined): boolean {
  return p?.type === "roundtrip" && (p.roundTripRev ?? 1) >= ROUND_TRIP_REV_AGREED;
}

export interface RoundTripAgreedReplay extends RoundTripReplay {
  /** Finish was pressed on a closed loop. */
  finished: boolean;
  /** Times a closed loop was opened again. */
  reopened: number;
}

/** The loop as the server sees it: Undo and Clear open a closed loop again until Finish; `closedAt` is the last close. */
export function replayRoundTripAgreed(p: Pick<RoundTripPuzzleData, "towns">, events: readonly RoundTripEvent[]): RoundTripAgreedReplay {
  const n = p.towns.length;
  const r: RoundTripAgreedReplay = { order: [0], closed: false, closedAt: null, ignored: 0, undos: 0, clears: 0, finished: false, reopened: 0 };
  for (const e of events) {
    if (r.finished) {
      r.ignored++;
    } else if (e.k === "finish") {
      if (r.closed) r.finished = true;
      else r.ignored++;
    } else if (e.k === "undo") {
      if (r.closed) r.reopened++;
      else if (r.order.length > 1) r.order = r.order.slice(0, -1);
      r.closed = false;
      r.closedAt = null;
      r.undos++;
    } else if (e.k === "clear") {
      if (r.closed) r.reopened++;
      r.order = [0];
      r.closed = false;
      r.closedAt = null;
      r.clears++;
    } else if (r.closed) {
      r.ignored++;
    } else if (e.town === 0 && r.order.length === n && n > 1) {
      r.closed = true;
      r.closedAt = e.t;
    } else if (Number.isInteger(e.town) && e.town > 0 && e.town < n && !r.order.includes(e.town)) {
      r.order = [...r.order, e.town];
    } else r.ignored++;
  }
  return r;
}

/** A log replayed by its puzzle's own rules (either stamp), for the stage and the reveal. */
export function roundTripReplayOf(p: RoundTripPuzzleData, events: readonly RoundTripEvent[]): RoundTripReplay & Partial<RoundTripAgreedReplay> {
  return usesRoundTripAgreed(p) ? replayRoundTripAgreed(p, events) : replayRoundTrip(p, events);
}
export function roundTripEventsOf(p: RoundTripPuzzleData, answer: string): RoundTripEvent[] {
  return decodeRoundTrip(answer, p.timeLimitMs, usesRoundTripAgreed(p)).events;
}

/** A leg from a town to the pen (map units), km, with the toll for every crossing on the way. */
export function penLegCostKm(p: RoundTripPuzzleData, from: number, pen: RoundTripTown): number {
  const a = p.towns[from]!;
  const to = { x: Math.round(pen.x), y: Math.round(pen.y) };
  return legDistanceKm(a, to) + (p.river && p.tollKm ? riverCrossings(p.river, a, to) * p.tollKm : 0);
}

/** Always the nearest town next, by cost: the loop a player draws without thinking about the way home. */
export function nearestTownLoop(C: readonly (readonly number[])[]): number[] {
  const order = [0];
  while (order.length < C.length) {
    const at = order[order.length - 1]!;
    let next = -1;
    for (let i = 1; i < C.length; i++) if (!order.includes(i) && (next < 0 || C[at]![i]! < C[at]![next]!)) next = i;
    order.push(next);
  }
  return order;
}

function hardMap(seed: number): RoundTripPuzzleData {
  const rule = ROUND_TRIP_LEVEL_RULES.hard;
  const A = ROUND_TRIP_AGREED;
  const rng = seededRng(saltSeed(seed, "roundtrip:hard:agreed"));
  const edge = 80;
  const spread = A.hardSpreadKm * RT_UNIT;
  const far = (a: RoundTripTown, b: RoundTripTown, units: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= units * units;
  for (let attempt = 0; attempt < 2000; attempt++) {
    const centres: RoundTripTown[] = [];
    for (let k = 0; k < 200 && centres.length < A.hardClusters.length; k++) {
      const c = { x: rng.int(edge + 60, RT_MAP_W - edge - 60), y: rng.int(edge + 60, RT_MAP_H - edge - 60) };
      if (centres.every((o) => far(o, c, A.hardCentreGapKm * RT_UNIT))) centres.push(c);
    }
    if (centres.length < A.hardClusters.length) continue;
    const towns: RoundTripTown[] = [];
    centres.forEach((c, k) => {
      const until = towns.length + A.hardClusters[k]!;
      for (let tries = 0; tries < 400 && towns.length < until; tries++) {
        const t = { x: rng.int(Math.max(edge, c.x - spread), Math.min(RT_MAP_W - edge, c.x + spread)), y: rng.int(Math.max(edge, c.y - spread), Math.min(RT_MAP_H - edge, c.y + spread)) };
        if (!far(c, t, spread) && towns.every((o) => far(o, t, rule.gapKm * RT_UNIT))) towns.push(t);
      }
    });
    if (towns.length !== rule.towns) continue;
    // Start is any of them.
    const s = rng.int(0, towns.length - 1);
    [towns[0], towns[s]] = [towns[s]!, towns[0]!];
    const base: RoundTripPuzzleData = { type: "roundtrip", roundTripRev: ROUND_TRIP_REV_AGREED, level: "hard", timeLimitMs: rule.timeMs, towns, bestKm: 0 };
    const C = roundTripCosts(base);
    const best = heldKarp(C);
    if (loopLengthKm(C, nearestTownLoop(C)) < best.len * (1 + A.hardNearestOver)) continue;
    return { ...base, bestKm: best.len, solution: best.tour };
  }
  throw new Error(`roundtrip: no agreed hard map for seed ${seed}`);
}

/** The room's map: Hard in clusters; every other level the map it always was. */
export function dealRoundTripAgreed(seed: number, level: RoundTripLevel = "normal"): RoundTripPuzzleData {
  return level === "hard" ? hardMap(seed) : { ...dealRoundTrip(seed, level), roundTripRev: ROUND_TRIP_REV_AGREED };
}

export function roundTripAgreedInstructions(): PuzzleInstructions {
  const L = ROUND_TRIP_LEVEL_RULES;
  const s = (l: RoundTripLevel) => `${L[l].timeMs / 1000} s`;
  return {
    goal: "Draw one loop through every town, as short as you can.",
    how: [
      { action: "Drag from Start", detail: "through every town and back to Start." },
      { action: "The pen rides above your thumb;", detail: "a town joins when the pen reaches it." },
      { action: "Loop closed?", detail: "Press Finish, or Undo and find a shorter one." },
      { action: "Return", detail: "is what closing the loop from here would add, tolls included; the dashed line shows it.", helpOnly: true },
      { action: "Undo and Clear", detail: "are free while the loop is open. On a closed loop, press twice to open it again; the speed bonus then counts from your next close.", helpOnly: true },
      { action: "A red ring", detail: "shows where two legs cross. It is a hint to look again, never a rule.", helpOnly: true },
      { action: "Trust the km on each leg:", detail: "the map is stretched to fill the screen, so lines can look longer or shorter than they are.", helpOnly: true },
      { action: "Lift and carry on", detail: "from the open end whenever you like. If time runs out, a closed loop counts as it stands.", helpOnly: true },
      {
        action: "Levels:",
        detail: `Easy is ${L.easy.towns} towns in ${s("easy")}; Normal ${L.normal.towns} in ${s("normal")}; Hard ${L.hard.towns} in clusters, ${s("hard")}; Expert ${L.expert.towns} and a river, ${s("expert")}: every crossing costs ${ROUND_TRIP_TOLL_KM} km, but the marked ferry route crosses once for free.`,
        helpOnly: true,
      },
    ],
    score: scoreList(
      [
        { label: "Loop closed", how: "every town joined and back to Start", max: STANDARD_FINISH },
        { label: "Length", how: `all of it only for the best loop, falling to none at ${ROUND_TRIP_ZERO_OVER * 100}% over`, max: ROUND_TRIP_LENGTH_MAX },
        { label: "Speed", how: `all of it if your last close is by ${ROUND_TRIP_FULL_BY_MS / 1000} s, none at the buzzer`, max: ROUND_TRIP_SPEED_MAX },
      ],
      { penalties: [`Not closed: up to ${ROUND_TRIP_OPEN_MAX} by the share of legs drawn`], total: "{max}" as unknown as number },
    ),
  };
}
