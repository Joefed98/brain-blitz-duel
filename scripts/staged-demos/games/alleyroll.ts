import { AR_FLY, AR_ROLL, AR_WAIT } from "../../../src/lib/arcade/alleyroll";
import { ringer5Speed, ringer5SwipeInput } from "../../../src/lib/arcade/alleyrollSwipe";
import { rl5Aim } from "../../../src/lib/arcade/ringerFeel.renderer";
import { rlReleaseAt } from "../../../src/lib/arcade/ringerLook.renderer";
import { AR3_F_CALLED, stepV3, type Ar3State } from "../../../src/lib/arcade/ringer3";
import type { Driver, Play, Pt } from "../lib";

/** The canvas on the page, and how many ticks a swipe climbs for. */
const TOP = 52;
const N = 10;
const START_Y = 800;

interface Swipe {
  x: number;
  v: number;
  lean: number;
  bend: number;
}
const pathOf = ({ x, v, lean, bend }: Swipe): Pt[] => {
  const out: Pt[] = [[x, START_Y]];
  let [px, py] = out[0]!;
  for (let i = 0; i < N; i++) {
    const h = lean + bend * ((i + 0.5) / N - 0.5);
    // The stage only takes a swipe as begun once one move is over 12 px, so a slow one starts with a quicker move.
    const by = i ? v : Math.max(v, 14);
    px += Math.sin(h) * by;
    py -= Math.cos(h) * by;
    out.push([Math.round(px), Math.round(py)]);
  }
  return out;
};
/** The roll the stage reads off a swipe, and where the game's own sim takes it. */
const SIZE = { width: 390, height: 792 };
export const inputOf = (swipe: Swipe) => {
  const path = pathOf(swipe).map(([x, y]) => ({ x, y: y - TOP }));
  const s = path[0]!;
  // alleyRollRev 5: read through the still camera the ball is lined up in, its speed off the last of the trail.
  const trail = path.map((p, i) => ({ ...p, at: (i * 1000) / 60 }));
  return ringer5SwipeInput(rlReleaseAt(SIZE, s.x, s.y, rl5Aim(SIZE, true))!, path, ringer5Speed(trail))!;
};
export const land = (from: Ar3State, t: number, input: NonNullable<ReturnType<typeof inputOf>>) => {
  let s = from;
  while (s.tick < t - 1) s = stepV3(s, null);
  s = stepV3(s, { t, ...input });
  while (s.phase === AR_ROLL || s.phase === AR_FLY) s = stepV3(s, null);
  const ball = s.balls[s.balls.length - 1]!;
  return { points: ball.points, called: Boolean((ball.f ?? 0) & AR3_F_CALLED), x: ball.x };
};

/** The first of `swipes` that surely lands as `want` says, let go `waits` ticks from now or later. */
export function pick(from: Ar3State, swipes: Swipe[], waits: number[], want: (b: ReturnType<typeof land>) => boolean): { swipe: Swipe; wait: number } {
  for (const wait of waits)
    for (const swipe of swipes) {
      const input = inputOf(swipe);
      const t = from.tick + wait + 1;
      if ([[0, 0], [-30, 0], [30, 0], [0, 1], [0, -1]].every(([c, dt]) => want(land(from, t + dt!, { ...input, c: input.c + c! })))) return { swipe, wait };
    }
  throw new Error("no such roll");
}
export const span = (from: number, to: number, by = 1) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
export const straight = (speeds: number[]) => speeds.flatMap((v) => [195, 172, 218, 160, 230].map((x) => ({ x, v, lean: 0, bend: 0 })));

/** Presses, waits, and swipes so that the ball goes `wait` ticks from now. */
async function roll(d: Driver, { swipe, wait }: { swipe: Swipe; wait: number }, hold: number): Promise<void> {
  const path = pathOf(swipe);
  await d.step(wait - (N - 1) - hold);
  await d.press(path[0]!);
  await d.step(hold);
  for (let i = 1; i <= N; i++) {
    await d.move(path[i]!);
    if (i < N) await d.step();
  }
  const before = (await state(d)).balls.length;
  await d.release();
  await d.step(2);
  const now = await state(d);
  if (now.balls.length === before) throw new Error("the swipe rolled nothing");
  d.log("read as", now.ball ?? null);
}
const settle = async (d: Driver) => {
  await d.skipTo((s) => s.phase !== AR_WAIT, 12);
  await d.skipTo((s) => s.phase === AR_WAIT, 300);
};
const state = (d: Driver) => d.state<Ar3State>();

/** Every swipe is chosen on the round's own sim from the state it starts from. */
export default (async (d) => {
  // One ball first: the game's own opening hint goes with it.
  await roll(d, pick(await state(d), straight([20]), [30], (b) => b.points > 0), 6);
  await settle(d);
  await d.wait(200);
  await d.clip("Swipe up to roll", async () => {
    const p = pick(await state(d), straight([28, 30, 26, 32]), span(48, 100), (b) => b.points === 12);
    d.log(p, inputOf(p.swipe));
    await roll(d, p, 14);
    await settle(d);
    await d.wait(150);
  });
  await d.clip("A faster swipe goes further", async () => {
    const soft = pick(await state(d), straight([9, 10, 8]), span(45, 60), (b) => b.points === 4);
    await roll(d, soft, 12);
    await settle(d);
    const quick = pick(await state(d), straight([30, 28, 26, 32]), span(45, 110), (b) => b.points === 12);
    d.log(soft, quick, (await state(d)).balls.map((b) => b.points));
    await roll(d, quick, 12);
    await settle(d);
    await d.wait(150);
  });
  await d.clip("Bend the swipe to add spin", async () => {
    const bent = [0.7, 0.6, 0.8].flatMap((bend) => [0.35, 0.4, 0.3].flatMap((lean) => [18, 17, 19, 28].flatMap((v) => [218, 205, 195, 230].map((x) => ({ x, v, lean, bend })))));
    const p = pick(await state(d), bent, span(50, 90), (b) => b.points === 20 && b.x > 0);
    d.log(p, inputOf(p.swipe));
    await roll(d, p, 14);
    await settle(d);
    await d.wait(300);
  });
  const swipes = [34, 32, 30, 28].flatMap((v) => [0, -0.1, 0.1, -0.2, 0.2].flatMap((lean) => [195, 183, 206, 172, 218, 160, 230].map((x) => ({ x, v, lean, bend: 0 }))));
  const gold = pick(await state(d), swipes, span(100, 460, 2), (b) => b.called);
  d.log(gold, inputOf(gold.swipe));
  if (gold.wait > 112) await d.step(gold.wait - 112);
  await d.clip("Time it for the gold cup", async () => {
    await roll(d, { swipe: gold.swipe, wait: Math.min(gold.wait, 112) }, 72);
    await settle(d);
    await d.wait(900);
  });
}) satisfies Play;
