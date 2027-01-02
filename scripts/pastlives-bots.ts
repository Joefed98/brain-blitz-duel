/**
 * Past Lives' skill-band bots (pastRev 1; docs/arcade-standard/pastlives.md), on the shared Human
 * (scripts/arcade-skill-bands/human.ts): weak, average, good, great, near-perfect, elite and flawless.
 *
 * A player plays through the real sim but only as a person can: they decide every so often (a think time), the finger lands
 * with aim error and a tracking lag, they slip now and then, and they know where a ghost is about to go only as far as the
 * level's dots show or their own memory of the run reaches (`recall`, longer the better they are). Weak players take the
 * nearest cell; better ones order the whole life, and the best also mind where the next life starts. Flawless is the oracle.
 *
 *   bun scripts/pastlives-bots.ts [seeds=30] [level…] [--rev=1]   the medians
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { PAST_BODY, PAST_INPUT_TARGET, PAST_REV_FIRST, pastClampTarget, pastGameFor, pastGhostAt, pastLevelAt, pastLevelOf, pastMove, pastRevOf, pastStdParts, type PastRev, type PastState } from "../src/lib/arcade/pastlives";
import type { Level } from "../src/lib/levels/levels";
import { ALL_LEVELS, Human, type SkillLevel } from "./arcade-skill-bands/human";
import { pastOracleEvents } from "./pastlives-oracle";

const U = 256;
interface Shape {
  /** How many ticks of a ghost's run ahead they remember without the dots. */
  recall: number;
  /** How far ahead they weigh a step, ticks. */
  horizon: number;
  dirs: number;
  /** The room they leave a ghost, px over a touch. */
  room: number;
  thinkMs: number;
  aimScale: number;
  /** How much they mind a touch. */
  fear: number;
  plan: 0 | 1 | 2;
  /** The side-steps they think of: so many ticks another way (or standing still), then on to the cell. */
  turns: readonly number[];
}
const SHAPES: Record<Exclude<SkillLevel, "perfect">, Shape> = {
  weak: { recall: 7, horizon: 18, dirs: 8, room: 6, thinkMs: 260, aimScale: 2, fear: 60, plan: 0, turns: [1000] },
  average: { recall: 15, horizon: 26, dirs: 8, room: 8, thinkMs: 230, aimScale: 1.8, fear: 90, plan: 1, turns: [14, 1000] },
  good: { recall: 26, horizon: 34, dirs: 12, room: 8, thinkMs: 200, aimScale: 1.6, fear: 130, plan: 1, turns: [10, 22] },
  great: { recall: 38, horizon: 42, dirs: 16, room: 7, thinkMs: 170, aimScale: 1.4, fear: 180, plan: 1, turns: [8, 16, 30] },
  near: { recall: 52, horizon: 52, dirs: 16, room: 6, thinkMs: 150, aimScale: 1.2, fear: 220, plan: 2, turns: [7, 14, 24, 40] },
  elite: { recall: 64, horizon: 60, dirs: 16, room: 6, thinkMs: 130, aimScale: 1.1, fear: 240, plan: 2, turns: [6, 12, 20, 32, 46] },
};

/** The order a player takes this life's remaining cells in. */
function order(s: PastState, plan: 0 | 1 | 2): number {
  const cells = s.plan.lives[s.life]!;
  const left = cells.map((_, i) => i).filter((i) => !(s.got & (1 << i)));
  const x = s.x / U;
  const y = s.y / U;
  if (plan === 0) return left.sort((a, b) => Math.hypot(cells[a]!.x - x, cells[a]!.y - y) - Math.hypot(cells[b]!.x - x, cells[b]!.y - y))[0]!;
  const next = plan === 2 ? s.plan.lives[s.life + 1] : undefined;
  let best = left[0]!;
  let bd = Infinity;
  const go = (px: number, py: number, rest: number[], first: number, d: number) => {
    if (d >= bd) return;
    if (!rest.length) {
      const e = d + (next ? 0.5 * Math.min(...next.map((c) => Math.hypot(c.x - px, c.y - py))) : 0);
      if (e < bd) {
        bd = e;
        best = first;
      }
      return;
    }
    for (const k of rest) go(cells[k]!.x, cells[k]!.y, rest.filter((r) => r !== k), first < 0 ? k : first, d + Math.hypot(cells[k]!.x - px, cells[k]!.y - py));
  };
  go(x, y, left, -1, 0);
  return best;
}

/** The way to a place round the walls: the place itself, or the wall corner the shortest way there turns at first. */
export function pastWay(s: PastState, x: number, y: number, cx: number, cy: number): { x: number; y: number } {
  const m = PAST_BODY + 3;
  const walls = s.plan.walls;
  const blocked = (ax: number, ay: number, bx: number, by: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
    for (let i = 1; i < n; i++) {
      const px = ax + ((bx - ax) * i) / n;
      const py = ay + ((by - ay) * i) / n;
      if (walls.some((w) => px > w.x - PAST_BODY && px < w.x + w.w + PAST_BODY && py > w.y - PAST_BODY && py < w.y + w.h + PAST_BODY)) return true;
    }
    return false;
  };
  if (!blocked(x, y, cx, cy)) return { x: cx, y: cy };
  const pts = walls.flatMap((w) => [[w.x - m, w.y - m], [w.x + w.w + m, w.y - m], [w.x - m, w.y + w.h + m], [w.x + w.w + m, w.y + w.h + m]] as [number, number][]);
  let best = { x: cx, y: cy };
  let bd = Infinity;
  for (const p of pts) {
    if (Math.hypot(p[0] - x, p[1] - y) < 4 || blocked(x, y, p[0], p[1])) continue;
    const go = Math.hypot(p[0] - x, p[1] - y);
    let on = blocked(p[0], p[1], cx, cy) ? Infinity : Math.hypot(cx - p[0], cy - p[1]);
    for (const q of pts) if (on === Infinity || go + on > go + Math.hypot(q[0] - p[0], q[1] - p[1])) if (q !== p && !blocked(p[0], p[1], q[0], q[1]) && !blocked(q[0], q[1], cx, cy)) on = Math.min(on, Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(cx - q[0], cy - q[1]));
    if (go + on < bd) {
      bd = go + on;
      best = { x: p[0], y: p[1] };
    }
  }
  return best;
}

export function pastBotEvents(seed: number, levelName: Level | null, skill: SkillLevel, human: Human = new Human("pastlives", seed, skill), rev: PastRev = PAST_REV_FIRST): { events: ArcadeInputEvent[]; state: PastState } {
  const level = pastLevelOf(levelName);
  if (skill === "perfect") return pastOracleEvents(seed, level, 6, rev);
  const shape = SHAPES[skill];
  const o = pastLevelAt(level, rev);
  const game = pastGameFor(level, rev);
  const sees = Math.max(shape.recall, Math.min(o.look, shape.horizon));
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const pending: [number, number, number][] = [];
  let think = human.reactTicks();
  let life = 0;
  let goal = -1;
  while (!game.isOver(s)) {
    if (s.life !== life) {
      life = s.life;
      goal = -1;
      think = Math.max(think, s.tick + Math.round(human.reactTicks() * 0.6));
    }
    if (s.tick >= think) {
      const cells = s.plan.lives[s.life]!;
      if (goal < 0 || s.got & (1 << goal) || human.chance(0.05)) goal = order(s, shape.plan);
      const cell = cells[goal]!;
      const c = pastWay(s, s.x / U, s.y / U, cell.x, cell.y);
      const lag = human.lagTicks();
      // Where the finger's lag leaves him, then each way he could go from there.
      let sx = s.x;
      let sy = s.y;
      let on = { x: s.tx, y: s.ty };
      for (let k = 0; k < lag; k++) {
        for (const q of pending) if (q[0] === s.tick + 1 + k) on = { x: q[1], y: q[2] };
        ({ x: sx, y: sy } = pastMove(s.plan.walls, sx, sy, on.x, on.y, o.speed, rev));
      }
      const need = (2 * PAST_BODY + shape.room) * U;
      // Where they run once this cell is theirs (from good up): they look past it, so they don't run into a ghost just behind it.
      const rest = cells.map((_, i) => i).filter((i) => i !== goal && !(s.got & (1 << i)));
      const after = shape.plan && rest.length ? cells[rest.sort((a, b) => Math.hypot(cells[a]!.x - c.x, cells[a]!.y - c.y) - Math.hypot(cells[b]!.x - c.x, cells[b]!.y - c.y))[0]!]! : null;
      const ghosts = s.ghosts.filter((g) => !g.burnt);
      // A way to go: toward (tx, ty) for the whole look ahead, or for `turn` ticks and then on to the cell.
      const worth = (tx: number, ty: number, stay = false, turn = 1000): number => {
        let t = pastClampTarget(Math.round(tx), Math.round(ty));
        let x = sx;
        let y = sy;
        let cost = 0;
        let there = 0;
        for (let k = 1; k <= shape.horizon; k++) {
          if (k === turn + 1 && !there) t = pastClampTarget(c.x, c.y);
          ({ x, y } = pastMove(s.plan.walls, x, y, t.x, t.y, o.speed, rev));
          const lt = s.lt + lag + k;
          if (lag + k < s.cover) continue;
          for (const g of ghosts) {
            // As far as they know its run; past that they carry it on the way it was going.
            const known = lag + k <= sees;
            const p = pastGhostAt(g, known ? lt : s.lt + sees, o.back);
            if (!p) continue;
            const on = known ? 0 : Math.min(14, lag + k - sees);
            const q = on ? pastGhostAt(g, s.lt + sees - 4, o.back) : null;
            const d = Math.hypot(p.x + (q ? ((p.x - q.x) / 4) * on : 0) - x, p.y + (q ? ((p.y - q.y) / 4) * on : 0) - y);
            if (d < need) cost += (d < 2 * PAST_BODY * U ? shape.fear : 14) / (4 + k);
          }
          if (there && k >= there + 14) return cost * 10 + there;
          if (!there && Math.hypot(c.x * U - x, c.y * U - y) < 25 * U) {
            if (!after || c.x !== cell.x || c.y !== cell.y) return cost * 10 + k;
            there = k;
            t = pastClampTarget(after.x, after.y);
          }
        }
        if (there) return cost * 10 + there;
        return cost * 10 + shape.horizon + Math.hypot(c.x * U - x, c.y * U - y) / o.speed + (stay ? 1 : 0);
      };
      let best = { v: worth(c.x, c.y), x: c.x, y: c.y };
      const blur = () => 1 + human.p.judgement * 0.5 * (human.u() - 0.5);
      for (let i = 0; i < shape.dirs; i++) {
        const a = (i / shape.dirs) * Math.PI * 2;
        for (const turn of shape.turns) {
          const x = sx / U + Math.cos(a) * 170;
          const y = sy / U + Math.sin(a) * 170;
          const v = worth(x, y, false, turn) * blur();
          if (v < best.v) best = { v, x, y };
        }
      }
      for (const turn of shape.turns) {
        const still = worth(sx / U, sy / U, true, turn) * blur();
        if (still < best.v) best = { v: still, x: sx / U, y: sy / U };
      }
      if (human.slip(0.4)) {
        const a = human.u() * Math.PI * 2;
        best = { v: 0, x: sx / U + Math.cos(a) * 80, y: sy / U + Math.sin(a) * 80 };
      }
      const t = pastClampTarget(Math.round(best.x + human.aim(1, shape.aimScale)), Math.round(best.y + human.aim(1, shape.aimScale)));
      // One finger: a move never lands before the one decided ahead of it.
      pending.push([Math.max(s.tick + 1 + lag, pending.at(-1)?.[0] ?? 0), t.x, t.y]);
      think = s.tick + human.thinkTicks(shape.thinkMs);
    }
    let take: [number, number, number] | null = null;
    while (pending.length && pending[0]![0] <= s.tick + 1) take = pending.shift()!;
    const ev = take && (take[1] !== s.tx || take[2] !== s.ty) ? recordInput(events, { t: s.tick + 1, k: PAST_INPUT_TARGET, a: take[1], b: take[2], c: 0, d: 0 }, game.inputRanges) : null;
    s = game.step(s, ev);
  }
  return { events, state: s };
}

export const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;

if (import.meta.main) {
  const rev = pastRevOf(Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? 2)) ?? PAST_REV_FIRST;
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const n = Number(args[0] ?? 30);
  const levels = args.length > 1 ? (args.slice(1) as Level[]) : (["easy", "normal", "hard", "expert"] as Level[]);
  for (const level of levels) {
    const row = ALL_LEVELS.filter((k) => k !== "perfect" || n <= 10).map((skill) => {
      const runs = Array.from({ length: n }, (_, i) => pastBotEvents(5000 + i * 131, level, skill, undefined, rev).state);
      const p = runs.map((s) => pastStdParts(s)!.map((q) => q.points));
      const ends = [1, 2, 3].map((e) => runs.filter((s) => s.ended === e).length).join("/");
      return `${skill} ${median(runs.map((s) => pastGameFor(level).score(s)))} (${[0, 1, 2].map((i) => median(p.map((q) => q[i]!))).join("+")}, ${ends}, ${(median(runs.map((s) => s.tick)) / 60).toFixed(0)}s)`;
    });
    console.log(level, row.join(" · "));
  }
}
