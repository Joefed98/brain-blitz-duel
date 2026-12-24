import { caveGameFor, type CaveState } from "../../../src/lib/arcade/flipCave";
import { FLIP_INPUT_TAP } from "../../../src/lib/arcade/flip";
import type { Play } from "../lib";

/** The tick each input lands on and its way (0 a tap, 1 a swipe right, -1 left), planned in the sim on the example's cave. */
const RUN: [tick: number, way: -1 | 0 | 1][] = [
  [381, 0], [476, -1], [540, -1], [640, 1], [734, -1], [757, 0], [783, 0], [844, -1], [876, -1],
  [934, 0], [1000, 0], [1074, -1], [1311, -1], [1468, -1], [1509, -1],
];

type Way = -1 | 0 | 1;
/** The fewest inputs that take the runner from `from` to stand on face `side` by tick `by` (gates lost on the way don't matter). */
function wayTo(from: CaveState, side: number, by: number): [tick: number, way: Way][] | null {
  const game = caveGameFor("normal");
  let front = [{ s: from, log: [] as [number, Way][], last: from.tick }];
  while (front.length && front[0]!.s.tick < by) {
    const best = new Map<string, (typeof front)[number]>();
    for (const n of front)
      for (const way of [null, 0, 1, -1] as const) {
        const t = n.s.tick + 1;
        if (way !== null && (n.s.flipT || t - n.last < 24)) continue;
        const s = game.step(n.s, way === null ? null : { t, k: FLIP_INPUT_TAP, a: way, b: 0, c: 0, d: 0 }) as CaveState;
        const at = { s, log: way === null ? n.log : [...n.log, [t, way] as [number, Way]], last: way === null ? n.last : t };
        const key = [s.side, s.cave.target, s.flipT, s.cave.rec, s.cave.lost, s.cave.crumb, Math.min(24, t - at.last)].join();
        const was = best.get(key);
        if (!was || at.log.length < was.log.length) best.set(key, at);
      }
    front = [...best.values()];
  }
  const there = front.filter(({ s }) => s.side === side && !s.flipT).sort((a, b) => a.log.length - b.log.length);
  return there[0]?.log ?? null;
}

export default (async (d) => {
  let next = 0;
  const run = [...RUN];
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  // Low on the right, clear of the runner.
  const X = 304;
  const Y = 579;
  const say = async (t: number) => {
    const s = await d.state<CaveState>();
    d.log(`planned ${t}: tick ${s.tick} side ${s.side} to ${s.cave.target}, ${s.flipT} left, kept ${s.cave.kept}, crash ${s.cave.crashAt}`);
  };
  const to = async (until: number) => {
    for (; next < run.length && run[next]![0] <= until; next++) {
      const [t, way] = run[next]!;
      if (way === 0) {
        await step(t - 8);
        await d.press(await d.world(X, Y));
        await step(t - 1);
        await d.release();
        await step(t);
        await say(t);
        continue;
      }
      // The swipe counts as it passes 22 px, then runs on.
      await step(t - 8);
      await d.press(await d.world(X, Y));
      for (const [k, px] of [[-6, 5], [-4, 11], [-2, 18], [0, 30], [2, 46], [4, 60], [6, 68]] as const) {
        await step(t + k - 1);
        await d.move(await d.world(X + way * px, Y));
        await step(t + k);
      }
      await step(t + 8);
      await d.release();
      await say(t);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: CaveState) => boolean) => {
    const s = await d.state<CaveState>();
    d.log(what, `tick ${s.tick} side ${s.side} clean ${s.cave.clean} golds ${s.cave.golds} crash ${s.cave.crashAt}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  // The round first makes up the time its loading took, a dozen ticks a step; the way to the first shown gate is found from
  // where that leaves it.
  for (let was = await d.tick(), even = 0; even < 6; ) {
    await d.step(1);
    const now = await d.tick();
    even = now - was > 2 ? 0 : even + 1;
    was = now;
  }
  const from = await d.state<CaveState>();
  const first = wayTo(from, 2, 316);
  d.log(`from tick ${from.tick} side ${from.side}: ${JSON.stringify(first)}`);
  if (!first) throw new Error("no way to the first gate shown");
  run.unshift(...first);
  await to(302);
  const { clean } = (await d.state<CaveState>()).cave;
  await d.clip("Tap to cross over", () => to(474), { place: 1 });
  await check("across", (s) => s.side === 0 && s.cave.clean === clean + 1);
  await to(590);
  await d.clip("Swipe to a side wall", () => to(731), { place: 2 });
  await check("on the side wall", (s) => s.side === 3 && s.cave.clean === clean + 5);
  await to(1020);
  await d.clip("Grey rock: a long crossing", () => to(1166), { place: 4 });
  await check("over the bed", (s) => s.side === 3 && s.cave.clean === clean + 10);
  await d.clip("A crash costs that gate only", () => to(1386), { place: 5 });
  await check("one gate lost", (s) => s.cave.clean === clean + 12 && s.cave.crashAt === 1212);
  await to(1390);
  await d.clip("Land on gold for extra points", () => to(1569), { place: 3 });
  await check("one gold", (s) => s.cave.golds === 1 && s.cave.clean === clean + 14 && s.cave.crashAt === 1212);
}) satisfies Play;
