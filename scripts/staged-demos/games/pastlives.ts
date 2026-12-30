import {
  PAST_INPUT_TARGET,
  PAST_REV,
  PAST_RING_AT,
  pastClampTarget,
  pastGameFor,
  pastGhostAt,
  pastRingCell,
  type PastState,
} from "../../../src/lib/arcade/pastlives";
import { PAST_DRAG_GAIN } from "../../../src/puzzles/pastlives";
import type { Play, Pt } from "../lib";

/** The most the point he runs to moves in a tick, world px: a thumb in no hurry. */
const PULL = 6;
/** Ticks between two drags. */
const REST = 9;
const game = pastGameFor("normal", PAST_REV);
type Place = { x: number; y: number };

/** The point he runs to, one tick on its way to `to`. */
const pull = (from: Place, to: Place): Place => {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const f = far <= PULL ? 1 : PULL / far;
  return {
    x: Math.round(from.x + (to.x - from.x) * f),
    y: Math.round(from.y + (to.y - from.y) * f),
  };
};
const touches = (s: PastState) => s.ghosts.filter((g) => g.burnt).length;
/** How near the nearest old life is, px. */
const nearest = (s: PastState) =>
  Math.min(
    999,
    ...s.ghosts
      .map((g) => pastGhostAt(g, s.lt, false))
      .map((p) => (p ? Math.hypot(p.x - s.x, p.y - s.y) / 256 : 999)),
  );

interface Leg {
  to: Place;
  /** Ticks, and how near an old life came. */
  ticks: number;
  near: number;
  end: PastState;
}
/** Runs from `s` to a place (or until this life's cell `cell` is taken); null when it takes too long. */
function leg(s: PastState, to: Place, cell = -1): Leg | null {
  const from = s;
  let near = 999;
  for (let i = 0; i < 260 && !s.ended; i++) {
    const t = pull({ x: s.tx, y: s.ty }, to);
    s = game.step(
      s,
      t.x === s.tx && t.y === s.ty
        ? null
        : { t: s.tick + 1, k: PAST_INPUT_TARGET, a: t.x, b: t.y, c: 0, d: 0 },
    );
    if (!s.cover) near = Math.min(near, nearest(s));
    if (touches(s) > touches(from)) return null;
    const there =
      cell < 0
        ? Math.hypot(s.x / 256 - to.x, s.y / 256 - to.y) < 24
        : s.life > from.life || Boolean(s.got & (1 << cell));
    if (there) return { to, ticks: s.tick - from.tick, near, end: s };
  }
  return null;
}
const GRID: Place[] = [45, 120, 195, 270, 345].flatMap((x) =>
  [110, 200, 290, 380, 470, 560, 650, 730].map((y) => ({ x, y })),
);

/** The quickest legs to a cell: straight to it, or by one place on the way when that is clear and the straight way isn't. */
function way(s: PastState, i: number): Leg[] | null {
  const c = s.plan.lives[s.life]![i]!;
  const straight = leg(s, c, i);
  if (straight && straight.near > 42) return [straight];
  let best: { legs: Leg[]; ticks: number } | null = straight
    ? { legs: [straight], ticks: straight.ticks + 60 }
    : null;
  for (const p of GRID) {
    const a = leg(s, p);
    const b = a && a.near > 38 && a.end.life === s.life ? leg(a.end, c, i) : null;
    if (a && b && b.near > 38 && (!best || a.ticks + b.ticks < best.ticks))
      best = { legs: [a, b], ticks: a.ticks + b.ticks };
  }
  return best && best.legs;
}
/** The rest of this life: the quickest order that ends near the ring, and how far `off` it that is, px. */
function life(s: PastState): { cells: number[]; ticks: number; off: number } | null {
  const cells = s.plan.lives[s.life]!;
  const left = cells.map((_, i) => i).filter((i) => !(s.got & (1 << i)));
  let best: { cells: number[]; ticks: number; off: number } | null = null;
  const go = (at: PastState, done: number[], ticks: number, ring: Place | null) => {
    if (best && ticks > best.ticks) return;
    if (done.length === left.length) {
      const off = ring ? Math.hypot(ring.x - at.x / 256, ring.y - at.y / 256) : 999;
      if (!best || ticks + off < best.ticks) best = { cells: done, ticks: ticks + off, off };
      return;
    }
    for (const i of left) {
      if (done.includes(i)) continue;
      // Straight there: an old life in the way counts against it, and is gone round when it comes to it.
      const c = cells[i]!;
      const clear = leg(at, c, i);
      const w = clear ?? leg({ ...at, ghosts: [] }, c, i);
      if (!w) continue;
      const end = clear ? w.end : { ...w.end, ghosts: at.ghosts };
      const r =
        left.length - done.length - 1 <= PAST_RING_AT && end.life === s.life
          ? pastRingCell(end)
          : -1;
      go(
        end,
        [...done, i],
        ticks + w.ticks + (clear && clear.near > 42 ? 0 : 60),
        r >= 0 ? s.plan.lives[s.life + 1]![r]! : ring,
      );
    }
  };
  go(s, [], 0, null);
  return best;
}

/** Each run is worked out through the game's own sim from where he and his old lives really are; one drag is one leg of it. */
export default (async (d) => {
  const now = () => d.state<PastState>();
  const [x0, y0] = await d.world(0, 0);
  const [x1, y1] = await d.world(100, 100);
  const size: Pt = [(x1 - x0) / 100, (y1 - y0) / 100];
  const page = (p: Place): Pt => [x0 + p.x * size[0], y0 + p.y * size[1]];
  let thumb: Place | null = null;
  const lift = async () => {
    if (thumb) await d.release();
    thumb = null;
  };
  /** Where the thumb goes down for a drag by (dx, dy): kept on the deck and well away from him all the way. */
  const spot = (s: PastState, to: Place): Place => {
    const [dx, dy] = [(to.x - s.tx) / PAST_DRAG_GAIN, (to.y - s.ty) / PAST_DRAG_GAIN];
    let best: { p: Place; v: number } | null = null;
    for (let x = 40; x <= 350; x += 31)
      for (let y = 380; y <= 730; y += 35) {
        const end = { x: x + dx, y: y + dy };
        if (end.x < 25 || end.x > 365 || end.y < 60 || end.y > 755) continue;
        let clear = 999;
        for (let f = 0; f <= 1; f += 0.125) {
          const him = {
            x: s.x / 256 + (to.x - s.x / 256) * f,
            y: s.y / 256 + (to.y - s.y / 256) * f,
          };
          clear = Math.min(
            clear,
            Math.hypot(
              x + dx * Math.min(1, f * 1.4) - him.x,
              y + dy * Math.min(1, f * 1.4) - him.y,
            ),
          );
        }
        // Clear is enough past 110 px: then low and near the middle, where a thumb rests.
        const v = Math.min(clear, 110) * 4 + y / 10 - Math.abs(x - 195) / 6;
        if (!best || v > best.v) best = { p: { x, y }, v };
      }
    return best?.p ?? { x: 195, y: 650 };
  };
  /** One drag: down, across at its own pace until he is told where to go, and up. */
  const drag = async (to: Place, done: (s: PastState) => boolean, max = 260) => {
    let s = await now();
    thumb = spot(s, to);
    await d.press(page(thumb));
    for (let i = 0; i < max && !done(s) && !s.ended; i++) {
      const t = pull({ x: s.tx, y: s.ty }, to);
      if (t.x !== s.tx || t.y !== s.ty) {
        thumb = {
          x: thumb.x + (t.x - s.tx) / PAST_DRAG_GAIN,
          y: thumb.y + (t.y - s.ty) / PAST_DRAG_GAIN,
        };
        await d.move(page(thumb));
      }
      await d.step();
      s = await now();
    }
    await lift();
    return s;
  };
  const start = await now();
  const mind = (s: PastState) => {
    if (touches(s) > touches(start))
      throw new Error(`pastlives: an old life touched him at tick ${s.tick}; record it again`);
    return s;
  };
  /** One cell, by however many drags it takes. */
  const take = async (i: number) => {
    let s = mind(await now());
    const at = s.life;
    for (let tries = 0; tries < 24 && s.life === at && !(s.got & (1 << i)); tries++) {
      const w = way(s, i);
      if (!w) {
        // Every way is shut just now: he lets them go by.
        await d.step(5);
        s = mind(await now());
        continue;
      }
      const { to } = w[0]!;
      const goal = pastClampTarget(to.x, to.y);
      const last = w.length === 1;
      if (s.life > 0 || s.got) await d.step(REST);
      s = mind(
        await drag(
          goal,
          (q) =>
            q.life > at ||
            Boolean(q.got & (1 << i)) ||
            (!last && Math.hypot(q.x / 256 - to.x, q.y / 256 - to.y) < 24),
        ),
      );
    }
  };
  /** This life's cells, all but the last `leave`. */
  const live = async (leave = 0) => {
    for (;;) {
      const s = await now();
      const plan = life(s);
      if (!plan) throw new Error(`pastlives: no clear order for life ${s.life} at tick ${s.tick}`);
      d.log(
        `tick ${s.tick}, life ${s.life}: cells ${plan.cells.join(" ")} in about ${Math.round(plan.ticks)} ticks, ${Math.round(plan.off)} px off the ring, nearest ${Math.round(nearest(s))} px`,
      );
      if (plan.cells.length <= leave) return;
      await take(plan.cells[0]!);
      if ((await now()).life > s.life) return;
    }
  };

  await d.step(8);
  await d.clip("Drag anywhere to run to a cell", async () => {
    await d.step(36);
    await live(1);
    await d.step(14);
  });
  await d.clip("Take the last one to end this life", async () => {
    await live();
    await d.step(56);
  });
  await d.clip("Now dodge the life you just lived", async () => {
    await live();
    await d.step(20);
  });
  // On to a life whose last cell lies close to where the next one starts, down to its last two.
  await live();
  let plan = life(await now());
  while (plan && plan.off > 110 && (await now()).life < 8) {
    await live();
    plan = life(await now());
  }
  await live(2);
  const end = life(await now());
  if (!end || end.off > 110) throw new Error(`pastlives: no life ends by its ring (${end?.off})`);
  await d.clip("End each life by the hollow ring", async () => {
    await live();
    await d.step(50);
  });
  // On purpose: straight at the nearest old life still running.
  await d.clip("Touch one and it costs a shield", async () => {
    await d.step(30);
    const s = await now();
    let hit: { to: Place; in: number } | null = null;
    s.ghosts.forEach((g) => {
      for (let k = 50; k < 160; k += 4) {
        const p = pastGhostAt(g, s.lt + k, false);
        if (!p || (hit && hit.in <= k)) continue;
        const to = { x: Math.round(p.x / 256), y: Math.round(p.y / 256) };
        if (Math.hypot(to.x - s.x / 256, to.y - s.y / 256) < 110) continue;
        let q = s;
        for (let i = 0; i < k + 20 && touches(q) === touches(s) && !q.ended; i++) {
          const t = pull({ x: q.tx, y: q.ty }, to);
          q = game.step(q, { t: q.tick + 1, k: PAST_INPUT_TARGET, a: t.x, b: t.y, c: 0, d: 0 });
        }
        if (touches(q) > touches(s) && q.life === s.life) hit = { to, in: k };
      }
    });
    const at = hit as { to: Place; in: number } | null;
    if (!at) throw new Error("pastlives: no old life to run into");
    await drag(at.to, (q) => touches(q) > touches(s), 200);
    if (touches(await now()) === touches(s))
      throw new Error("pastlives: he missed the old life he was sent at");
    await d.step(90);
  });
}) satisfies Play;
