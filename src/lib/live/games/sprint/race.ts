/**
 * Hundred Metres for a whole room (docs/live/server-plan.md section 12): 3 to 16 runners on one track, one gun, everybody
 * on every screen. Nobody can touch anybody, so it is the simplest real game to prove a shared field with.
 *
 * It is the same race, not a new one. Each runner is walked by the solo game's own rules (`replaySprint` in
 * src/lib/duel/sprint.ts, sprintRev 2 and 3), a step of its 10 ms grid at a time instead of the whole log at once, because the
 * live race is asked for 60 pictures a second. The solo file isn't changed, and live-sprint-check proves the two walk every
 * log alike. So each runner's log is an ordinary Hundred Metres answer (`sprintAnswer`), and the app grades it as one.
 *
 * An input says which side or swipe (`k`) and how many ms into its tick it came (`a`): a 60th of a second is too coarse for
 * a rhythm. The ms never leave the tick, so a phone can't use them to go back in time.
 */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  SPRINT_AIR_MS, SPRINT_DIP_ZONE_MM, SPRINT_DISTANCE_MM, SPRINT_FRESH_TARGET, SPRINT_JUMP_MISS_KEEP, SPRINT_KNOCK_KEEP, SPRINT_LOG_MAX, SPRINT_MASH_MS, SPRINT_RHYTHM_MAX_MS, SPRINT_STALL_DECAY, SPRINT_STALL_MS,
  SPRINT_STEP_GAIN, SPRINT_STUMBLE_KEEP, SPRINT_STUMBLE_MS, SPRINT_TICK_MS, encodeSprintLog, sprintDipSaving, sprintStepTarget, type SprintInputKind, type SprintPuzzleData,
} from "@/lib/duel/sprint";
import { CROWD_SEATS, type CrowdGame, type CrowdSetup } from "../../crowd/game";

export const SPRINT_LIVE = {
  /** The race's own clock. The deal supplies GO (3 s on revision 2, 850 ms on revision 3). */
  seconds: 25,
  /** The live protocol admits lanes through the original 8 s mark, five seconds after revision 2's GO. No entrant gets a new clock. */
  enterAfterGoMs: 5_000,
  /** The settling delay. Nobody's race touches anybody else's, so it can be long: half a second forgives nearly any line. */
  delayTicks: 30,
};

/** One runner. Times are ms on the race clock; 0 or -1 as in the solo walk. */
export interface Runner {
  /** 1 while the seat is in the field; 0 once it has left (the runner slows to a stop). */
  here: number;
  pos100: number;
  v: number;
  side: number;
  stepT: number;
  gap: number;
  ground: number;
  air: number;
  /** The last stumble or bad dip. */
  fell: number;
  /** Per hurdle: 0 to come, 1 cleared, 2 knocked. */
  hurdles: number[];
  dipped: number;
  saved: number;
  stumbles: number;
  mistimed: number;
  knocks: number;
  badDips: number;
  /** The race time, ms from GO; 0 until they cross the line. */
  time: number;
  /** Presses waiting for their step of the grid: kind, ms, kind, ms… */
  queue: number[];
}

export interface RaceState {
  tick: number;
  /** The grid's next step, ms. */
  t: number;
  goMs: number;
  /** The most and the least a jump may be ahead of a hurdle, mm, and how uneven a rhythm may be, per cent. */
  far: number;
  near: number;
  tol: number;
  hurdles: number[];
  /** By seat; null for a lane nobody has taken. */
  lanes: (Runner | null)[];
}

const KINDS: readonly SprintInputKind[] = ["L", "R", "J", "D"];
const LIMIT_MS = SPRINT_LIVE.seconds * 1000;
const GOAL = SPRINT_DISTANCE_MM * 100;
/** The race clock at the end of a tick, ms. */
const msAt = (tick: number): number => Math.floor((tick * 1000) / 60);

/** The dealt race as the ticket carries it (`CrowdSetup.deal`), and the setup it makes. */
export function sprintDeal(puzzle: SprintPuzzleData): number[] {
  return [puzzle.goMs, puzzle.zoneFarMm, puzzle.zoneNearMm, puzzle.rhythmTolPct, ...puzzle.hurdles];
}

/** An input for `CrowdPhone.input`, from the match's tick at this moment with its fraction (`phone.time(now)`). */
export function sprintPress(kind: SprintInputKind, time: number): [number, number[]] {
  const ms = Math.floor((time * 1000) / 60);
  return [KINDS.indexOf(kind) + 1, [Math.max(0, Math.min(16, ms - msAt(Math.floor(time)) - 1))]];
}

/** The race-clock ms of a logged input: inside its own tick, whatever it says. */
const pressMs = (e: ArcadeInputEvent): number => Math.min(msAt(e.t), msAt(e.t - 1) + 1 + e.a);

/** A runner's log as the solo game's answer, which the app grades as any other Hundred Metres. */
export function sprintAnswer(log: readonly ArcadeInputEvent[]): string {
  return encodeSprintLog(log.map((e) => ({ k: KINDS[e.k - 1]!, t: pressMs(e) })));
}

function init(_seed: number, { deal }: CrowdSetup): RaceState {
  const [goMs = 3_000, far = 0, near = 0, tol = 0, ...hurdles] = deal;
  return { tick: 0, t: goMs, goMs, far, near, tol, hurdles, lanes: Array.from({ length: CROWD_SEATS }, () => null) };
}

const newRunner = (s: RaceState): Runner => ({
  here: 1, pos100: 0, v: 0, side: 0, stepT: -1, gap: -1, ground: s.goMs, air: 0, fell: -1_000_000, hurdles: s.hurdles.map(() => 0), dipped: 0, saved: 0, stumbles: 0, mistimed: 0, knocks: 0, badDips: 0, time: 0, queue: [],
});

/** The next step may be either thumb, its gap judged against nothing. */
const freshStart = (r: Runner): void => void Object.assign(r, { side: 0, stepT: -1, gap: -1 });

function fall(r: Runner, t: number): void {
  r.fell = t;
  r.v = Math.floor((r.v * SPRINT_STUMBLE_KEEP) / 100);
  freshStart(r);
}

/** One press at `t`, as `replaySprint`'s applyInput. */
function press(s: RaceState, r: Runner, kind: number, t: number): void {
  if (r.time || t < r.air || (t < r.fell + SPRINT_STUMBLE_MS && kind !== 3)) return;
  const pos = Math.floor(r.pos100 / 100);
  if (kind === 4) {
    const left = SPRINT_DISTANCE_MM - pos;
    const first = !r.dipped;
    r.dipped = 1;
    if (first && left <= SPRINT_DIP_ZONE_MM) r.saved = sprintDipSaving(left);
    else {
      r.badDips++;
      fall(r, t);
    }
    return;
  }
  if (kind === 3) {
    const k = s.hurdles.findIndex((h, j) => r.hurdles[j] === 0 && pos >= h - s.far && pos <= h - s.near);
    r.air = r.ground = t + SPRINT_AIR_MS;
    if (k >= 0) r.hurdles[k] = 1;
    else {
      r.mistimed++;
      r.v = Math.floor((r.v * SPRINT_JUMP_MISS_KEEP) / 100);
    }
    return freshStart(r);
  }
  const gap = r.stepT >= 0 ? t - r.stepT : -1;
  const uneven = gap >= 0 && r.gap >= 0 && gap <= SPRINT_RHYTHM_MAX_MS && Math.abs(gap - r.gap) * 100 > s.tol * r.gap;
  if (r.side === kind || (gap >= 0 && gap < SPRINT_MASH_MS) || uneven) {
    r.stumbles++;
    return fall(r, t);
  }
  const target = gap >= 0 ? sprintStepTarget(gap) : Math.max(r.v, SPRINT_FRESH_TARGET);
  r.v = Math.max(0, r.v + Math.trunc(((target - r.v) * SPRINT_STEP_GAIN) / 100));
  r.side = kind;
  r.gap = gap >= 0 && gap <= SPRINT_RHYTHM_MAX_MS ? gap : -1;
  r.stepT = t;
}

/** One 10 ms step of the grid for one runner, as `replaySprint`'s loop. */
function stride(s: RaceState, r: Runner, t: number): void {
  while (r.queue.length && r.queue[1]! < t + SPRINT_TICK_MS) press(s, r, ...(r.queue.splice(0, 2) as [number, number]));
  if (r.time) return;
  if (t >= r.air && t - Math.max(r.stepT, r.ground, r.fell) > SPRINT_STALL_MS) r.v -= Math.ceil((r.v * SPRINT_STALL_DECAY) / 100);
  const before = r.pos100;
  // The speed before any hurdle is knocked is the one the line is crossed at.
  const v = r.v;
  r.pos100 += v;
  s.hurdles.forEach((h, k) => {
    if (r.hurdles[k] !== 0 || before >= h * 100 || r.pos100 < h * 100) return;
    r.hurdles[k] = 2;
    r.knocks++;
    r.v = Math.floor((r.v * SPRINT_KNOCK_KEEP) / 100);
    if (t >= r.air) {
      freshStart(r);
      r.ground = t;
    }
  });
  if (r.pos100 >= GOAL) {
    r.time = t - s.goMs + Math.ceil(((GOAL - before) * SPRINT_TICK_MS) / v) - r.saved;
    r.pos100 = GOAL;
  }
}

function step(prev: RaceState, { inputs, enter, leave }: { inputs: readonly (ArcadeInputEvent | null)[]; enter: readonly number[]; leave: readonly number[] }): RaceState {
  const s: RaceState = { ...prev, tick: prev.tick + 1, lanes: prev.lanes.map((r) => r && { ...r, hurdles: [...r.hurdles], queue: [...r.queue] }) };
  for (const seat of enter) s.lanes[seat] = { ...(s.lanes[seat] ?? newRunner(s)), here: 1 };
  for (const seat of leave) if (s.lanes[seat]) s.lanes[seat].here = 0;
  inputs.forEach((e, seat) => {
    const r = s.lanes[seat];
    // A press before GO does nothing.
    if (e && r && pressMs(e) >= s.goMs) r.queue.push(e.k, pressMs(e));
  });
  const until = Math.min(LIMIT_MS, msAt(s.tick));
  for (; s.t + SPRINT_TICK_MS <= until; s.t += SPRINT_TICK_MS) for (const r of s.lanes) if (r) stride(s, r, s.t);
  return s;
}

/** Home first, by time; then the rest, by how far they got. Level shares the place. */
function standing(s: RaceState): { points: number[]; places: number[] } {
  const rank = s.lanes.map((r) => (!r ? -1 : r.time ? GOAL + LIMIT_MS - r.time : Math.min(r.pos100, GOAL - 1)));
  return {
    points: s.lanes.map((r) => (r ? Math.floor(r.pos100 / 100_000) : 0)),
    places: rank.map((mine) => (mine < 0 ? 0 : 1 + rank.filter((other) => other > mine).length)),
  };
}

export const sprintLiveGame: CrowdGame<RaceState> = {
  id: "sprintlive",
  rev: 1,
  runTicks: SPRINT_LIVE.seconds * 60,
  enterTicks: Math.floor(((3_000 + SPRINT_LIVE.enterAfterGoMs) * 60) / 1000),
  delayTicks: SPRINT_LIVE.delayTicks,
  late: "queue",
  // The grader reads this many presses (forty a second, all race), so the race plays no more either.
  logMax: SPRINT_LOG_MAX,
  // Lanes: nobody can touch anybody, so there is nothing to learn from a rival's press.
  apart: true,
  inputRanges: [1, 2, 3, 4].map((k) => ({ k, a: [0, 16], b: [0, 0], c: [0, 0], d: [0, 0] })),
  init,
  step,
  // Everybody is home, or has left and come to a stop. Until then the clock decides.
  isOver: (s) => s.tick >= SPRINT_LIVE.seconds * 60 || (s.tick > 0 && s.t > s.goMs && s.lanes.some(Boolean) && s.lanes.every((r) => !r || r.time > 0 || (r.here === 0 && r.v === 0))),
  standing,
  marks: (s) => s.lanes.map((r) => (!r ? -1 : r.time ? r.time : 0)),
  won: (s) => s.lanes.some((r) => !!r?.time),
  sums: (s) => [s.tick, s.t, ...s.lanes.flatMap((r) => (r ? [r.here, r.pos100, r.v, r.side, r.stepT, r.gap, r.ground, r.air, r.fell, ...r.hurdles, r.dipped, r.saved, r.stumbles, r.mistimed, r.knocks, r.badDips, r.time, ...r.queue] : [-1]))],
};
