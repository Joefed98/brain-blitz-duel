import { PR3_TRIAL, PR_INPUT_STICK, PR_LIVE, PR_OUT_GOAL, PR_OUT_SAVE, PR_READY, PR_SHOW, PR_U, prStep, prStrikePath, type PrState } from "../../../src/lib/arcade/puckrush";
import { PR_STICK_AHEAD, prAt, prCamera, prStickTarget } from "../../../src/lib/arcade/puckrushView";
import type { Driver, Play, Pt } from "../lib";

/** The table's box on the recording screen. */
const TOP = 52;
const W = 390;
/** Its height, read off the page. */
let H = 776;
type Spot = readonly [number, number];
const U = (v: number) => Math.round(v * PR_U);

/** Where the thumb goes for the stick to be at a spot (the stick sits a little ahead of it). */
const thumb = ([x, y]: Spot): { x: number; y: number } => prAt(prCamera(W, H, "stick"), x / PR_U, y / PR_U - PR_STICK_AHEAD);
/** The sim `ticks` on with the thumb asking for these spots, one a tick (then the last one held). */
function play(s: PrState, path: readonly Spot[], ticks: number, stop: (s: PrState) => boolean = () => false): PrState {
  for (let i = 0; i < ticks && !stop(s); i++) {
    const p = path[Math.min(i, path.length - 1)];
    if (!p) {
      s = prStep(s, null);
      continue;
    }
    const at = thumb(p);
    const t = prStickTarget(W, H, at.x, at.y, false)!;
    s = prStep(s, { t: s.tick + 1, k: PR_INPUT_STICK, a: t.a, b: t.b, c: 1, d: 0 });
  }
  return s;
}
/** A smooth way between two spots in `n` ticks. */
const way = (from: Spot, to: Spot, n: number): Spot[] =>
  Array.from({ length: n }, (_, i) => {
    const u = (i + 1) / n;
    const k = u * u * (3 - 2 * u);
    return [Math.round(from[0] + (to[0] - from[0]) * k), Math.round(from[1] + (to[1] - from[1]) * k)] as const;
  });

export interface Strike {
  path: Spot[];
  /** Degrees right of straight up, and the ticks to the end of the shot. */
  deg: number;
  ticks: number;
  end: PrState;
}
/** Ways to go behind the puck, pause and strike it at each angle and speed; the puck may be moving (it is met where it will be). */
export function strikes(s: PrState, degs: number[], opts: { go?: number; wait?: number; speeds?: number[] } = {}): Strike[] {
  const out: Strike[] = [];
  const go = opts.go ?? 40;
  const wait = opts.wait ?? 20;
  const from: Spot = [s.mx!, s.my!];
  // Where the puck is as the stick meets it (the fifth tick of the strike), if nothing touches it before.
  const met = play(s, [], go + wait + 5);
  if (met.phase !== PR_READY && met.phase !== PR_LIVE) return out;
  for (const deg of degs)
    for (const speed of opts.speeds ?? [0.145, 0.125, 0.11, 0.095]) {
      const hit = prStrikePath(met.x, met.y, Math.round((deg * 65536) / 360), U(speed));
      if (hit.some(([x, y]) => Math.abs(x) > PR3_TRIAL.stickX || y < PR3_TRIAL.stickLow || y > PR3_TRIAL.stickHigh)) continue;
      const behind = hit[0]!;
      const path = [...way(from, behind, go), ...Array.from({ length: wait }, () => behind), ...hit.slice(1)];
      const hits = s.hits!;
      const early = play(s, path, go + wait);
      if (early.hits !== hits) continue;
      const end = play(early, path.slice(go + wait), 200, (x) => x.phase === PR_SHOW || (x.saves ?? 0) > s.saves);
      if (end.hits! !== hits + 1) continue;
      out.push({ path, deg, ticks: end.tick - s.tick, end });
    }
  return out;
}
export const goals = (list: Strike[]) => list.filter((x) => x.end.phase === PR_SHOW && x.end.out === PR_OUT_GOAL);
export const range = (a: number, b: number, by = 1) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by);
export const first = (list: Strike[], what: string): Strike => {
  if (!list.length) throw new Error(`no shot: ${what}`);
  return list[0]!;
};
export const by = (f: (x: Strike) => number) => (a: Strike, b: Strike) => f(a) - f(b);

/** The strike that scores off a puck coming back, with goals two degrees either side of it too. */
export function second(s: PrState): Strike | null {
  let best: Strike | null = null;
  for (const speed of [0.145, 0.125]) {
    const list = goals(strikes(s, range(-24, 24, 2), { go: 22, wait: 6, speeds: [speed] })).filter((x) => x.end.rails === 0);
    for (const x of list) if ([-2, 2].every((by) => list.some((y) => y.deg === x.deg + by)) && (!best || Math.abs(x.deg) < Math.abs(best.deg))) best = x;
  }
  return best;
}
/** The puck is back in reach: a save played on until it is slow enough to strike in time, then the strike that scores. */
export function again(saved: PrState): { wait: number; strike: Strike } | null {
  let s = saved;
  for (let wait = 0; wait < 150; wait++) {
    if (wait >= 20 && wait % 5 === 0 && s.y < 0 && s.vy <= 0) {
      const strike = second(s);
      if (strike) return { wait, strike };
    }
    s = play(s, [], 1);
    if (s.phase === PR_SHOW) return null;
  }
  return null;
}

const state = (d: Driver) => d.state<PrState>();
const page = (p: Spot): Pt => {
  const at = thumb(p);
  return [at.x, at.y + TOP];
};
async function trace(d: Driver, path: readonly Spot[]): Promise<void> {
  // Each spot on its own tick: a step now and then lands a tick early or late.
  const from = await d.tick();
  for (let at = 0; at < path.length; at = (await d.tick()) - from) {
    await d.move(page(path[at]!));
    await d.step();
  }
}
const spot = (s: PrState): Spot => [s.mx!, s.my!];
const ready = async (d: Driver, serve: number) => {
  await d.step();
  await d.skipTo((s) => s.serve === serve && s.phase === PR_READY, 400);
};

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

/** Plays a planned strike from the state it was planned on (the thumb goes down where the stick is). */
async function strike(d: Driver, s: PrState, x: Strike, down = false): Promise<void> {
  if (!down) await d.press(page(spot(s)));
  await trace(d, x.path);
  const met = await state(d);
  d.log(`stick at ${met.mx},${met.my} for ${x.path.at(-1)}, tick ${met.tick} for ${s.tick + x.path.length}`);
  const left = x.end.tick - (await d.tick());
  await d.step(Math.max(1, left));
  const now = await state(d);
  d.log(`strike ${x.deg} deg: ${now.phase === PR_SHOW ? "over" : "on"}, out ${now.out}, goals ${now.goals}, rails ${now.rails}`);
  if (now.out !== x.end.out) throw new Error("the strike did not go as planned");
}

/** After the goal: the stick goes back to its place, and the thumb lifts. */
async function home(d: Driver, after = 0): Promise<void> {
  await d.step(14);
  await trace(d, way(spot(await state(d)), PR3_TRIAL.stickRest, 30));
  await d.release();
  await d.step(after);
}
/** Those that still score a degree either side, when there are any. */
const sure = (list: Strike[]) => {
  const safe = list.filter((x) => [-1, 1].every((by) => list.some((y) => y.deg === x.deg + by && Math.abs(y.ticks - x.ticks) < 12)));
  return safe.length ? safe : list;
};
const clean = (list: Strike[]) => goals(list).filter((x) => x.end.rails === 0);
export const straight = (s: PrState) => first(sure(clean(strikes(s, range(-5, 5)))).sort(by((x) => Math.abs(x.deg) + x.ticks / 100)), "straight");
export const left = (s: PrState) => first(sure(clean(strikes(s, range(-22, -6)))).sort(by((x) => x.deg + x.ticks / 20)), "to the left");
export const bank = (s: PrState) =>
  first(sure(goals(strikes(s, [...range(24, 50), ...range(-50, -24)])).filter((x) => x.end.rails === 1)).sort(by((x) => x.ticks)), "off the rail");
/** A shot the keeper stops that comes back to be struck in: the soonest. */
export function twice(s: PrState): { x: Strike; next: { wait: number; strike: Strike } } {
  let best: { x: Strike; next: { wait: number; strike: Strike }; cost: number } | null = null;
  for (const speed of [0.125, 0.11, 0.095, 0.08]) {
    const saves = strikes(s, range(-14, 14), { speeds: [speed] })
      .filter((x) => x.end.out === PR_OUT_SAVE && x.end.phase !== PR_SHOW && !x.end.rails)
      .map((x) => ({ x, next: again(x.end) }));
    for (const { x, next } of saves) {
      if (!next) continue;
      // A degree either side it is stopped and comes back too, or it is a last choice.
      const sides = [-1, 1].filter((by) => saves.some((y) => y.next && y.x.deg === x.deg + by)).length;
      const cost = next.wait + Math.abs(x.deg) * 3 + (2 - sides) * 200;
      if (!best || cost < best.cost) best = { x, next, cost };
    }
  }
  if (!best) throw new Error("no save that comes back");
  return best;
}

export default (async (d) => {
  H = await d.page.evaluate(() => (document.querySelector("[data-game-region] [data-game-arena]") as HTMLElement).clientHeight);
  d.log("the table is", W, H);
  await ready(d, 0);
  await steady(d);
  await d.clip("Slide the stick into the puck", async () => {
    await d.step(24);
    const s = await state(d);
    await strike(d, s, straight(s));
    await home(d, 44);
  });
  await ready(d, 1);
  await d.clip("Hit the right, it goes left", async () => {
    await d.step(20);
    const s = await state(d);
    await strike(d, s, left(s));
    await home(d, 44);
  });
  await ready(d, 2);
  await d.clip("It glows? Hit it again", async () => {
    await d.step(16);
    const s = await state(d);
    const { x } = twice(s);
    await strike(d, s, x);
    // Planned afresh from where the puck really is.
    const next = again(await state(d));
    if (!next) throw new Error("the save did not come back");
    d.log(`saved at ${x.deg} deg, struck again ${next.wait} ticks later at ${next.strike.deg}`);
    await d.step(next.wait);
    // And again from the very tick it is struck on (a long step may land a tick off).
    let now = await state(d);
    let hit = second(now);
    for (let i = 0; !hit && i < 24; i++) {
      await d.step();
      now = await state(d);
      hit = second(now);
    }
    if (!hit) throw new Error("no second strike");
    await strike(d, now, hit, true);
    if ((await state(d)).goals !== now.goals + 1) throw new Error("the second strike did not score");
    await home(d, 44);
  });
  await ready(d, 3);
  await d.clip("Bounce it off the side", async () => {
    await d.step(20);
    const s = await state(d);
    await strike(d, s, bank(s));
    await home(d, 44);
  });
}) satisfies Play;
