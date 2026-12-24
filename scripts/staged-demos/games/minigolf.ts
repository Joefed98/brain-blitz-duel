import { GOLF_FULL_PULL } from "../../../src/lib/arcade/golfAim";
import { MG_AIM, MG_INPUT_CHIP, MG_INPUT_PUTT, mgInWaterV3, minigolfGameFor, type MinigolfState } from "../../../src/lib/arcade/minigolf";
import { mg3dViewDir } from "../../../src/lib/three/games/minigolf3dLayout";
import type { Driver, Play, Pt } from "../lib";

/** A shot: a putt or a chip, its direction (÷ 4000) and power (‰). */
export interface Shot {
  k: number;
  a: number;
  b: number;
  c: number;
}
type Game = ReturnType<typeof minigolfGameFor>;
export const golf = (p: Record<string, unknown>): Game => minigolfGameFor(p["pars"] as never, p["golfRev"] as number, { holes: p["holes"], level: "normal" } as never);

/** The shot struck after `wait` ticks: where the ball ends, whether it is holed, and the ticks it flies over water. */
export function played(g: Game, s: MinigolfState, shot: Shot, wait = 0): { end: MinigolfState; holed: boolean; over: number } {
  for (let i = 0; i < wait; i++) s = g.step(s, null);
  const hole = s.hole;
  let n = g.step(s, { t: s.tick + 1, ...shot, d: 0 });
  let over = 0;
  for (let i = 0; i < 900 && n.phase !== MG_AIM && n.hole === hole && n.holed[hole] !== 1; i++) {
    if (mgInWaterV3(n.course[hole]!, n.x, n.y)) over += 1;
    n = g.step(n, null);
  }
  return { end: n, holed: n.holed[hole] === 1, over };
}
const span = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
export const shot = (k: number, deg: number, c: number): Shot => ({ k, a: Math.round(Math.sin((deg * Math.PI) / 180) * 4000), b: Math.round(-Math.cos((deg * Math.PI) / 180) * 4000), c: Math.min(1000, c) });
export interface Search {
  k: number;
  degs: number[];
  powers: number[];
  waits: number[];
}
/** The shot (and the ticks to wait) that does what is wanted with the most room for a finger a little off. */
export function best(g: Game, s: MinigolfState, look: Search, ok: (r: ReturnType<typeof played>) => boolean): { shot: Shot; wait: number; room: number } {
  let top: { shot: Shot; wait: number; room: number } | null = null;
  for (const wait of look.waits)
    for (const c of look.powers)
      for (const deg of look.degs) {
        if (!ok(played(g, s, shot(look.k, deg, c), wait))) continue;
        let room = 0;
        for (const [dd, dc, dw] of [[-1, 0, 0], [1, 0, 0], [0, -20, 0], [0, 20, 0], [-1.5, -20, 0], [1.5, 20, 0], [0, 0, 4], [0, 0, -4]]) if (ok(played(g, s, shot(look.k, deg + dd!, c + dc!), Math.max(0, wait + dw!)))) room += 1;
        if (!top || room > top.room) top = { shot: shot(look.k, deg, c), wait, room };
        if (room === 8) return top!;
      }
  if (!top) throw new Error(`no shot on hole ${s.hole + 1} from ${Math.round(s.x / 256)},${Math.round(s.y / 256)}`);
  return top;
}
export const near = (x: number, y: number, by: number) => (r: ReturnType<typeof played>) => Math.hypot(r.end.x / 256 - x, r.end.y / 256 - y) <= by;
/** Over the water by the far side, all in one. */
export const over = (r: ReturnType<typeof played>) => r.over >= 14 && r.end.y < 290 * 256;
const holed = (r: ReturnType<typeof played>) => r.holed;
/** What each stroke looks for: found on the course's own sim from where the ball really lies. */
export const LOOKS = {
  one: { k: MG_INPUT_PUTT, degs: [-2, -1, -3], powers: [1000, 950], waits: span(50, 120, 10) },
  holeOne: { k: MG_INPUT_PUTT, degs: span(15, 32, 1), powers: span(450, 800, 25), waits: [70] },
  mill: { k: MG_INPUT_PUTT, degs: span(-16, -12, 1), powers: [1000, 950], waits: span(116, 260, 4) },
  bridge: { k: MG_INPUT_PUTT, degs: span(-23, -19, 1), powers: [950, 925, 975], waits: span(50, 200, 6) },
  /** On the fourth hole: up to where the ponds are in reach, then over them. */
  nearer: { k: MG_INPUT_PUTT, degs: [0, 4, 8], powers: [200, 220, 180, 240, 160], waits: [50] },
  overWater: { k: MG_INPUT_CHIP, degs: span(-14, 14, 2), powers: [950, 900, 975, 850], waits: [90] },
  soft: { k: MG_INPUT_PUTT, degs: [7], powers: [330], waits: [60] },
} satisfies Record<string, Search>;
export const past = near(123, 305, 16);
export const crossed = near(178, 346, 24);
export const reach = near(133, 492, 11);
export { holed };

const state = (d: Driver) => d.state<MinigolfState>();
const aiming = async (d: Driver, hole: number) => {
  for (let i = 0; i < 400; i++) {
    const s = await state(d);
    if (s.hole === hole && s.phase === MG_AIM) return;
    await d.step(3);
  }
};
/** Where the finger ends for a shot that starts at `from`: the pull away from the aim, turned with the view when it is the 3D one. */
async function pulled(d: Driver, shot: Shot, from: Pt): Promise<Pt> {
  const s = await state(d);
  const len = Math.hypot(shot.a, shot.b);
  const px = (GOLF_FULL_PULL * shot.c) / 1000;
  const [x, y] = [(-shot.a / len) * px, (-shot.b / len) * px];
  const three = await d.page.evaluate(() => document.querySelector("[data-three-view]") !== null);
  const f = three ? mg3dViewDir(s.course[s.hole]!, s.x, s.y) : { x: 0, y: -1 };
  const [o, u] = [await d.world(0, 0), await d.world(1, 1)];
  return [from[0] + (-f.y * x + f.x * y) * (u[0] - o[0]), from[1] + (-f.x * x - f.y * y) * (u[1] - o[1])];
}
/** Pulls back over `ms`, holds, and lets go so the shot lands `at` ticks from the first touch (or after a short hold). */
async function strike(d: Driver, shot: Shot, opts: { from?: Pt; ms?: number; lands?: number } = {}): Promise<void> {
  const from = opts.from ?? [195, 630];
  const to = await pulled(d, shot, from);
  await d.press(from);
  await d.wait(160);
  await d.glide(to, opts.ms ?? 650);
  const now = await d.tick();
  await d.step(opts.lands ? Math.max(1, opts.lands - 1 - now) : 16);
  const hole = (await state(d)).hole;
  await d.release();
  await d.step(2);
  d.log(`struck on hole ${hole + 1}`, shot, { vx: (await state(d)).vx, vy: (await state(d)).vy }, `at ${await d.tick()}`);
}
/** On until the ball is holed or at rest, then `after` ticks. */
async function rest(d: Driver, after: number): Promise<void> {
  const hole = (await state(d)).hole;
  for (let i = 0; i < 400; i++) {
    const s = await state(d);
    if (s.hole !== hole || s.holed[hole] === 1 || s.phase === MG_AIM) break;
    await d.step(2);
  }
  await d.step(after);
  const s = await state(d);
  d.log(`ball at ${Math.round(s.x / 256)},${Math.round(s.y / 256)}, holed ${s.holed.join("")}, strokes ${s.strokes}`);
}
/** On until the ball has all but stopped: before the view goes down behind it again. */
async function rolls(d: Driver, g: Game): Promise<void> {
  let s = await state(d);
  const hole = s.hole;
  while (s.phase !== MG_AIM && s.hole === hole) s = g.step(s, null);
  await d.step(Math.max(1, s.tick - 5 - (await d.tick())));
  const now = await state(d);
  d.log(`ball at ${Math.round(now.x / 256)},${Math.round(now.y / 256)}, at rest in ${s.tick - now.tick}`);
}
/** A hole opens with a look over it (1.6 s), and has no signs until that is done. */
const SWEEP = 104;
/** Taps the Putt or the Chip sign. */
async function pick(d: Driver, shot: "putt" | "chip"): Promise<void> {
  const at = await d.page.evaluate((v) => {
    const all = [...document.querySelectorAll(`[data-shot="${v}"]`)].map((el) => el.getBoundingClientRect());
    const b = all.find((r) => r.width > 0);
    return b ? [b.x + b.width / 2, b.y + b.height / 2] : JSON.stringify(all);
  }, shot);
  if (typeof at === "string") throw new Error(`no ${shot} sign: ${at}`);
  await d.tap(at as Pt);
}

/** Off the clips: the rest of a hole, however many strokes it takes, each the one that ends nearest the cup. */
async function out(d: Driver, g: Game, hole: number): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await d.step(4);
    const s = await state(d);
    if (s.hole !== hole || s.holed[hole] === 1) return;
    const cup = s.course[hole]!.cup;
    const to = (Math.atan2(cup.x - s.x, s.y - cup.y) * 180) / Math.PI;
    let top: { shot: Shot; cost: number } | null = null;
    for (const k of [MG_INPUT_PUTT, MG_INPUT_CHIP])
      for (const deg of span(to - 24, to + 24, 3))
        for (const c of span(200, 1000, 50)) {
          let cost = 0;
          for (const [dd, dc] of [[0, 0], [-1, 0], [1, 0]]) {
            const r = played(g, s, shot(k, deg + dd!, c + dc!), 40);
            cost += r.holed ? 0 : 20 + Math.hypot(r.end.x - cup.x, r.end.y - cup.y) / 256;
          }
          if (!top || cost < top.cost) top = { shot: shot(k, deg, c), cost };
        }
    await pick(d, top!.shot.k === MG_INPUT_CHIP ? "chip" : "putt");
    await strike(d, top!.shot, { ms: 200 });
    await rest(d, 4);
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
  const g = golf(d.puzzle as Record<string, unknown>);
  const find = async (name: keyof typeof LOOKS, ok: (r: ReturnType<typeof played>) => boolean) => {
    const s = await state(d);
    const found = best(g, s, LOOKS[name], ok);
    d.log(name, found);
    return { shot: found.shot, lands: s.tick + found.wait };
  };
  await aiming(d, 0);
  const one = await find("one", near(195, 290, 10));
  await strike(d, one.shot, { ms: 200, lands: one.lands });
  await rest(d, 4);
  await d.clip("Pull back, let go to putt", async () => {
    await d.step(26);
    await strike(d, (await find("holeOne", holed)).shot);
    await rest(d, 62);
  });

  await aiming(d, 1);
  await d.step(SWEEP);
  // Let go as a sail clears the gap: the ones before it cross while the pull is held.
  const mill = await find("mill", past);
  await d.step(Math.max(1, mill.lands - 108 - (await d.tick())));
  await d.clip(
    "Let go just before the gap",
    async () => {
      await d.step(14);
      await pick(d, "putt");
      await d.step(14);
      await strike(d, mill.shot, { lands: mill.lands });
      await rolls(d, g);
    },
    { place: 4 },
  );
  await out(d, g, 1);

  await aiming(d, 2);
  await d.step(SWEEP);
  await pick(d, "putt");
  const bridge = await find("bridge", crossed);
  await strike(d, bridge.shot, { ms: 200, lands: bridge.lands });
  await rest(d, 4);
  await out(d, g, 2);
  await aiming(d, 3);
  await d.step(SWEEP);
  await pick(d, "putt");
  await d.step(8);
  await d.clip(
    "A short pull is a soft shot",
    async () => {
      await d.step(24);
      await strike(d, (await find("soft", () => true)).shot, { ms: 450 });
      await rest(d, 50);
    },
    { place: 2 },
  );
  await d.step(4);
  const nearer = await find("nearer", reach);
  await strike(d, nearer.shot, { ms: 200, lands: nearer.lands });
  await rest(d, 4);
  await d.clip(
    "Tap Chip to fly over water",
    async () => {
      await d.step(20);
      await pick(d, "chip");
      await d.step(26);
      await strike(d, (await find("overWater", over)).shot);
      await rolls(d, g);
    },
    { place: 3 },
  );
}) satisfies Play;
