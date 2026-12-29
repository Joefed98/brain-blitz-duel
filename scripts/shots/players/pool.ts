/** Cue Ball's clip player, the view from above (--2d): taps the ball to aim at, pulls the cue back and pushes it through. */
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_REV, type PoolState } from "../../../src/lib/arcade/pool";
import type { ClipPlayer } from "../sports-controls-clip";

const todo: (() => Promise<void> | void)[] = [];
let planned = -1;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "pool", rev: 1, seed: 82001, poolRev: POOL_REV, ...(level === "normal" ? {} : { level }), puzzleScoreRev: 3 }),
  over: (s: PoolState) => !!s.over,
  async play(p, s: PoolState, box) {
    if (todo.length) return void (await todo.shift()!());
    if (s.phase !== POOL_AIM || planned === s.shots) return;
    planned = s.shots;
    const k = box.w / 390;
    const at = (x: number, y: number) => [box.x + x * k, box.y + y * k] as const;
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const white = s.balls.find((b) => b.id === POOL_CUE)!;
    const w = { x: white.x / 256, y: white.y / 256 };
    const near = s.balls.filter((b) => !b.down && b.id !== POOL_CUE && b.id !== POOL_BLACK).map((b) => ({ x: b.x / 256, y: b.y / 256 }));
    near.sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y));
    const q = near[0]!;
    const d = Math.hypot(q.x - w.x, q.y - w.y);
    const ux = (q.x - w.x) / d;
    const uy = (q.y - w.y) / d;
    const on = (r: number) => at(w.x - ux * r, w.y - uy * r);
    rest(20);
    todo.push(() => p.down(...at(q.x, q.y)), () => p.up());
    rest(20);
    todo.push(() => p.down(...on(24)));
    for (let i = 1; i <= 24; i++) todo.push(() => p.move(...on(24 + i * 3.2)));
    rest(10);
    for (let i = 1; i <= 7; i++) todo.push(() => p.move(...on(100 - i * 13)));
    todo.push(() => p.up());
  },
};
