import { caveStep, GATE_TURNED, type CaveState } from "../../../src/lib/arcade/flipCave";
import { caveNext, cavePlan, type CavePlan } from "../../flip-cave-oracle";
import type { Play } from "../lib";

/** The finger rests low on the right, clear of the runner. */
const X = 300;
const Y = 590;
/** A wall's way: floor, right, roof, left. */
const WAY = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;

/**
 * The cave's own planner (flip-cave-oracle.ts) names each crossing from where the runner really is, every gold with it. A
 * swipe goes to the wall it points at (flipRev 18), a tap straight across.
 */
export default (async (d) => {
  const now = () => d.state<CaveState>();
  let plan: CavePlan | null = null;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let t = await d.tick(); t < tick; t = await d.tick()) await d.step(tick - t > 3 ? tick - t - 2 : 0.5);
  };
  const cross = async (from: number, to: number, t: number, swipe = false) => {
    if (!swipe && (to - from + 4) % 4 === 2) {
      await step(t - 8);
      await d.press(await d.world(X, Y));
      await step(t - 1);
      await d.release();
      await step(t);
      return;
    }
    // The swipe counts as it passes 16 px, then runs on.
    const [wx, wy] = WAY[to]!;
    await step(t - 9);
    await d.press(await d.world(X, Y));
    for (const [k, px] of [[-6, 3], [-4, 7], [-2, 12], [0, 24], [2, 40], [4, 54], [6, 62]] as const) {
      await step(t + k - 1);
      await d.move(await d.world(X + wx * px, Y + wy * px));
      await step(t + k);
    }
    await step(t + 8);
    await d.release();
  };
  /** Runs the round to `until`, making every crossing the plan asks for on the way. */
  const to = async (until: number) => {
    for (;;) {
      if (!(await d.skipTo((s: CaveState) => s.flipT === 0 || s.tick >= until, 90))) throw new Error("flip: never landed");
      const s = await now();
      if (s.tick >= until) return;
      const next = caveNext(plan!.course, plan!, s.tick, s.side, s.cave.crumb);
      if (!next || next.t > until) break;
      await cross(s.side, next.to, next.t);
      d.log(`${s.side} to ${next.to} on ${next.t}, room ${next.room}`);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: CaveState) => boolean) => {
    const s = await now();
    d.log(what, `tick ${s.tick} side ${s.side} gate ${s.cursor} clean ${s.cave.clean} golds ${s.cave.golds} crash ${s.cave.crashAt}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  // The round first makes up the time its loading took, a dozen ticks a step.
  for (let was = await d.tick(), even = 0; even < 3; ) {
    await d.step(1);
    const t = await d.tick();
    even = t - was > 2 ? 0 : even + 1;
    was = t;
  }
  plan = cavePlan((await now()).cave);
  await d.clip("Swipe to the lit wall", async () => {
    // The first gate's way is the roof, as the arrow says.
    await cross(0, 2, 72, true);
    await to(200);
  });
  await check("two gates", (s) => s.cave.clean === s.cursor && s.cave.crashAt === 0);
  await to(774);
  await d.clip("Tap to go straight across", () => to(1000));
  await check("two crossings", (s) => s.cave.clean === s.cursor && s.cave.crashAt === 0);
  await to(1340);
  const { golds } = (await now()).cave;
  await d.clip("Land on gold for extra points", () => to(1484));
  await check("one gold, and the next gate has turned", (s) => s.cave.golds === golds + 1 && s.cave.gates[s.cursor]?.kind === GATE_TURNED);
  await d.clip("It turns the next gate: gold again", () => to(1580));
  await check("two golds", (s) => s.cave.golds === golds + 2 && s.cave.crashAt === 0);
  // On to the next wall that shuts on him, and no move made.
  let crashed = await now();
  while (!crashed.cave.crashAt && !crashed.ended) crashed = caveStep(crashed, null);
  await step(crashed.cave.crashAt - 100);
  await d.clip("A crash costs that gate only", async () => {
    if (!(await d.skipTo((s: CaveState) => s.cave.crashAt > 0, 130))) throw new Error("flip: he never crashed");
    await d.skipTo((s: CaveState) => s.flipT === 0, 120);
    await to((await d.tick()) + 80);
  });
  await check("one gate lost", (s) => s.cave.clean === s.cursor - 1 && s.cave.lost === 0);
}) satisfies Play;
