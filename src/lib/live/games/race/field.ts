/**
 * A race as a room's shared field (../../crowd/game.ts): up to 16 lanes, each the game's own solo run on one course (solo.ts).
 * Nobody can touch anybody (`apart`), so everybody's presses are shown as soon as they are in, and each lane is exactly the run
 * its player would have had alone: `raceRun` gives it back as a solo log, and the app grades that.
 *
 * Sent and stored, a lane leaves out the course (`shared`), which every copy builds from the seed. The steps of the last two
 * seconds are remembered, because a phone plays its guess again on every message: what hasn't changed costs nothing.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { CROWD_SEATS, type CrowdGame, type CrowdMove, type CrowdSetup } from "../../crowd/game";
import { RACE_MARKS, type RaceCourse, type RacePress, type RaceSolo } from "./solo";

/** Somebody new may still join this long after GO (trial). Their clock is everybody's: they start where a run nobody has touched is by then. */
export const RACE_ENTER_AFTER_GO = 5 * TICKS_PER_SECOND;
/** The settling delay: half a second forgives nearly any line, and as nobody waits to see a rival's press it costs nothing. */
export const RACE_DELAY_TICKS = 30;
/** The longest log a solo grade reads (engine.ts MAX_INPUT_EVENTS). */
const LOG_MAX = 6_000;

export interface RaceLane {
  /** Their player is in the race; 0 once they have gone (the run goes on with its hands off). */
  here: 0 | 1;
  /** The run, without its `shared` parts. */
  run: { tick: number };
  /** The time at each mark, and at the line once home (`home`), in thousandths of a second from GO, penalties so far included. */
  splits: number[];
  home: number;
}

export interface RaceField {
  tick: number;
  seed: number;
  level: CrowdSetup["level"];
  deal: number[];
  lanes: (RaceLane | null)[];
}

type AnyRun = { tick: number };
type AnyCourse = RaceCourse<AnyRun>;

/** How many ticks of steps are remembered: more than a phone's guess ever runs ahead of what is settled. */
const KEPT = 128;
interface Step {
  lane: RaceLane;
  input: ArcadeInputEvent | null;
  out: RaceLane;
}
const sameInput = (a: ArcadeInputEvent | null, b: ArcadeInputEvent | null): boolean => a === b || (!!a && !!b && a.k === b.k && a.a === b.a && a.b === b.b && a.c === b.c && a.d === b.d);

/** A race's course, and the runs on it put together again. One per (game, seed, level, deal), kept while it is used. */
export class RaceTrack {
  readonly start: AnyRun;
  private readonly fixed: Record<string, unknown> = {};
  private readonly whole = new WeakMap<AnyRun, AnyRun>();
  /** By tick: never a chain from lane to lane, which would keep a whole race in memory. */
  private readonly steps: { tick: number; of: Step[] }[] = Array.from({ length: KEPT }, () => ({ tick: -1, of: [] }));
  /** The runs nobody has touched, by tick, for whoever joins late. */
  private readonly idle: RaceLane[] = [];

  constructor(
    readonly solo: RaceSolo,
    readonly course: AnyCourse,
  ) {
    this.start = course.init();
    for (const key of course.shared) this.fixed[key] = (this.start as unknown as Record<string, unknown>)[key];
  }

  /** The solo state of a lane's run, the course in it: the same object each time it is asked for. */
  full<S extends AnyRun = AnyRun>(run: AnyRun): S {
    let out = this.whole.get(run);
    if (!out) this.whole.set(run, (out = { ...run, ...this.fixed }));
    return out as S;
  }

  private slim(state: AnyRun): AnyRun {
    // Left undefined, not left out: JSON sends neither, and a plain copy is many times quicker than a picked one.
    const run = { ...state };
    for (const key of this.course.shared) (run as Record<string, unknown>)[key] = undefined;
    this.whole.set(run, state);
    return run;
  }

  /** Nobody has pressed anything by tick `tick`. */
  untouched(tick: number): RaceLane {
    if (!this.idle.length) this.idle.push({ here: 1, run: this.slim(this.start), splits: [], home: 0 });
    while (this.idle.length <= tick) this.idle.push(this.step(this.idle[this.idle.length - 1]!, null));
    return this.idle[tick]!;
  }

  /** One tick of a lane. */
  step(lane: RaceLane, input: ArcadeInputEvent | null): RaceLane {
    const { tick } = lane.run;
    const slot = this.steps[tick % KEPT]!;
    if (slot.tick !== tick) {
      slot.tick = tick;
      slot.of = [];
    }
    for (const known of slot.of) if (known.lane === lane && sameInput(known.input, input)) return known.out;
    const { course } = this;
    const before = this.full(lane.run);
    if (course.over(before)) return lane;
    const after = course.step(before, input);
    const was = course.far(before);
    // Once home a run's place may be held at the line: how far it would have gone says when it crossed.
    const now = course.home(after) ? Math.max(course.length, course.far(after), was + course.pace(after)) : Math.min(course.length - 1, course.far(after));
    const splits = [...lane.splits];
    for (const mark of RACE_MARKS.slice(splits.length)) {
      const at = Math.floor((course.length * mark) / 8);
      if (now < at) break;
      splits.push(this.timeAt(after, was, now, at));
    }
    const home = course.home(after) ? this.timeAt(after, was, now, course.length) : 0;
    const out: RaceLane = { here: lane.here, run: this.slim(after), splits, home };
    slot.of.push({ lane, input, out });
    return out;
  }

  /** The moment of a tick a run passed `line`, on the race's clock. */
  private timeAt(after: AnyRun, was: number, now: number, line: number): number {
    const share = now > was ? Math.max(1, Math.min(1_000, Math.ceil(((line - was) * 1_000) / (now - was)))) : 1_000;
    const ticks = after.tick - 1 - this.solo.go + (this.course.late?.ticks(after) ?? 0);
    return Math.max(1, Math.floor((ticks * 1_000 + share) / TICKS_PER_SECOND));
  }

  over(lane: RaceLane): boolean {
    return this.course.over(this.full(lane.run));
  }

  /** How far a lane counts as being, its penalties taken off at the course's own average pace: for places before the line. */
  reach(lane: RaceLane): number {
    const s = this.full(lane.run);
    const far = Math.max(0, Math.min(this.course.length, this.course.far(s)));
    const { late } = this.course;
    return late ? far - late.ticks(s) * late.far : far;
  }
}

const tracks = new Map<string, RaceTrack>();
const trackOfDeal = new WeakMap<readonly number[], RaceTrack>();

export function raceTrack(solo: RaceSolo, { seed, level, deal }: Pick<RaceField, "seed" | "level" | "deal">): RaceTrack {
  const held = trackOfDeal.get(deal);
  if (held && held.solo === solo) return held;
  const key = [solo.id, solo.rev, seed, level, ...deal].join("|");
  let track = tracks.get(key);
  if (!track) {
    track = new RaceTrack(solo, solo.course(seed, level, deal) as AnyCourse);
    if (tracks.size > 3) tracks.delete(tracks.keys().next().value!);
    tracks.set(key, track);
  }
  trackOfDeal.set(deal, track);
  return track;
}

/** Home first, by time; then the rest, by how far they got. Level shares the place. */
export function racePlaces(track: RaceTrack, lanes: readonly (RaceLane | null)[]): number[] {
  const rank = lanes.map((lane) => (!lane ? null : lane.home ? ([1, -lane.home] as const) : ([0, track.reach(lane)] as const)));
  const ahead = (a: readonly [number, number], b: readonly [number, number]): boolean => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  return rank.map((mine) => (mine ? 1 + rank.filter((other) => other && ahead(other, mine)).length : 0));
}

/** Every number in a run, in the order it holds them: what two copies of a race compare. */
function mix(sum: number, value: unknown): number {
  if (typeof value === "number") return Math.imul(Math.imul(sum ^ (value | 0), 0x01000193) ^ Math.trunc(value / 0x1_0000_0000), 0x01000193);
  let out = sum;
  if (value && typeof value === "object") for (const key in value) out = mix(out, (value as Record<string, unknown>)[key]);
  return out;
}
/** A run never changes once made, so its numbers are added up once. */
const sums = new WeakMap<RaceLane, number>();
function laneSum(lane: RaceLane): number {
  let sum = sums.get(lane);
  if (sum === undefined) sums.set(lane, (sum = mix(0x811c9dc5 | 0, lane)));
  return sum;
}

/** A game's race, for the crowd framework. */
export function raceGame(solo: RaceSolo): CrowdGame<RaceField> {
  const step: CrowdGame<RaceField>["step"] = (prev, { inputs, enter, leave }) => {
    const track = raceTrack(solo, prev);
    const tick = prev.tick + 1;
    const lanes = prev.lanes.map((lane, seat) => {
      const comes = enter.includes(seat);
      let now = lane ?? (comes ? track.untouched(prev.tick) : null);
      if (!now) return null;
      const goes = leave.includes(seat);
      const here = comes ? 1 : goes ? 0 : now.here;
      if (here !== now.here) now = { ...now, here };
      const let_go = goes ? track.course.letGo(track.full(now.run)) : null;
      return track.step(now, let_go ? { t: tick, ...let_go } : (inputs[seat] ?? null));
    });
    return { ...prev, tick, lanes };
  };
  const isOver = (s: RaceField): boolean => {
    if (s.tick >= solo.runTicks) return true;
    if (s.tick <= solo.go) return false;
    const track = raceTrack(solo, s);
    return s.lanes.some(Boolean) && s.lanes.every((lane) => !lane || lane.here === 0 || track.over(lane));
  };
  return {
    id: solo.id,
    rev: solo.rev,
    runTicks: solo.runTicks,
    enterTicks: solo.go + RACE_ENTER_AFTER_GO,
    delayTicks: RACE_DELAY_TICKS,
    late: solo.late,
    inputRanges: solo.inputRanges,
    logMax: LOG_MAX,
    apart: true,
    init: (seed, { level, deal }) => ({ tick: 0, seed, level, deal, lanes: Array.from({ length: CROWD_SEATS }, () => null) }),
    step,
    isOver,
    standing: (s) => {
      const track = raceTrack(solo, s);
      // What a race counts in is the share of the course done, per cent: the app's own grade gives the points.
      return { points: s.lanes.map((lane) => (!lane ? 0 : lane.home ? 100 : Math.max(0, Math.min(99, Math.floor((track.course.far(track.full(lane.run)) * 100) / track.course.length))))), places: racePlaces(track, s.lanes) };
    },
    marks: (s) => s.lanes.map((lane) => (!lane ? -1 : lane.home)),
    won: (s) => s.lanes.some((lane) => !!lane?.home),
    sums: (s) => [s.tick, ...s.lanes.map((lane) => (lane ? laneSum(lane) : -1))],
  };
}

export interface RaceRun {
  /** The run as the solo game would have logged it: what was pressed, and the hands let go each time the player went. */
  events: ArcadeInputEvent[];
  state: AnyRun;
  endTick: number;
  lane: RaceLane;
}

/** One seat's run out of a race's record, as a solo run from tick 1. Null for a seat that never came. */
export function raceRun(solo: RaceSolo, { seed, level, deal }: Pick<RaceField, "seed" | "level" | "deal">, moves: readonly CrowdMove[], log: readonly ArcadeInputEvent[], seat: number, endTick: number, seen?: (state: AnyRun) => void): RaceRun | null {
  const track = raceTrack(solo, { seed, level, deal });
  const mine = moves.filter(([, s]) => s === seat);
  if (!mine.length) return null;
  const byTick = new Map(log.map((e) => [e.t, e]));
  const gone = new Set(mine.filter(([, , here]) => here === 0).map(([t]) => t));
  const events: ArcadeInputEvent[] = [];
  let lane = track.untouched(0);
  seen?.(track.full(lane.run));
  while (lane.run.tick < endTick && !track.over(lane)) {
    const t = lane.run.tick + 1;
    const off: RacePress | null = gone.has(t) ? track.course.letGo(track.full(lane.run)) : null;
    const input = off ? { t, ...off } : (byTick.get(t) ?? null);
    if (input) events.push(input);
    lane = track.step(lane, input);
    seen?.(track.full(lane.run));
  }
  return { events, state: track.full(lane.run), endTick: lane.run.tick, lane };
}
