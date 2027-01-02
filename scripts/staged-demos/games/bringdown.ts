import { BD_FALL, BD_ROCK, bringdownBlock, bringdownWith, bdDir, type BringdownState } from "../../../src/lib/arcade/bringdown";
import type { Play, Pt } from "../lib";

/** A swipe: how far (the city's px), over how many ticks, and the tick of it the game reads it on (its first 24 px). */
const LONG = 46;
const TICKS = 16;
const READ = 7;

/** The city's own line (bringdownBlock's `path`) swiped by a calm thumb that starts beside each tower, not on its roof. */
export default (async (d) => {
  const now = () => d.state<BringdownState>();
  const towers = async () => bringdownBlock(await now()).towers;
  /** Where the thumb goes down for a swipe from tower `k` to tower `j`: at its foot, on the far side of the way it falls. */
  const line = async (k: number, j: number) => {
    const T = await towers();
    const [p, q] = [T[k]!, T[j]!];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const [x, y] = [(q.x - p.x) / len, (q.y - p.y) / len];
    const from: Pt = [p.x - x * 14, p.y - y * 14];
    return { from: await d.world(...from), to: await d.world(from[0] + x * LONG, from[1] + y * LONG), u: bdDir(q.x - p.x, q.y - p.y) };
  };
  /** A thumb down on tower `k` for `rest` ticks, then swiped at tower `j`; with `lean`, only as it leans that way. */
  const swipe = async (k: number, j: number, rest = 8, lean = false) => {
    const { from, to, u } = await line(k, j);
    // The arrow is all but on its way as the thumb sets off, so the two are seen to agree.
    const on = (s: BringdownState, q: number) => bringdownWith("normal", k, s.towers[k]!, s.tick + q, u);
    if (lean) await d.skipTo((s: BringdownState) => on(s, rest + READ) && on(s, rest + READ + 2) && !on(s, rest + READ + 5), 90);
    await d.press(from);
    await d.step(rest);
    const t0 = await d.tick();
    for (let f = 0; f < 1; ) {
      f = Math.min(1, ((await d.tick()) + 1 - t0) / TICKS);
      const e = 1 - (1 - f) ** 1.5;
      await d.move([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      await d.step();
    }
    await d.release();
    await d.step();
    const t = (await now()).towers[k]!;
    if (t.st < BD_FALL || (lean && !t.far)) throw new Error(`bringdown: tower ${k} did not go to ${j}: ${JSON.stringify(t)}`);
    d.log(`tick ${await d.tick()}: ${k} at ${j}${t.far ? " with its lean" : ""}, chain ${(await now()).chain}`);
  };
  /** Waits until tower `k` has rocked for `ticks`. */
  const rocks = async (k: number, ticks: number) => {
    const ok = await d.skipTo((s: BringdownState) => s.towers[k]!.st === BD_ROCK && s.tick - s.towers[k]!.at >= ticks, 90);
    if (!ok) throw new Error(`bringdown: tower ${k} never rocked`);
  };
  const cleared = (block: number) => d.skipTo((s: BringdownState) => s.block === block, 400);

  const one = bringdownBlock(await now()).path;
  await d.step(20);
  await d.clip("Swipe a tower to knock it over", async () => {
    await d.step(50);
    await swipe(one[0]!, one[1]!, 14);
    await rocks(one[1]!, 54);
  });
  await d.clip("Swipe each one as it rocks", async () => {
    for (let i = 1; i < one.length - 1; i++) {
      await rocks(one[i]!, i === 1 ? 54 : 22);
      await swipe(one[i]!, one[i + 1]!, 10);
    }
    // The last comes down by itself.
    await d.skipTo((s: BringdownState) => s.wait > 0, 200);
    await d.step(36);
  });
  await cleared(1);
  // The second block's gap.
  const B = bringdownBlock(await now());
  const [near, far] = B.gap!;
  const at = B.path.indexOf(near);
  await d.step(20);
  for (let i = 0; i < at; i++) {
    if (i) await rocks(B.path[i]!, 10);
    if (i === at - 1) break;
    await swipe(B.path[i]!, B.path[i + 1]!, 4);
  }
  await d.clip("Swipe with the arrow to reach far", async () => {
    if (at === 1) await d.step(20);
    await swipe(B.path[at - 1]!, near, 6);
    await rocks(near, 24);
    await swipe(near, far, 4, true);
    await rocks(far, 46);
  });
  // The next is left to rock until its ring is gone.
  const next = B.path[at + 2]!;
  await swipe(far, next, 4);
  await rocks(next, 14);
  await d.clip("Too slow, and the chain dies", async () => {
    await d.skipTo((s: BringdownState) => s.towers[next]!.st !== BD_ROCK, 200);
    await d.step(84);
  });
}) satisfies Play;
