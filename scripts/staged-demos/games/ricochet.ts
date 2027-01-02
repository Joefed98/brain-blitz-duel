import { MODE_CLING, MODE_RIDE, NINJA_INPUT_TAP } from "../../../src/lib/arcade/ricochetNinja";
import { moonRaceStep, type MoonRaceState } from "../../../src/lib/arcade/moonRace";
import type { Play } from "../lib";

const HOLD = 4;
const settled = (s: MoonRaceState) => s.mode === MODE_CLING || s.mode === MODE_RIDE;
/** The sim's own run of these taps from `s`, until `until` holds after the last one (or `max` ticks went by). */
function run(from: MoonRaceState, taps: readonly number[], until: (s: MoonRaceState) => boolean = settled, max = 220): MoonRaceState {
  let s = from;
  const last = (taps.at(-1) ?? s.tick) + HOLD;
  while (!s.ended && s.tick < from.tick + max) {
    const t = s.tick + 1;
    const b = taps.includes(t) ? 1 : taps.includes(t - HOLD) ? -1 : 0;
    s = moonRaceStep(s, b ? { t, k: NINJA_INPUT_TAP, a: 1, b, c: 0, d: 0 } : null);
    if (s.hits > from.hits || (s.tick > last && until(s))) break;
  }
  return s;
}
interface Way {
  s: MoonRaceState;
  taps: number[];
  /** The first move's own. */
  first: number[];
}
/** One move: a tap `w` ticks on, a second `d` after it (0: none), and whether it did what was asked, a tick early or late too. */
type Move = readonly [w: number, d: number];
function find(from: MoonRaceState, legs: number, moves: readonly Move[], good: (was: MoonRaceState, s: MoonRaceState) => boolean, done: (s: MoonRaceState) => boolean, rank: (w: Way) => number, off: readonly number[] = [-1, 1]): Way {
  let beam: Way[] = [{ s: from, taps: [], first: [] }];
  for (let leg = 0; leg < legs; leg++) {
    const next = new Map<string, Way>();
    const found: Way[] = [];
    for (const n of beam)
      for (const [w, d] of moves) {
        const taps = d ? [n.s.tick + w, n.s.tick + w + d] : [n.s.tick + w];
        const s = run(n.s, taps);
        if (!good(n.s, s) || !off.every((o) => good(n.s, run(n.s, taps.map((t) => t + o))))) continue;
        const way = { s, taps: [...n.taps, ...taps], first: n.taps.length ? n.first : taps };
        if (done(s)) found.push(way);
        const key = [s.wall, s.mode, s.y >> 11, s.tick >> 2].join();
        if (!next.has(key)) next.set(key, way);
      }
    if (found.length) return found.sort((a, b) => rank(b) - rank(a))[0]!;
    beam = [...next.values()].sort((a, b) => rank(b) - rank(a)).slice(0, 60);
  }
  throw new Error(`ricochet: no way on from tick ${from.tick}, ${from.y >> 8} px up`);
}
const higher = (w: Way) => w.s.y - w.s.tick * 700;
const clean = (was: MoonRaceState, s: MoonRaceState) => s.hits === was.hits && s.mode === MODE_CLING;

/** Every leg is planned in the sim from where the climber really is, so the finger never plays a tower it isn't on. */
export default (async (d) => {
  const thumb = await d.world(290, 640);
  const now = () => d.state<MoonRaceState>();
  const step = async (tick: number) => {
    for (let t = await d.tick(); t < tick; t = await d.tick()) await d.step(tick - t > 3 ? tick - t - 2 : 0.5);
  };
  const play = async (taps: readonly number[]) => {
    for (const t of taps) {
      await step(t - 1);
      await d.press(thumb);
      await step(t + HOLD - 1);
      await d.release();
      await step(t + HOLD);
    }
  };
  const check = async (what: string, ok: (s: MoonRaceState) => boolean) => {
    const s = await now();
    d.log(what, `tick ${s.tick} mode ${s.mode} wall ${s.wall} at ${s.y >> 8} leaps ${s.leaps} second ${s.djs} rides ${s.rides} hits ${s.hits}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };
  /** `legs` moves, each planned with those after it from the live state. */
  const climb = async (legs: number, moves: readonly Move[], good = clean, ahead = 0) => {
    for (let k = legs; k > 0; k--) {
      const s = await now();
      const plan = (more: number, off?: readonly number[]) => find(s, k + more, moves, good, (q) => q.leaps >= s.leaps + k + more, higher, off);
      const tries = [() => plan(ahead), ...(ahead ? [() => plan(2), () => plan(4, []), () => plan(0)] : [])];
      let way: Way | null = null;
      for (const go of tries) {
        try {
          way ??= go();
        } catch (e) {
          if (go === tries.at(-1)) throw e;
        }
      }
      await play(way!.first);
      await step(way!.first.at(-1)! + HOLD + 1);
      await d.skipTo(settled, 90);
    }
  };
  const waits = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
  const single = waits(6, 40, 2).map((w) => [w, 0] as const);
  const twice = waits(12, 46, 3).flatMap((w) => [10, 12, 14, 16, 18].map((g) => [w, g] as const));
  const any = [...waits(6, 40, 5).map((w) => [w, 0] as const), ...waits(6, 40, 6).flatMap((w) => [8, 12, 16].map((g) => [w, g] as const))];

  await step(26);
  await d.clip("Wait to crouch, then tap", async () => {
    await play([168]);
    await step(214);
  });
  await check("one leap", (s) => s.hits === 0 && s.leaps === 1);
  const flip = (was: MoonRaceState, s: MoonRaceState) => clean(was, s) && s.djs === was.djs + 1;
  /** Climbs unseen to where `legs` of these moves can follow one another. */
  const reach = async (legs: number, moves: readonly Move[], good: typeof clean) => {
    for (let k = 0; k < 14; k++) {
      const s = await now();
      try {
        find(s, legs, moves, good, (q) => q.leaps >= s.leaps + legs, higher);
        return;
      } catch {
        await climb(1, any, clean, 4);
      }
    }
    throw new Error("ricochet: nowhere to show it");
  };
  await reach(3, twice, flip);
  const flips = (await now()).djs;
  await d.clip("Tap twice: a flip, and higher", async () => {
    await d.step(14);
    await climb(3, twice, flip);
    await d.step(26);
  }, { place: 3 });
  await check("three flips", (s) => s.hits === 0 && s.djs === flips + 3);
  // Unseen, however short: these two are shown the other way round.
  await d.step(2);
  await reach(3, single, clean);
  const leaps = (await now()).leaps;
  await d.clip("Tap to leap across", async () => {
    await climb(3, single);
    await d.step(12);
  }, { place: 2 });
  await check("quick leaps", (s) => s.hits === 0 && s.leaps === leaps + 3);
  // Unseen: up to the first lantern.
  const calm = (was: MoonRaceState, s: MoonRaceState) => s.hits === was.hits && settled(s);
  const toLantern = (s: MoonRaceState, off?: readonly number[]) => find(s, 14, any, calm, (q) => q.mode === MODE_RIDE, higher, off);
  let way: Way;
  try {
    way = toLantern(await now());
  } catch {
    way = toLantern(await now(), []);
  }
  const tail = way.taps.at(-1)! - way.taps.at(-2)! < 20 ? 2 : 1;
  await play(way.taps.slice(0, -tail));
  await step(way.taps.at(-tail)! - 24);
  await d.clip("Tap a side to kick off", async () => {
    await play(way.taps.slice(-tail));
    if (!(await d.skipTo((s: MoonRaceState) => s.mode === MODE_RIDE, 120))) throw new Error("ricochet: missed the lantern");
    const s = await now();
    way = find(s, 1, waits(40, 64, 4).map((w) => [w, 0] as const), clean, () => true, (w) => -Math.abs(w.taps[0]! - s.tick - 46));
    await play(way.taps);
    await d.skipTo((q: MoonRaceState) => q.mode === MODE_CLING, 90);
    await d.step(50);
  }, { place: 4 });
  await check("kicked off the lantern", (s) => s.hits === 0 && s.rides === 1);
  // A leap that meets a blade.
  for (let k = 0; ; k++) {
    const s = await now();
    const w = waits(10, 60, 1).find((x) => [-1, 0, 1].every((o) => run(s, [s.tick + x + o]).hits > s.hits));
    if (w !== undefined) {
      await d.clip("A blade knocks you down", async () => {
        await play([s.tick + w]);
        await d.skipTo((q: MoonRaceState) => q.hits > s.hits, 90);
        await d.skipTo((q: MoonRaceState) => q.mode === MODE_CLING, 200);
        await d.step(92);
      }, { place: 5 });
      break;
    }
    if (k > 12) throw new Error("ricochet: no blade to meet");
    await climb(1, any, clean, 4);
  }
  await check("down, and climbing again", (s) => s.hits === 1);
}) satisfies Play;
