import {
  racingGameFor,
  racingGoTick,
  racingPushReady,
  racingSegAt,
  racingTrackOf,
  RACING_INPUT_PUSH,
  RACING_INPUT_STICK,
  RACING_LAP_SEGS,
  RACING_SEG,
  type RacingState,
} from "../../../src/lib/arcade/racing";
import { RACING_STICK_R, RACING_V2_STEER_R } from "../../../src/lib/arcade/racing.renderer";
import { ORACLE_TUNING, racingDriverInput, racingSpeedProfile, racingV2StickFor, racingV6Line } from "../../racing-oracle";
import type { Driver, Play, Pt } from "../lib";

/** Where the thumb rests: the stick's middle. */
const REST: Pt = [195, 706];
const PUSH = "button[data-racing-push]";
const LIGHTS_OUT = racingGoTick(6);
type Stick = readonly [number, number];
/** The thumb for a stick value (steer over a longer throw than the pedals). */
const thumb = ([a, b]: Stick): Pt => [REST[0] + (a * RACING_V2_STEER_R) / 100, REST[1] - (b * RACING_STICK_R) / 100];
const game = racingGameFor(6, null);
export const seg = (s: RacingState) => s.s / RACING_SEG;

export interface Drive {
  /** The tick the plan starts at. */
  from: number;
  /** What the thumb does, by the tick it lands on: a place, or down and up, the tap on the button and its lift. */
  at: Map<number, Stick | "down" | "up" | "push" | "lift">;
  /** The state after each tick. */
  states: RacingState[];
}
/**
 * A lap and a bit driven as a careful thumb would: the proof's own driver, its stick moved every third tick at a hand's pace.
 * `flat`: from this lap place on, no lifting for the corner. `push`: taps the button this far into the pit straight.
 */
export function drive(start: RacingState, opts: { ticks: number; flat?: number; push?: boolean; held?: Stick | null }): Drive {
  let s = start;
  const track = racingTrackOf(s);
  const profile = racingSpeedProfile(track, 0.93, 0.8);
  const at: Drive["at"] = new Map();
  const states = [s];
  let held: Stick | null = opts.held ?? null;
  let up = 0;
  let pushed = 0;
  while (s.tick < start.tick + opts.ticks) {
    const t = s.tick + 1;
    let ev: { t: number; k: number; a: number; b: number; c: number; d: number } | null = null;
    const stick = (v: Stick) => {
      held = v;
      ev = { t, k: RACING_INPUT_STICK, a: v[0], b: v[1], c: 0, d: 0 };
    };
    if (!held && t === (up ? up + 34 : LIGHTS_OUT + 2)) {
      at.set(t, "down");
      stick([0, 0]);
      up = 0;
    } else if (held && opts.push && !pushed && racingPushReady(s) && s.s > (RACING_LAP_SEGS + 12) * RACING_SEG) {
      at.set(t, "up");
      stick([0, 0]);
      held = null;
      up = t;
      pushed = t + 14;
    } else if (t === pushed) {
      at.set(t, "push");
      ev = { t, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 };
    } else if (pushed && t === pushed + 7) {
      at.set(t, "lift");
    } else if (held && t % 3 === 0) {
      const ctl = racingDriverInput(s, profile, { ...ORACLE_TUNING, gain: 0.06, look: 2, line: racingV6Line(s, { lane: true, pushFrom: null }) });
      const flat = opts.flat !== undefined && seg(s) >= opts.flat && racingSegAt(s.s) < opts.flat + 200;
      const near = (from: number, to: number, by: number) => from + Math.max(-by, Math.min(by, to - from));
      const want: Stick = [racingV2StickFor(ctl.steer), flat || ctl.pedal > 20 ? 100 : ctl.pedal < -20 ? -100 : 0];
      const next: Stick = [Math.round(near(held[0], want[0], 30) / 5) * 5, Math.round(near(held[1], want[1], 50) / 5) * 5];
      if (next[0] !== held[0] || next[1] !== held[1]) {
        at.set(t, next);
        stick(next);
      }
    }
    s = game.step(s, ev);
    states.push(s);
  }
  return { from: start.tick, at, states };
}

/** The thumb's moves of a planned drive, for the driver to follow. */
function moves(d: Driver, plan: Drive): Map<number, () => Promise<void>> {
  // A long step may land a tick or two late, so the thumb's downs and ups are walked up to a tick at a time.
  const near = [...plan.at].filter(([, what]) => typeof what === "string").flatMap(([t]) => [6, 5, 4, 3, 2, 1].map((k) => [t - k, async () => {}] as const));
  return new Map([
    ...near.filter(([t]) => !plan.at.has(t)),
    ...[...plan.at].map(([t, what]) => [
      t,
      async () => {
        if (typeof what === "string") d.log(`${t}: ${what}`);
        if (what === "down") await d.press(REST);
        else if (what === "push") await d.press(PUSH);
        else if (what === "up" || what === "lift") await d.release();
        else await d.move(thumb(what));
      },
    ] as const),
  ]);
}

/** On until the round has caught up with its start: a step is a tick, twelve times running. */
async function steady(d: Driver): Promise<void> {
  let now = await d.tick();
  for (let i = 0, even = 0; i < 200 && even < 12; i++) {
    await d.step();
    const next = await d.tick();
    even = next === now + 1 ? even + 1 : 0;
    now = next;
  }
}

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

export default (async (d) => {
  await unpainted(d);
  const seed = d.puzzle.seed as number;
  let plan = drive(game.init(seed), { ticks: 900 });
  const at = (tick: number) => plan.states[Math.min(tick - plan.from, plan.states.length - 1)]!;
  /** The tick the drive reaches a lap place. */
  const when = (place: number) => plan.from + plan.states.findIndex((s) => seg(s) >= place);
  let held: Stick = [0, 0];
  /** Planned afresh from where the car really is, the thumb where the plan before left it. */
  const again = async (opts: { ticks: number; push?: boolean }) => {
    const s = await d.state<RacingState>();
    held = ([...plan.at].filter(([t, what]) => t <= s.tick && typeof what !== "string").at(-1)?.[1] as Stick | undefined) ?? held;
    plan = drive(s, { ...opts, held });
  };
  const clip = async (caption: string, from: number, to: number, place: number) => {
    const by = moves(d, plan);
    await d.follow(by, from);
    await d.clip(caption, () => d.follow(by, to), { place, landed: REST });
    const s = await d.state<RacingState>();
    d.log(`${caption}: tick ${s.tick}, place ${seg(s).toFixed(1)}, planned ${seg(at(s.tick)).toFixed(1)}, off ${s.offTicks}`);
  };
  /** Drives on to a lap place, planning again every second or two. */
  const on = async (place: number) => {
    for (;;) {
      await again({ ticks: 400 });
      const t = when(place);
      if (t >= plan.from && t - plan.from < 60) return;
      await d.follow(moves(d, plan), Math.min(plan.from + 100, t < plan.from ? Infinity : t - 20));
    }
  };
  await steady(d);
  await clip("Push up when the lights go out", LIGHTS_OUT - 66, LIGHTS_OUT + 170, 1);
  await on(72);
  await clip("Brake first, then steer", when(72), when(160), 2);
  await on(430);
  await clip("One bend has a shorter lane", when(430), when(550), 5);
  await on(612);
  await clip("One bend has a shorter lane", when(612), when(668), 6);
  await on(RACING_LAP_SEGS - 40);
  await again({ ticks: 900, push: true });
  const tap = [...plan.at].find(([, what]) => what === "push")![0];
  await clip("Tap the button on the straight", tap - 66, tap + 140, 4);

  // Another run: the same corner with the thumb still pushed up. (The thumb lifts first: one still down as a page opens is
  // never felt there.)
  await d.release();
  await d.step(2);
  await d.open();
  await unpainted(d);
  plan = drive(game.init(seed), { ticks: 900, flat: 60 });
  await steady(d);
  await clip("Too fast, you hit the gravel", when(72), when(72) + 200, 3);
  if (!(await d.state<RacingState>()).offTicks) throw new Error("the car never reached the gravel");
}) satisfies Play;
