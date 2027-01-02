import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, decodeInputEvents, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { breakerGameFor, brkPaddleY, BRK_REV_LAUNCH, type BrkState } from "../../../src/lib/arcade/breaker";
import type { GuidePlay } from "../record";
import { msAt, worldBox } from "../plays-lib/kit";
import { SimRun } from "../plays-lib/simrun";

/** The player that plans each landing in the game's own sim, as the intro demo's script does (scripts/staged-demos/games/breaker.ts). */
const PAD_Y = 752;
const game = breakerGameFor(BRK_REV_LAUNCH);
const SHOWN = 5;
const UNSEEN = 45;
let pace = SHOWN;
const LOOK = 14;
const lineFp = brkPaddleY(game.init(1)) * 256;
const left = (s: BrkState) => s.bricks.filter((hp) => hp > 0).length;
const drag = (s: BrkState, x: number): ArcadeInputEvent | null => (s.aimX === x ? null : { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: s.aimX + Math.max(-pace, Math.min(pace, x - s.aimX)), b: 0, c: 0, d: 0 });
function landed(s: BrkState, x: number, from: number): BrkState {
  let c = s;
  for (let i = 0; i < 400 && !game.isOver(c); i++) {
    const n = game.step(c, c.tick >= from ? drag(c, x) : null);
    if (n.hold! > 0 || n.losses > c.losses || n.balls.some((b, k) => b.vy < 0 && (c.balls[k]?.vy ?? 0) > 0 && b.y > lineFp - 60 * 256)) return n;
    c = n;
  }
  return c;
}
function choose(s: BrkState, from: number, worth: (at: BrkState, x: number) => number, slack = 2): number {
  const value = new Map<number, number>();
  for (let x = 54; x <= 366; x += 2) {
    const at = landed(s, x, from);
    value.set(x, at.losses > s.losses || Math.abs(at.aimX - x) > 0 ? -1e6 : worth(at, x));
  }
  let best = 210;
  let top = -1e9;
  for (const [x] of value) {
    const w = Math.min(...[-slack, 0, slack].map((d) => value.get(x + d) ?? -1e6));
    if (w > top) [top, best] = [w, x];
  }
  return best;
}
function after(at: BrkState): BrkState {
  let c = at;
  for (let i = 0; i < 260 && !game.isOver(c); i++) {
    c = game.step(c, null);
    if (c.balls.some((b) => b.vy > 0 && b.y > lineFp - 90 * 256)) break;
  }
  return c;
}

export default (async (d, notes) => {
  let at = 0;
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  const now = () => d.state<BrkState>();
  const spot = (x: number) => d.world(x, PAD_Y);
  const lay = async () => {
    at = (await now()).aimX;
    await d.press(await spot(at));
    await d.step(10);
  };
  const slide = async (x: number, speed = pace) => {
    while (at !== x) {
      at += Math.max(-speed, Math.min(speed, x - at));
      await d.move(await spot(at));
      await d.step();
    }
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(`off the plan: ${what}`);
  };
  const next = async (worth: (at: BrkState, x: number) => number) => {
    const s = await now();
    const x = choose(s, s.tick + LOOK, worth);
    await d.step(LOOK);
    await slide(x);
    await to(landed(await now(), x, 1e9).tick + 1);
  };
  const rides = (s: BrkState) => (c: BrkState) => (c.charged! > s.charged! ? (after(c).rode! - s.rode!) * 10 : 0);

  await to(62);
  notes.wall = await worldBox(d, 0, 60, 420, 330);
  await d.clip("control", async () => {
    await to(76);
    await lay();
    await slide(110, 4);
    await to(126);
    await d.release();
    await to(141);
    await d.press(await spot(110));
    await to(145);
    await d.release();
    await to(250);
  });
  want("launched", (await now()).hits > 0);
  notes.paddle = await worldBox(d, 68, PAD_Y - 50, 84, 20);
  await lay();
  /** A charged landing as a lesson: where the paddle waits, when it is there, when the ball comes down on it, and the way it then goes. */
  const lesson = async (name: string, ok: (s: BrkState, c: BrkState, x: number) => number, least: number) => {
    for (let i = 0; i < 40; i++) {
      const s = await now();
      const x = s.balls.length === 1 ? choose(s, s.tick + LOOK, (c, px) => ok(s, c, px)) : 210;
      const c = landed(s, x, s.tick + LOOK);
      const got = s.balls.length === 1 ? ok(s, c, x) : 0;
      d.log(`${name} try ${i}: tick ${s.tick} to ${x}, worth ${got}`);
      if (got >= least) break;
      await next(rides(s));
      if (i === 39) throw new Error(`no ${name}`);
    }
    await d.clip(name, async () => {
      const s = await now();
      const x = choose(s, s.tick + LOOK, (c, px) => ok(s, c, px));
      await d.step(LOOK);
      await slide(x);
      const there = await now();
      const end = landed(there, x, 1e9);
      const ball = end.balls.find((b) => b.vy < 0)!;
      const way: number[][] = [];
      for (let c = end; way.length < 70 && c.balls[0]!.vy < 0; c = game.step(c, null)) way.push((await worldBox(d, c.balls[0]!.x / 256, c.balls[0]!.y / 256, 0, 0)).slice(0, 2));
      notes[name] = { there: msAt(there.tick, s.tick), lands: msAt(end.tick, s.tick), hits: after(end).rode! - s.rode!, off: Math.round(ball.x / 256 - x), x };
      notes[`${name}.paddle`] = await worldBox(d, x - 42, lineFp / 256 - 4, 84, 20);
      notes[`${name}.ball`] = await worldBox(d, ball.x / 256 - 16, lineFp / 256 - 30, 32, 32);
      notes[`${name}.way`] = way;
      d.log(JSON.stringify(notes[name]));
      want(`enough bricks in ${name}`, after(end).rode! - s.rode! >= least / 10);
      await to(end.tick + 1);
      want("charged", (await now()).charged! > s.charged!);
      await d.step(105);
    });
  };
  await lesson("still", (s, c) => rides(s)(c), 40);
  await d.step(1);
  // The gold ball sent off the paddle's end, slanting through the wall: as many bricks as it can take.
  await lesson("aim", (s, c, x) => (Math.abs((c.balls[0]?.x ?? 0) / 256 - x) >= 17 && Math.abs((c.balls[0]?.x ?? 0) / 256 - x) <= 38 ? rides(s)(c) : 0), 50);
  // The rest of the wall is played in the sim alone: nobody sees it but for two looks at it.
  pace = UNSEEN;
  const from = await now();
  const reg = { x: 0, y: 52, w: 390, h: 776 };
  const a = await spot(0);
  const b = await spot(420);
  const frac = (x: number) => [(a[0] + ((b[0] - a[0]) * x) / 420 - reg.x) / reg.w, (a[1] - reg.y) / reg.h] as const;
  return (log) => {
    const [seed, , field = ""] = log.runs![0]!.split("|");
    const clean = (s: BrkState) => (c: BrkState) => {
      const f = after(c);
      return (f.hits - s.hits) * 3 + (f.powerUps - s.powerUps) * 9 - (f.losses - s.losses) * 500;
    };
    // First the run to the end, unseen; then the same inputs again with two looks at it.
    const before = decodeInputEvents(field).filter((e) => e.t <= from.tick);
    const ahead = new SimRun(from, [], game as never, 0);
    let half = 0;
    let gone = 0;
    const step = (e: ArcadeInputEvent | null) => {
      const s = ahead.step(e);
      if (!half && left(s) < 34 && s.balls.length <= 2) half = s.tick;
      if (!gone && left(s) === 0) gone = s.tick;
    };
    for (let i = 0; i < 400 && !gone && !game.isOver(ahead.s); i++) {
      const x = choose(ahead.s, ahead.s.tick + LOOK, clean(ahead.s));
      for (let k = 0; k < LOOK; k++) step(null);
      while (ahead.s.aimX !== x && !gone) step(drag(ahead.s, x));
      const end = landed(ahead.s, x, 1e9).tick + 1;
      while (ahead.s.tick < end && !gone && !game.isOver(ahead.s)) step(null);
      if (ahead.s.hold) step({ t: ahead.s.tick + 1, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 });
    }
    if (!gone) throw new Error(`the wall never went: ${left(ahead.s)} left`);
    d.log(`half gone at ${half}, all gone at ${gone}`);
    const sim = new SimRun(from, before, game as never, 0);
    const plan = new Map(ahead.events.map((e) => [e.t, e]));
    for (const [name, a0, b0] of [["half", half, half + 66], ["last", gone - 50, gone]] as const) {
      while (sim.s.tick < a0) sim.step(plan.get(sim.s.tick + 1) ?? null);
      sim.start(name);
      sim.touch(0, ...frac(sim.s.aimX));
      while (sim.s.tick < b0) {
        sim.step(plan.get(sim.s.tick + 1) ?? null);
        if (sim.events.at(-1)?.t === sim.s.tick) sim.touch(1, ...frac(sim.s.aimX));
      }
      sim.end(name === "last" ? 1700 : 0);
    }
    sim.into(log, Number(seed));
  };
}) satisfies GuidePlay;
