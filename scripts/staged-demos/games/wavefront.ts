import { wavefrontGameFor, type WavState } from "../../../src/lib/arcade/wavefront";
import type { Play } from "../lib";

const game = wavefrontGameFor(19, "normal");
type Leg = [tick: number, x: number, speed: number];
/** The ship's own run in the sim: towards `x` for `ticks`, at `speed` px a tick. */
const ahead = (from: WavState, x: number, ticks: number, speed: number): WavState => {
  let s = from;
  for (let i = 0; i < ticks && !s.ended; i++) {
    const dx = Math.max(-speed, Math.min(speed, x - s.shipX));
    s = game.step(s, dx ? { t: s.tick + 1, k: 7, a: s.shipX + dx, b: 0, c: 0, d: 0 } : null);
  }
  return s;
};
/** Clears the wave in front of `from` without a hit, a stop every 12 ticks. */
const clear = (from: WavState): Leg[] => {
  let best = [{ s: from, legs: [] as Leg[] }];
  for (let k = 0; k < 40 && best.length; k++) {
    const next: typeof best = [];
    for (const n of best)
      for (let x = 27; x <= 363; x += 28) {
        const s = ahead(n.s, x, 12, 5);
        if (s.ended || s.lives < from.lives) continue;
        const legs: Leg[] = [...n.legs, [n.s.tick, x, 5]];
        if (s.wave > from.wave || !s.shapes.some(Boolean)) return legs;
        next.push({ s, legs });
      }
    const worth = (s: WavState) => s.fleet!.dmg.reduce((a, b) => a + b, 0) * 10 - s.shapes.filter(Boolean).length * 15;
    next.sort((a, b) => worth(b.s) - worth(a.s));
    const seen = new Set<string>();
    best = next.filter(({ s }) => !seen.has(s.shapes.join("") + s.shipX) && seen.add(s.shapes.join("") + s.shipX)).slice(0, 40);
  }
  throw new Error("the wave can't be cleared");
};
/** Under the leader (slot 4) until it falls, then under two of its ships as they come down. */
const hunt = (from: WavState): { legs: Leg[]; fell: number; end: number } | null => {
  let best: { legs: Leg[]; fell: number; end: number; worth: number } | null = null;
  for (let lx = 244; lx <= 316; lx += 8)
    for (let wait = 48; wait <= 112; wait += 8) {
      const s = ahead(from, lx, Math.ceil(Math.abs(lx - from.shipX) / 4) + wait, 4);
      if (s.lives < from.lives || s.shapes[4]) continue;
      for (let bx = 60; bx <= 330; bx += 10) {
        let q = s;
        let last = 0;
        let hits = 0;
        while (q.tick < s.tick + 150 && q.lives === from.lives) {
          const was = q.shapes.filter(Boolean).length;
          q = ahead(q, bx, 1, 4);
          const now = q.shapes.filter(Boolean).length;
          if (now < was) [last, hits] = [q.tick, hits + was - now];
        }
        const worth = Math.min(3, hits) * 10 - (last - from.tick) / 60;
        if (q.lives === from.lives && hits >= 2 && (!best || worth > best.worth)) best = { legs: [[from.tick, lx, 4], [s.tick, bx, 4]], fell: s.tick, end: Math.max(last + 30, s.tick + 75), worth };
      }
    }
  return best;
};

/** The thumb rides under the ship, clear of it. */
const PAD_Y = 782;
/**
 * Planned in the sim on the example's waves: from each tick, where the ship goes and how fast (px a tick). Wave 1 falls
 * to the sweep, wave 2 brings the barricade and the full column. What follows is planned from the round itself.
 */
const ROUTE: [tick: number, x: number, speed: number][] = [
  [80, 363, 4], [172, 83, 4],
  [282, 111, 5], [294, 167, 5], [306, 223, 5], [318, 279, 5], [330, 335, 5], [342, 27, 5], [354, 307, 5], [366, 363, 5], [378, 27, 5],
  [486, 363, 5], [661, 230, 4], [838, 111, 5], [1062, 60, 4],
];

export default (async (d) => {
  const route = [...ROUTE];
  let x = 195;
  let leg = 0;
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  /** Follows the route up to `until`. */
  const to = async (until: number) => {
    for (let now = await d.tick(); now < until; now = await d.tick()) {
      while (leg + 1 < route.length && route[leg + 1]![0] <= now) leg++;
      const [from, goal, speed] = route[leg]!;
      if (now < from) await step(Math.min(from, until));
      else if (x === goal) await step(Math.min(route[leg + 1]?.[0] ?? until, until));
      else {
        x += Math.max(-speed, Math.min(speed, goal - x));
        await d.move(await d.world(x, PAD_Y));
        await step(now + 1);
      }
    }
  };
  const press = async (tick: number) => {
    await to(tick);
    await d.press(await d.world(x, PAD_Y));
    await step(tick + 1);
  };
  const lift = async (tick: number) => {
    await to(tick);
    await d.release();
    await step(tick + 1);
  };
  const check = async (what: string, ok: (s: WavState) => boolean) => {
    const s = await d.state<WavState>();
    d.log(what, `tick ${s.tick} ship ${s.shipX} lives ${s.lives} wave ${s.wave} standing ${s.shapes.map((v, i) => (v ? i : "")).filter((v) => v !== "").join()}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await step(52);
  await d.clip("Drag to move, it fires for you", async () => {
    await press(79);
    await to(282);
  });
  await check("wave 1", (s) => s.lives === 3 && s.shapesDown >= 2);
  await to(606);
  await d.clip("Stand in the gap", () => to(832), { place: 4 });
  await check("the barricade passed", (s) => s.lives === 3);
  await lift(898);
  await to(954);
  await d.clip("Hold a second, then lift", async () => {
    await press(979);
    await lift(1075);
    await to(1144);
  }, { place: 2 });
  await check("three gone", (s) => s.lives === 3 && [0, 6, 11].every((i) => !s.shapes[i]));
  await press(1144);
  route.push(...clear(await d.state<WavState>()));
  while ((await d.state<WavState>()).wave < 3) await to((await d.tick()) + 12);
  route.push([await d.tick(), 168, 5]);
  await to((await d.tick()) + 78);
  await check("wave 3", (s) => s.lives === 3 && s.shapes[4] !== 0);
  let plan = hunt(await d.state<WavState>());
  for (let i = 0; !plan && i < 6; i++) {
    await to((await d.tick()) + 10);
    plan = hunt(await d.state<WavState>());
  }
  if (!plan) throw new Error("the leader can't be shot first");
  const { fell, end } = plan;
  route.push(...plan.legs);
  await d.clip("Shoot the leader first", async () => {
    await to(fell);
    await check("the leader fell", (s) => s.shapes[4] === 0);
    await to(end);
  }, { place: 3 });
  await check("its ships fall", (s) => s.lives === 3);
  await d.release();
}) satisfies Play;
