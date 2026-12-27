import { caveGameFor, FLIP_REV_PAIRS, GATE_TURNED, type CaveState } from "../../../src/lib/arcade/flipCave";
import { FLIP_INPUT_TAP } from "../../../src/lib/arcade/flip";
import type { Play } from "../lib";

/**
 * The tick each input lands on and its way (0 a tap, 1 a swipe right, -1 left), planned in the sim on the example's cave
 * (flipRev 17): gate 18's gold and the turned gate's behind it, and no swipe at gate 33, which costs that gate.
 */
const RUN: [tick: number, way: -1 | 0 | 1][] = [
  [344, 1], [385, 1], [431, 0], [525, 1], [611, -1], [656, -1], [695, 1], [781, -1], [874, -1], [911, -1], [949, 0], [987, 0],
  [1026, -1], [1108, -1], [1232, 0], [1286, 1], [1360, 0], [1455, 0], [1497, -1], [1537, 1], [1576, 1], [1613, 0], [1642, 1],
  [1670, -1], [1711, 0], [1749, 0], [1804, -1], [1842, 1], [1878, 0], [1961, 0], [2046, 0], [2141, -1], [2230, 0], [2325, 1],
  [2411, 1], [2448, -1], [2480, 1], [2507, -1], [2558, 1], [2601, 1], [2654, 0], [2743, 0], [2951, 0],
];

type Way = -1 | 0 | 1;
/** The fewest inputs that take the runner from `from` to stand on face `side` by tick `by` (gates lost on the way don't matter). */
function wayTo(from: CaveState, side: number, by: number): [tick: number, way: Way][] | null {
  const game = caveGameFor("normal", FLIP_REV_PAIRS);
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
  const first = wayTo(from, 3, 330);
  d.log(`from tick ${from.tick} side ${from.side}: ${JSON.stringify(first)}`);
  if (!first) throw new Error("no way to the first gate shown");
  run.unshift(...first);
  await to(996);
  const { clean, golds } = (await d.state<CaveState>()).cave;
  await d.clip("Swipe to a side wall", () => to(1158), { place: 2 });
  await check("on the left wall, then the roof", (s) => s.side === 2 && s.cave.clean === clean + 1);
  await to(1162);
  await d.clip("Grey rock: a long crossing", () => to(1277), { place: 5 });
  await check("over the bed", (s) => s.side === 0 && s.cave.clean === clean + 3);
  await to(1590);
  await d.clip("Land on gold for extra points", () => to(1700), { place: 3 });
  await check("one gold, and the next gate has turned", (s) => s.cave.golds === golds + 1 && s.cave.gates[s.cursor]?.kind === GATE_TURNED);
  await d.clip("It turns the next gate: gold again", () => to(1796), { place: 4 });
  await check("two golds", (s) => s.cave.golds === golds + 2 && s.cave.clean === clean + 9);
  await to(2612);
  await d.clip("Tap to cross over", () => to(2818), { place: 1 });
  await check("across and back", (s) => s.side === 2 && s.cave.clean === clean + 22);
  await to(2822);
  await d.clip("A crash costs that gate only", () => to(3008), { place: 6 });
  await check("one gate lost", (s) => s.cave.clean === clean + 23 && s.cave.crashAt === 2856);
}) satisfies Play;
