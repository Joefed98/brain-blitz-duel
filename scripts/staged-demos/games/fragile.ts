import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { FR_FP, FR_INPUT, FR_RACK_X, FR_RACK_Y, FRAGILE_LEVELS, fragileFull, fragileStep, type FragileState } from "../../../src/lib/arcade/fragile";
import type { Play } from "../lib";

/** A flick: the thumb goes down under the glass, waits, then goes up through it at one pace. */
interface Flick {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
const REST = 7;
const RISE = 11;
/** The tick of the flick the glass is met on, and how far under it (past its edge) the thumb is then, px. */
const MEET = 12;
const UNDER = 12;
/** Where each globe is kept, by its place in the order they came. */
const LANES = [195, 96, 298];
const GRAVITY = FRAGILE_LEVELS.normal.g;

const thumb = (f: Flick, i: number): [number, number] => [f.x + f.vx * Math.max(0, i - REST), f.y + f.vy * Math.max(0, i - REST)];
/** The round `n` ticks on, with this flick from its next tick (none: nobody touches it). */
function ahead(from: FragileState, f: Flick | null, n: number, seen?: (s: FragileState) => boolean): FragileState {
  let s = from;
  for (let i = 0; i < n && !s.ended; i++) {
    const at = f && i <= REST + RISE + 1 ? thumb(f, Math.min(i, REST + RISE)) : null;
    const e: ArcadeInputEvent | null = at ? { t: s.tick + 1, k: FR_INPUT, a: Math.round(at[0]), b: Math.round(at[1]), c: i <= REST + RISE ? 1 : 0, d: 0 } : null;
    s = fragileStep(s, e);
    if (seen?.(s)) return s;
  }
  return s;
}

/** Ticks until each globe up is back down at the height it is flicked from, soonest first. */
const downs = (s: FragileState): number[] =>
  s.up
    .map((e) => {
      return (-e.vy + Math.sqrt(Math.max(0, e.vy * e.vy + 2 * GRAVITY * (450 * FR_FP - e.y)))) / GRAVITY;
    })
    .sort((a, b) => a - b);
/** How badly those times crowd together: one thumb needs a while for each. */
const crowd = (s: FragileState): number => {
  const t = downs(s);
  return t.slice(1).reduce((n, v, i) => n + Math.max(0, 42 - (v - t[i]!)) * 4, 0);
};

/** How close any two globes come over the next `n` ticks (px between their glass), with this flick. */
function gap(from: FragileState, f: Flick | null, n: number): number {
  let near = 999;
  ahead(from, f, n, (s) => {
    s.up.forEach((a, i) => s.up.slice(0, i).forEach((b) => (near = Math.min(near, Math.hypot(a.x - b.x, a.y - b.y) / FR_FP - s.rack[a.id]!.r - s.rack[b.id]!.r))));
    return false;
  });
  return near;
}
const close = (from: FragileState, f: Flick | null, n: number): number => Math.max(0, 22 - gap(from, f, n)) * 14;

/** A calm thumb: one globe at a time, each flick planned through the game's own sim from where the globes really are. */
export default (async (d) => {
  const now = () => d.state<FragileState>();
  const flick = async (f: Flick) => {
    const t0 = await d.tick();
    await d.press(await d.world(f.x, f.y));
    await d.step();
    for (let i = (await d.tick()) - t0; i <= REST + RISE; i = (await d.tick()) - t0) {
      await d.move(await d.world(...thumb(f, i)));
      await d.step();
    }
    await d.release();
    await d.step();
  };
  /** The next globe, up off the stand and clear of the others; `way` when it is wanted off to a side. */
  const up = (vx: number): Flick => ({ x: FR_RACK_X, y: FR_RACK_Y + 14, vx, vy: -7 });
  const ways = (s: FragileState) =>
    [-3, -2, -1, 0, 1, 2, 3].map((vx) => ({ vx, c: close(s, up(vx), 130) + Math.abs(vx - Math.sign(LANES[s.next % 3]! - FR_RACK_X) * 3) })).sort((a, b) => a.c - b.c);
  const launch = async (way?: number) => flick(up(way ?? ways(await now())[0]!.vx));
  /** The flick for globe `id` if it comes down to `y` just as a thumb put down now would meet it. */
  const due = (s: FragileState, id: number, y: number, vx: number, vy: number): Flick | null => {
    const at = ahead(s, null, MEET).up.find((e) => e.id === id);
    const e = s.up.find((q) => q.id === id)!;
    if (!at || at.vy <= 0 || at.y < y * FR_FP || e.vy <= 0) return null;
    const under = at.y / FR_FP + s.rack[id]!.r + UNDER;
    return { x: at.x / FR_FP - vx * (MEET - REST), y: under - vy * (MEET - REST), vx, vy };
  };
  /** The best of a few flicks that send a globe back up its own lane, or through the ring. */
  const best = (s: FragileState, id: number, gold: boolean, low = 450): Flick | null => {
    let found: { f: Flick; cost: number } | null = null;
    for (let vx = -5; vx <= 5; vx += 0.5)
      for (const vy of gold ? [-10, -11, -12, -13, -14] : [-7, -8, -9, -10, -11]) {
        const f = due(s, id, gold ? 380 : low, vx, vy);
        if (!f) return null;
        if (f.x < 24 || f.x > 366 || f.y > 690 || (Math.abs(f.x - FR_RACK_X) < 60 && f.y > FR_RACK_Y - 60)) continue;
        const end = ahead(s, f, gold ? 95 : 100, gold ? (q) => q.banked > s.banked : undefined);
        const it = end.up.find((q) => q.id === id);
        if (gold ? end.banked <= s.banked : !it || it.saved <= 0) continue;
        const cost = (gold ? Math.abs(vx) * 4 - vy : Math.abs(it!.x / FR_FP - LANES[id % 3]!) * 0.5 + crowd(end)) + close(s, f, 120) + (end.smashed - s.smashed) * 300;
        if (!found || cost < found.cost) found = { f, cost };
      }
    return found?.f ?? null;
  };
  /** A gold one goes through the ring if a flick can put it there now; any other goes back up. */
  const choose = (s: FragileState, id: number, shoot: boolean): Flick | null => {
    const e = s.up.find((q) => q.id === id)!;
    return (shoot && e.f >= fragileFull(s) ? best(s, id, true) : null) ?? best(s, id, false, shoot && e.f >= fragileFull(s) ? 490 : 450);
  };
  /** Keeps them all up until `test`, or `max` ticks: the lowest first. */
  const keep = async (test: (s: FragileState) => boolean, max: number, shoot: (s: FragileState) => boolean = () => false) => {
    for (const from = await d.tick(); ; ) {
      const s = await now();
      if (test(s) || s.tick - from >= max || s.ended) break;
      const low = s.up.filter((e) => e.vy > 0).sort((a, b) => b.y - a.y);
      const f = low.map((e) => choose(s, e.id, shoot(s))).find(Boolean);
      if (f) await flick(f);
      else await d.step();
    }
    const s = await now();
    d.log(`tick ${s.tick}: ${s.up.length} up (${s.up.map((e) => `${Math.round((100 * e.f) / fragileFull(s))}%`).join(" ")}), ${s.banked} home, ${s.smashed} broken, cracks ${s.up.map((e) => e.cracks).join()}`);
  };
  /** Nothing comes down to the thumb for a while: there is time to bring another in, and they stay spread out. */
  const room = (s: FragileState) => ahead(s, null, 40).up.every((e) => e.y < 400 * FR_FP) && ways(s)[0]!.c < 20;
  const flicked = async (n: number) => {
    const s = await now();
    return (q: FragileState) => q.pops.filter((p) => p.k === 2 && p.t > s.tick).length >= n;
  };

  await d.step(20);
  await d.clip("Flick a globe up off the stand", async () => {
    await d.step(56);
    await launch();
    await d.step(66);
  });
  await d.clip("Flick it again before it lands", async () => {
    await keep(await flicked(1), 200);
    await d.step(60);
  });
  await keep(room, 200);
  await d.clip("More in the air fill faster", async () => {
    await launch();
    await d.step(30);
    await keep(room, 200);
    await launch();
    await keep(() => false, 170);
  });
  const three = await now();
  if (three.up.length !== 3 || three.smashed || three.up.some((e) => e.cracks)) throw new Error("fragile: a globe was cracked or dropped: record it again");
  // The others go home first, so there is one gold globe to look at; it is sent back up, and then through.
  await keep((s) => s.up.length === 1 && s.up[0]!.f >= fragileFull(s), 1500, (s) => s.up.length > 1);
  await keep(await flicked(1), 200);
  const one = await now();
  if (one.up.length !== 1 || one.smashed || one.up[0]!.cracks) throw new Error("fragile: no one clean gold globe is left: record it again");
  await d.step(24);
  await d.clip("Flick gold ones through the ring", async () => {
    await keep((s) => s.banked > one.banked, 420, () => true);
    await d.step(64);
  });
  if ((await now()).banked !== one.banked + 1) throw new Error("fragile: the ring was missed: record it again");
  // On purpose: one goes up off to the side and is left to fall.
  await launch(4);
  await d.skipTo((s: FragileState) => s.up.some((e) => e.vy > 0), 200);
  await d.clip("Let one fall and it breaks", async () => {
    await d.skipTo((s: FragileState) => s.smashed > 0, 300);
    await d.step(84);
  });
}) satisfies Play;
